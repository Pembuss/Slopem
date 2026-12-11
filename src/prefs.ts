import type { Sport } from './types'

export const getLastSport = (): Sport => (localStorage.getItem('lastSport') as Sport) || 'ski'
export const setLastSport = (s: Sport) => localStorage.setItem('lastSport', s)
export const getAutoPause = () => localStorage.getItem('autoPause') !== '0' // default on
export const setAutoPause = (on: boolean) => localStorage.setItem('autoPause', on ? '1' : '0')
