import { app, BrowserWindow, ipcMain, dialog, Tray, Menu } from 'electron'
import { join } from 'path'
import { scanMusic } from './utils/musicScanner'
import { getCachedMusic, cacheMusic, getLyrics, saveLyrics, getPlaybackState, savePlaybackState, PlaybackState, getAppState, addToFavorites, removeFromFavorites, saveAppState, AppState, getTheme, saveTheme, Theme } from './utils/database'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

function createWindow() {
  // 获取图标路径，适配开发和生产环境
  let iconPath: string
  if (process.env.NODE_ENV === 'development') {
    iconPath = join(__dirname, '../../build/icon.ico')
  } else {
    iconPath = join(__dirname, '../build/icon.ico')
  }

  mainWindow = new BrowserWindow({
    width: 1024,
    height: 768,
    minWidth: 800,
    minHeight: 600,
    title: 'Music Player',
    frame: false,
    titleBarStyle: 'hidden',
    icon: iconPath,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // 监听窗口状态变化
  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-state-changed', { isMaximized: true })
  })

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-state-changed', { isMaximized: false })
  })
}

// 窗口控制 IPC
ipcMain.handle('window-minimize', () => {
  mainWindow?.minimize()
})

ipcMain.handle('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.handle('window-close', () => {
  mainWindow?.close()
})

ipcMain.handle('get-window-state', () => {
  return { isMaximized: mainWindow?.isMaximized() || false }
})

// 获取缓存的音乐列表
ipcMain.handle('get-cached-music', async () => {
  return await getCachedMusic()
})

// 选择文件夹
ipcMain.handle('select-folders', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'multiSelections']
  })
  return result
})

// 扫描音乐
ipcMain.handle('scan-music', async (_, directories: string[]) => {
  const musicList = await scanMusic(directories)
  // 缓存扫描结果
  await cacheMusic(musicList)
  return musicList
})

// 获取歌词
ipcMain.handle('get-lyrics', async (_, songName: string) => {
  return await getLyrics(songName)
})

// 保存歌词
ipcMain.handle('save-lyrics', async (_, songName: string, lyrics: any[]) => {
  await saveLyrics(songName, lyrics)
  return true
})

// 获取播放状态
ipcMain.handle('get-playback-state', async () => {
  return await getPlaybackState()
})

// 保存播放状态
ipcMain.handle('save-playback-state', async (_, state: PlaybackState) => {
  await savePlaybackState(state)
  return true
})

// 获取应用状态（收藏等）
ipcMain.handle('get-app-state', async () => {
  return await getAppState()
})

// 添加到收藏
ipcMain.handle('add-to-favorites', async (_, musicId: string) => {
  await addToFavorites(musicId)
  return true
})

// 从收藏移除
ipcMain.handle('remove-from-favorites', async (_, musicId: string) => {
  await removeFromFavorites(musicId)
  return true
})

// 保存应用状态
ipcMain.handle('save-app-state', async (_, state: AppState) => {
  await saveAppState(state)
  return true
})

// 获取主题
ipcMain.handle('get-theme', async () => {
  return await getTheme()
})

// 保存主题
ipcMain.handle('save-theme', async (_, theme: Theme) => {
  await saveTheme(theme)
  return true
})

function createTray() {
  if (tray) return
  
  try {
    // 获取图标路径，适配开发和生产环境
    let iconPath: string
    if (process.env.NODE_ENV === 'development') {
      iconPath = join(__dirname, '../../build/icon.ico')
    } else {
      iconPath = join(__dirname, '../build/icon.ico')
    }
    tray = new Tray(iconPath)
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '显示/隐藏',
        click: () => {
          if (mainWindow) {
            if (mainWindow.isVisible()) {
              mainWindow.hide()
            } else {
              mainWindow.show()
              mainWindow.focus()
            }
          }
        }
      },
      {
        type: 'separator'
      },
      {
        label: '退出',
        click: () => {
          app.quit()
        }
      }
    ])
    
    tray.setToolTip('音乐播放器')
    tray.setContextMenu(contextMenu)
    
    // 点击托盘图标切换窗口显示
    tray.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isVisible()) {
          mainWindow.hide()
        } else {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    })
  } catch (error) {
    console.error('创建托盘失败:', error)
  }
}

app.whenReady().then(() => {
  createWindow()
  createTray()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

// 应用退出前清理托盘
app.on('before-quit', () => {
  if (tray) {
    tray.destroy()
    tray = null
  }
})
