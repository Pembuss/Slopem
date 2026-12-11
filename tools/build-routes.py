#!/usr/bin/env python3
"""
Build public/maps/routes.pmtiles: hiking and cycling routes, ski pistes and all lifts, from OpenStreetMap.

Run it on your own computer (Python 3.10+):

    pip install osmium mapbox-vector-tile shapely pmtiles
    python tools/build-routes.py                      # downloads Slovakia from Geofabrik, builds public/maps/routes.pmtiles
    python tools/build-routes.py --region europe/austria --out public/maps/routes.pmtiles
    python tools/build-routes.py --pbf my-extract.osm.pbf

The app picks the file up automatically (layers: hiking, bike, pistes, lifts). Keep it under 100 MB for GitHub.
Data: (c) OpenStreetMap contributors, ODbL.
"""
import argparse, collections, gzip, math, os, sys, urllib.request

import mapbox_vector_tile as mvt
import osmium
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import write
from shapely.geometry import LineString, MultiLineString
from shapely.ops import linemerge, clip_by_rect

R = 6378137.0
ORIGIN = math.pi * R
EXTENT = 4096
MAX_Z = 14
COLOURS = {'red', 'blue', 'green', 'yellow', 'white', 'black', 'orange', 'purple', 'brown'}
HIKING = {'hiking', 'foot'}
BIKE = {'bicycle', 'mtb'}
BIG_NETWORKS = {'iwn', 'nwn', 'rwn', 'icn', 'ncn', 'rcn'}  # shown from low zoom; local routes appear when zoomed in
LIFTS = {'cable_car', 'gondola', 'chair_lift', 'drag_lift', 't-bar', 'j-bar', 'platter', 'rope_tow', 'magic_carpet', 'mixed_lift', 'zip_line'}


def merc(lon, lat):
    return lon * ORIGIN / 180.0, math.log(math.tan((90.0 + lat) * math.pi / 360.0)) * R


def hiking_colour(tags):
    sym = (tags.get('osmc:symbol') or '').split(':')[0].lower()
    for cand in ((tags.get('colour') or '').lower(), sym):
        if cand in COLOURS:
            return cand
    return ''


class Feature:
    __slots__ = ('layer', 'geom', 'props', 'minz')

    def __init__(self, layer, geom, props, minz):
        self.layer, self.geom, self.props, self.minz = layer, geom, props, minz


def read_osm(pbf):
    """Pass 1: route relations -> member ways. Pass 2: way geometries. Returns a list of Feature."""
    way_routes = collections.defaultdict(list)  # way id -> [(layer, props, minz)]
    for r in osmium.FileProcessor(pbf, osmium.osm.RELATION):
        t = r.tags
        route = t.get('route')
        if route in HIKING:
            layer, props = 'hiking', {'colour': hiking_colour(t), 'name': t.get('name', ''), 'ref': t.get('ref', ''), 'network': t.get('network', '')}
        elif route in BIKE:
            layer, props = 'bike', {'name': t.get('name', ''), 'ref': t.get('ref', ''), 'network': t.get('network', ''), 'kind_detail': route}
        else:
            continue
        minz = 8 if t.get('network') in BIG_NETWORKS else 11
        for m in r.members:
            if m.type == 'w':
                way_routes[m.ref].append((layer, props, minz))
    print(f'relations: {sum(len(v) for v in way_routes.values())} route-way links', flush=True)

    feats = []
    # nodes are read only to build the location cache; the filter keeps them out of the Python loop (fast on country extracts)
    fp = osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    for w in fp:
        t = w.tags
        links = way_routes.get(w.id, [])
        piste = t.get('piste:type')
        lift = t.get('aerialway')
        if not (links or piste or lift in LIFTS):
            continue
        try:
            pts = [merc(n.lon, n.lat) for n in w.nodes if n.location.valid()]
        except osmium.InvalidLocationError:
            continue
        if len(pts) < 2:
            continue
        line = LineString(pts)
        for layer, props, minz in links:
            feats.append(Feature(layer, line, props, minz))
        if piste and t.get('area') != 'yes':
            feats.append(Feature('pistes', line, {'piste_type': piste, 'difficulty': t.get('piste:difficulty', ''), 'name': t.get('name', '')}, 11))
        if lift in LIFTS:
            feats.append(Feature('lifts', line, {'kind_detail': lift, 'name': t.get('name', '')}, 10))
    return feats


