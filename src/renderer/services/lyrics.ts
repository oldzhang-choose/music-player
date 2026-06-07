export interface LyricLine {
  time: number
  text: string
  translation?: string
}

export interface SongDetail {
  id: number
  name: string
  artist: string
  album: string
  coverUrl: string
}

export interface LyricsProvider {
  name: string
  fetchLyrics(songName: string, artist?: string): Promise<LyricLine[] | null>
  fetchSongDetail?(songName: string, artist?: string): Promise<SongDetail | null>
}

export class NetEaseProvider implements LyricsProvider {
  name = '网易云音乐'

  async fetchLyrics(songName: string, artist?: string): Promise<LyricLine[] | null> {
    try {
      const parsed = parseSongInfoFromFilename(songName)
      const finalSongName = parsed.songName
      const finalArtist = parsed.artist || artist

      const searchQuery = finalArtist ? `${finalSongName} ${finalArtist}` : finalSongName
      const url = `https://music.163.com/api/search/get/web?csrf_token=hlpretag=&hlposttag=&s=${encodeURIComponent(searchQuery)}&type=1&offset=0&total=true&limit=1`
      const response = await fetch(url)
      const data = await response.json()
      if (!data || !data.result || data.result.songs.length === 0) return null
      
      const song = data.result.songs[0]
      const lyricUrl = `https://music.163.com/api/song/lyric?os=pc&id=${song.id}&lv=-1&kv=-1`
      const lyricResponse = await fetch(lyricUrl)
      const lyricData = await lyricResponse.json()
      if (!lyricData || !lyricData.lrc || !lyricData.lrc.lyric) return null
      
      const translationMap: Map<number, string> = new Map()
      if (lyricData.tlyric && lyricData.tlyric.lyric) {
        const translationLines = this.parseLyrics(lyricData.tlyric.lyric)
        translationLines.forEach(line => {
          translationMap.set(line.time, line.text)
        })
      }
      
      const lyrics = this.parseLyrics(lyricData.lrc.lyric)
      return lyrics.map(line => ({
        ...line,
        translation: translationMap.get(line.time)
      }))
    } catch {
      return null
    }
  }

  async fetchSongDetail(songName: string, artist?: string): Promise<SongDetail | null> {
    try {
      const parsed = parseSongInfoFromFilename(songName)
      const finalSongName = parsed.songName
      const finalArtist = parsed.artist || artist

      const searchQuery = finalArtist ? `${finalSongName} ${finalArtist}` : finalSongName
      const url = `https://music.163.com/api/search/get/web?csrf_token=hlpretag=&hlposttag=&s=${encodeURIComponent(searchQuery)}&type=1&offset=0&total=true&limit=1`
      const response = await fetch(url)
      const data = await response.json()
      
      if (!data || !data.result || data.result.songs.length === 0) return null
      
      const song = data.result.songs[0]
      
      return {
        id: song.id,
        name: song.name,
        artist: song.artists?.[0]?.name || song.artist || '',
        album: song.album?.name || '',
        coverUrl: song.album?.picUrl || song.al?.picUrl || ''
      }
    } catch {
      return null
    }
  }

  private parseLyrics(lyricText: string): LyricLine[] {
    const lines = lyricText.split('\n')
    const result: LyricLine[] = []
    const regex = /\[(\d{2}):(\d{2})\.(\d{3})\](.*)/

    for (const line of lines) {
      const match = line.match(regex)
      if (match) {
        const minutes = parseInt(match[1])
        const seconds = parseInt(match[2])
        const milliseconds = parseInt(match[3])
        const time = minutes * 60 + seconds + milliseconds / 1000
        const text = match[4].trim()
        if (text) {
          result.push({ time, text })
        }
      }
    }
    return result
  }
}

// 从文件名解析歌曲名和歌手
// 格式: "歌手名 - 歌曲名.mp3" 或 "歌曲名.mp3"
function parseSongInfoFromFilename(filename: string): { songName: string; artist?: string } {
  // 去掉扩展名
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, '')
  
  // 尝试用 " - " 分割
  const hyphenIndex = nameWithoutExt.indexOf(' - ')
  if (hyphenIndex !== -1) {
    const artist = nameWithoutExt.substring(0, hyphenIndex).trim()
    const songName = nameWithoutExt.substring(hyphenIndex + 3).trim()
    return { songName, artist }
  }
  
  // 如果没有找到 " - "，直接返回整个文件名作为歌曲名
  return { songName: nameWithoutExt.trim() }
}

export const providers: LyricsProvider[] = [
  new NetEaseProvider()
]

export async function getLyrics(songName: string, artist?: string, providerName?: string): Promise<LyricLine[] | null> {
  const targetProvider = providerName 
    ? providers.find(p => p.name === providerName)
    : null

  const providersToTry = targetProvider ? [targetProvider] : providers

  for (const provider of providersToTry) {
    const lyrics = await provider.fetchLyrics(songName, artist)
    if (lyrics && lyrics.length > 0) {
      return lyrics
    }
  }
  return null
}

export async function getSongDetail(songName: string, artist?: string, providerName?: string): Promise<SongDetail | null> {
  const targetProvider = providerName 
    ? providers.find(p => p.name === providerName)
    : null

  const providersToTry = targetProvider ? [targetProvider] : providers

  for (const provider of providersToTry) {
    if (provider.fetchSongDetail) {
      const detail = await provider.fetchSongDetail(songName, artist)
      if (detail) {
        return detail
      }
    }
  }
  return null
}

let lyricCache: Map<string, LyricLine[]> = new Map()

export function getCachedLyrics(songName: string): LyricLine[] | undefined {
  return lyricCache.get(songName)
}

export function cacheLyrics(songName: string, lyrics: LyricLine[]): void {
  lyricCache.set(songName, lyrics)
}

export async function fetchLyricsWithCache(songName: string, artist?: string, providerName?: string): Promise<{ lyrics: LyricLine[] | null; fromCache: boolean }> {
  const cached = getCachedLyrics(songName)
  if (cached) {
    return { lyrics: cached, fromCache: true }
  }

  const lyrics = await getLyrics(songName, artist, providerName)
  if (lyrics) {
    cacheLyrics(songName, lyrics)
  }
  return { lyrics, fromCache: false }
}