import { app } from 'electron'
import path from 'path'
import { promises as fs } from 'fs'

export interface MusicItem {
  id: string
  name: string
  path: string
  size: number
  duration: number
  folder: string
  lastModified: number
}

export interface LyricLine {
  time: number
  text: string
}

export interface PlaybackState {
  musicId?: string
  currentTime: number
  volume: number
}

export interface AppState {
  favorites: string[]
  playMode?: string
}

export type Theme = 'dark' | 'light'

let themeCache: Theme | null = null

let musicCache: MusicItem[] | null = null
let lyricCache: Map<string, LyricLine[]> | null = null
let appStateCache: AppState | null = null

function getMusicCacheFilePath() {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'music-cache.json')
}

function getLyricCacheFilePath() {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'lyric-cache.json')
}

function getPlaybackStateFilePath() {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'playback-state.json')
}

function getAppStateFilePath() {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'app-state.json')
}

function getThemeFilePath() {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'theme.json')
}

async function ensureDirExists() {
  const userDataPath = app.getPath('userData')
  try {
    await fs.access(userDataPath)
  } catch {
    await fs.mkdir(userDataPath, { recursive: true })
  }
}

async function loadLyricCache() {
  if (lyricCache) return

  const cachePath = getLyricCacheFilePath()
  try {
    const data = await fs.readFile(cachePath, 'utf-8')
    const obj = JSON.parse(data) as Record<string, LyricLine[]>
    lyricCache = new Map(Object.entries(obj))
  } catch {
    lyricCache = new Map()
  }
}

async function saveLyricCache() {
  if (!lyricCache) return

  const cachePath = getLyricCacheFilePath()
  await ensureDirExists()
  const obj = Object.fromEntries(lyricCache.entries())
  await fs.writeFile(cachePath, JSON.stringify(obj, null, 2))
}

export async function getCachedMusic(): Promise<MusicItem[]> {
  if (musicCache) {
    return musicCache
  }

  const cachePath = getMusicCacheFilePath()
  try {
    const data = await fs.readFile(cachePath, 'utf-8')
    musicCache = JSON.parse(data) as MusicItem[]
    return musicCache
  } catch {
    return []
  }
}

export async function cacheMusic(musicList: MusicItem[]) {
  const cachePath = getMusicCacheFilePath()
  await ensureDirExists()
  await fs.writeFile(cachePath, JSON.stringify(musicList, null, 2))
  musicCache = musicList
}

export async function clearCache() {
  const cachePath = getMusicCacheFilePath()
  try {
    await fs.unlink(cachePath)
  } catch {
    // ignore error
  }
  musicCache = null
}

export async function getLyrics(songName: string): Promise<LyricLine[] | null> {
  await loadLyricCache()
  return lyricCache?.get(songName) || null
}

export async function saveLyrics(songName: string, lyrics: LyricLine[]) {
  await loadLyricCache()
  if (lyricCache) {
    lyricCache.set(songName, lyrics)
    await saveLyricCache()
  }
}

export async function deleteLyrics(songName: string) {
  await loadLyricCache()
  if (lyricCache) {
    lyricCache.delete(songName)
    await saveLyricCache()
  }
}

export async function getPlaybackState(): Promise<PlaybackState> {
  const cachePath = getPlaybackStateFilePath()
  try {
    const data = await fs.readFile(cachePath, 'utf-8')
    return JSON.parse(data) as PlaybackState
  } catch {
    return {
      currentTime: 0,
      volume: 80
    }
  }
}

export async function savePlaybackState(state: PlaybackState) {
  const cachePath = getPlaybackStateFilePath()
  await ensureDirExists()
  await fs.writeFile(cachePath, JSON.stringify(state, null, 2))
}

export async function getAppState(): Promise<AppState> {
  if (appStateCache) {
    return appStateCache
  }

  const cachePath = getAppStateFilePath()
  try {
    const data = await fs.readFile(cachePath, 'utf-8')
    appStateCache = JSON.parse(data) as AppState
    return appStateCache
  } catch {
    appStateCache = {
      favorites: []
    }
    return appStateCache
  }
}

export async function saveAppState(state: AppState) {
  const cachePath = getAppStateFilePath()
  await ensureDirExists()
  await fs.writeFile(cachePath, JSON.stringify(state, null, 2))
  appStateCache = state
}

export async function addToFavorites(musicId: string) {
  const state = await getAppState()
  if (!state.favorites.includes(musicId)) {
    state.favorites.push(musicId)
    await saveAppState(state)
  }
}

export async function removeFromFavorites(musicId: string) {
  const state = await getAppState()
  state.favorites = state.favorites.filter(id => id !== musicId)
  await saveAppState(state)
}

export async function getTheme(): Promise<Theme | null> {
  if (themeCache) {
    return themeCache
  }

  const cachePath = getThemeFilePath()
  try {
    const data = await fs.readFile(cachePath, 'utf-8')
    const theme = JSON.parse(data) as Theme
    themeCache = theme
    return theme
  } catch {
    return null
  }
}

export async function saveTheme(theme: Theme) {
  const cachePath = getThemeFilePath()
  await ensureDirExists()
  await fs.writeFile(cachePath, JSON.stringify(theme, null, 2))
  themeCache = theme
}
