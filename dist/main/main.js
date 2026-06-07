"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = require("path");
const musicScanner_1 = require("./utils/musicScanner");
const database_1 = require("./utils/database");
let mainWindow = null;
let tray = null;
function createWindow() {
    // 获取图标路径，适配开发和生产环境
    let iconPath;
    if (process.env.NODE_ENV === 'development') {
        iconPath = (0, path_1.join)(__dirname, '../../build/icon.ico');
    }
    else {
        iconPath = (0, path_1.join)(__dirname, '../build/icon.ico');
    }
    mainWindow = new electron_1.BrowserWindow({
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
    });
    if (process.env.NODE_ENV === 'development') {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    }
    else {
        mainWindow.loadFile((0, path_1.join)(__dirname, '../renderer/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
    // 监听窗口状态变化
    mainWindow.on('maximize', () => {
        mainWindow?.webContents.send('window-state-changed', { isMaximized: true });
    });
    mainWindow.on('unmaximize', () => {
        mainWindow?.webContents.send('window-state-changed', { isMaximized: false });
    });
}
// 窗口控制 IPC
electron_1.ipcMain.handle('window-minimize', () => {
    mainWindow?.minimize();
});
electron_1.ipcMain.handle('window-maximize', () => {
    if (mainWindow?.isMaximized()) {
        mainWindow.unmaximize();
    }
    else {
        mainWindow?.maximize();
    }
});
electron_1.ipcMain.handle('window-close', () => {
    mainWindow?.close();
});
electron_1.ipcMain.handle('get-window-state', () => {
    return { isMaximized: mainWindow?.isMaximized() || false };
});
// 获取缓存的音乐列表
electron_1.ipcMain.handle('get-cached-music', async () => {
    return await (0, database_1.getCachedMusic)();
});
// 选择文件夹
electron_1.ipcMain.handle('select-folders', async () => {
    const result = await electron_1.dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory', 'multiSelections']
    });
    return result;
});
// 扫描音乐
electron_1.ipcMain.handle('scan-music', async (_, directories) => {
    const musicList = await (0, musicScanner_1.scanMusic)(directories);
    // 缓存扫描结果
    await (0, database_1.cacheMusic)(musicList);
    return musicList;
});
// 获取歌词
electron_1.ipcMain.handle('get-lyrics', async (_, songName) => {
    return await (0, database_1.getLyrics)(songName);
});
// 保存歌词
electron_1.ipcMain.handle('save-lyrics', async (_, songName, lyrics) => {
    await (0, database_1.saveLyrics)(songName, lyrics);
    return true;
});
// 获取播放状态
electron_1.ipcMain.handle('get-playback-state', async () => {
    return await (0, database_1.getPlaybackState)();
});
// 保存播放状态
electron_1.ipcMain.handle('save-playback-state', async (_, state) => {
    await (0, database_1.savePlaybackState)(state);
    return true;
});
// 获取应用状态（收藏等）
electron_1.ipcMain.handle('get-app-state', async () => {
    return await (0, database_1.getAppState)();
});
// 添加到收藏
electron_1.ipcMain.handle('add-to-favorites', async (_, musicId) => {
    await (0, database_1.addToFavorites)(musicId);
    return true;
});
// 从收藏移除
electron_1.ipcMain.handle('remove-from-favorites', async (_, musicId) => {
    await (0, database_1.removeFromFavorites)(musicId);
    return true;
});
// 保存应用状态
electron_1.ipcMain.handle('save-app-state', async (_, state) => {
    await (0, database_1.saveAppState)(state);
    return true;
});
// 获取主题
electron_1.ipcMain.handle('get-theme', async () => {
    return await (0, database_1.getTheme)();
});
// 保存主题
electron_1.ipcMain.handle('save-theme', async (_, theme) => {
    await (0, database_1.saveTheme)(theme);
    return true;
});
function createTray() {
    if (tray)
        return;
    try {
        // 获取图标路径，适配开发和生产环境
        let iconPath;
        if (process.env.NODE_ENV === 'development') {
            iconPath = (0, path_1.join)(__dirname, '../../build/icon.ico');
        }
        else {
            iconPath = (0, path_1.join)(__dirname, '../build/icon.ico');
        }
        tray = new electron_1.Tray(iconPath);
        const contextMenu = electron_1.Menu.buildFromTemplate([
            {
                label: '显示/隐藏',
                click: () => {
                    if (mainWindow) {
                        if (mainWindow.isVisible()) {
                            mainWindow.hide();
                        }
                        else {
                            mainWindow.show();
                            mainWindow.focus();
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
                    electron_1.app.quit();
                }
            }
        ]);
        tray.setToolTip('音乐播放器');
        tray.setContextMenu(contextMenu);
        // 点击托盘图标切换窗口显示
        tray.on('click', () => {
            if (mainWindow) {
                if (mainWindow.isVisible()) {
                    mainWindow.hide();
                }
                else {
                    mainWindow.show();
                    mainWindow.focus();
                }
            }
        });
    }
    catch (error) {
        console.error('创建托盘失败:', error);
    }
}
electron_1.app.whenReady().then(() => {
    createWindow();
    createTray();
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
electron_1.app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});
// 应用退出前清理托盘
electron_1.app.on('before-quit', () => {
    if (tray) {
        tray.destroy();
        tray = null;
    }
});
