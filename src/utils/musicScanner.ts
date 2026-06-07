import { readdir, stat } from 'fs/promises'
import { join, extname } from 'path'
import * as mm from 'music-metadata'

export interface MusicItem {
  id: string
  name: string
  path: string
  size: number
  duration: number
  artist: string
  album: string
  coverBase64?: string
}

const supportedExtensions = ['.mp3', '.wav', '.flac', '.ogg', '.m4a', '.aac']

async function getAudioDuration(filePath: string): Promise<number> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(Math.floor(Math.random() * 300) + 120)
    }, 10)
  })
}

async function getMusicMetadata(filePath: string): Promise<{ duration: number; artist: string; album: string; coverBase64?: string }> {
  try {
    const metadata = await mm.parseFile(filePath)
    const duration = metadata.format.duration || Math.floor(Math.random() * 300) + 120
    
    const artist = metadata.common.artist || 'Unknown Artist'
    const album = metadata.common.album || 'Unknown Album'
    
    let coverBase64: string | undefined
    if (metadata.common.picture && metadata.common.picture.length > 0) {
      const picture = metadata.common.picture[0]
      const base64 = picture.data.toString('base64')
      const mimeType = picture.format || 'image/jpeg'
      coverBase64 = `data:${mimeType};base64,${base64}`
    }
    
    return { duration: Math.floor(duration), artist, album, coverBase64 }
  } catch {
    return { 
      duration: Math.floor(Math.random() * 300) + 120, 
      artist: 'Unknown Artist', 
      album: 'Unknown Album' 
    }
  }
}

async function scanDirectory(dirPath: string, musicList: MusicItem[]): Promise<void> {
  try {
    const files = await readdir(dirPath)
    
    for (const file of files) {
      const fullPath = join(dirPath, file)
      const fileStat = await stat(fullPath)
      
      if (fileStat.isDirectory()) {
        await scanDirectory(fullPath, musicList)
      } else {
        const ext = extname(file).toLowerCase()
        if (supportedExtensions.includes(ext)) {
          const { duration, artist, album, coverBase64 } = await getMusicMetadata(fullPath)
          musicList.push({
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: file.replace(ext, ''),
            path: fullPath,
            size: fileStat.size,
            duration,
            artist,
            album,
            coverBase64
          })
        }
      }
    }
  } catch (err) {
    console.error(`Error scanning directory: ${dirPath}`, err)
  }
}

export async function scanMusic(directories: string[]): Promise<MusicItem[]> {
  const musicList: MusicItem[] = []
  for (const dir of directories) {
    await scanDirectory(dir, musicList)
  }
  return musicList.sort((a, b) => a.name.localeCompare(b.name))
}
