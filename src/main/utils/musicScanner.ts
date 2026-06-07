import { readdir, stat } from 'fs/promises'
import { join, extname, basename } from 'path'
import * as mm from 'music-metadata'

export interface MusicItem {
  id: string
  name: string
  path: string
  size: number
  duration: number
  folder: string
  lastModified: number
}

const supportedExtensions = ['.mp3', '.wav', '.flac', '.ogg', '.m4a', '.aac']

async function getAudioMetadata(filePath: string, folderPath: string, fileStat: any): Promise<MusicItem> {
  const fileName = basename(filePath, extname(filePath))
  
  try {
    const metadata = await mm.parseFile(filePath, {
      duration: true
    })
    
    return {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: fileName,
      path: filePath,
      size: fileStat.size,
      duration: metadata.format.duration || 0,
      folder: folderPath,
      lastModified: fileStat.mtimeMs
    }
  } catch (error) {
    console.warn(`Failed to read metadata for ${filePath}:`, error)
    return {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: fileName,
      path: filePath,
      size: fileStat.size,
      duration: 180,
      folder: folderPath,
      lastModified: fileStat.mtimeMs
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
          const musicItem = await getAudioMetadata(fullPath, dirPath, fileStat)
          musicList.push(musicItem)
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