def tile_range(bounds, z):
    size = 2 * ORIGIN / 2 ** z
    x0 = max(0, int((bounds[0] + ORIGIN) // size)); x1 = min(2 ** z - 1, int((bounds[2] + ORIGIN) // size))
    y0 = max(0, int((ORIGIN - bounds[3]) // size)); y1 = min(2 ** z - 1, int((ORIGIN - bounds[1]) // size))
    return size, x0, x1, y0, y1


def build_zoom(feats, z):
    """All tiles of one zoom level: {(x, y): {layer: [feature dicts]}}."""
    px = 2 * ORIGIN / 2 ** z / EXTENT
    tiles = collections.defaultdict(lambda: collections.defaultdict(list))
    for f in feats:
        if f.minz > z:
            continue
        g = f.geom.simplify(px * 0.7, preserve_topology=False) if z < MAX_Z else f.geom
        if g.is_empty:
            continue
        size, x0, x1, y0, y1 = tile_range(g.bounds, z)
        pad = px * 32
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                tx0, ty1 = -ORIGIN + x * size, ORIGIN - y * size
                c = clip_by_rect(g, tx0 - pad, ty1 - size - pad, tx0 + size + pad, ty1 + pad)
                if c.is_empty:
                    continue
                tiles[(x, y)][f.layer].append({'geometry': c, 'properties': f.props})
    return tiles, size_of(z)


def size_of(z):
    return 2 * ORIGIN / 2 ** z


def write_archive(feats, out):
    layers = sorted({f.layer for f in feats})
    if not feats:
        raise SystemExit('No routes, pistes or lifts found in this extract.')
    allb = [f.geom.bounds for f in feats]
    minz = min(f.minz for f in feats)
    n = 0
    with write(out) as w:
        for z in range(minz, MAX_Z + 1):
            tiles, size = build_zoom(feats, z)
            for (x, y) in sorted(tiles, key=lambda k: zxy_to_tileid(z, k[0], k[1])):
                tx0, ty1 = -ORIGIN + x * size, ORIGIN - y * size
                data = mvt.encode(
                    [{'name': name, 'features': fs} for name, fs in tiles[(x, y)].items()],
                    default_options={'quantize_bounds': (tx0, ty1 - size, tx0 + size, ty1), 'extents': EXTENT},
                )
                w.write_tile(zxy_to_tileid(z, x, y), gzip.compress(data, 9)); n += 1
            print(f'zoom {z}: {len(tiles)} tiles', flush=True)
        lon = lambda x: x * 180.0 / ORIGIN
        lat = lambda y: math.degrees(2 * math.atan(math.exp(y / R)) - math.pi / 2)
        minx, miny = min(b[0] for b in allb), min(b[1] for b in allb)
        maxx, maxy = max(b[2] for b in allb), max(b[3] for b in allb)
        w.finalize({
            'tile_type': TileType.MVT, 'tile_compression': Compression.GZIP, 'min_zoom': minz, 'max_zoom': MAX_Z,
            'min_lon_e7': int(lon(minx) * 1e7), 'min_lat_e7': int(lat(miny) * 1e7), 'max_lon_e7': int(lon(maxx) * 1e7), 'max_lat_e7': int(lat(maxy) * 1e7),
            'center_zoom': 10, 'center_lon_e7': int((lon(minx) + lon(maxx)) / 2 * 1e7), 'center_lat_e7': int((lat(miny) + lat(maxy)) / 2 * 1e7),
        }, {
            'name': 'Slopem routes', 'description': 'Hiking and cycling routes, ski pistes and lifts from OpenStreetMap', 'attribution': '© OpenStreetMap contributors',
            'vector_layers': [{'id': l, 'fields': {}} for l in layers],
        })
    print(f'wrote {out}: {n} tiles, {os.path.getsize(out) / 1e6:.1f} MB, layers: {", ".join(layers)}')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--pbf', help='use this OSM extract instead of downloading one')
    ap.add_argument('--region', default='europe/slovakia', help='Geofabrik region path, e.g. europe/austria (default: europe/slovakia)')
    ap.add_argument('--out', default='public/maps/routes.pmtiles')
    a = ap.parse_args()
    pbf = a.pbf
    if not pbf:
        pbf = f"{a.region.split('/')[-1]}-latest.osm.pbf"
        if not os.path.exists(pbf):
            url = f'https://download.geofabrik.de/{a.region}-latest.osm.pbf'
            print('downloading', url, flush=True)
            urllib.request.urlretrieve(url, pbf)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    write_archive(read_osm(pbf), a.out)


if __name__ == '__main__':
    main()
