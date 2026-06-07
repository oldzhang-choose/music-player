"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCachedMusic = getCachedMusic;
exports.cacheMusic = cacheMusic;
exports.clearCache = clearCache;
exports.getLyrics = getLyrics;
exports.saveLyrics = saveLyrics;
exports.deleteLyrics = deleteLyrics;
exports.getPlaybackState = getPlaybackState;
exports.savePlaybackState = savePlaybackState;
exports.getAppState = getAppState;
exports.saveAppState = saveAppState;
exports.addToFavorites = addToFavorites;
exports.removeFromFavorites = removeFromFavorites;
exports.getTheme = getTheme;
exports.saveTheme = saveTheme;
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const fs_1 = require("fs");
let themeCache = null;
let musicCache = null;
let lyricCache = null;
let appStateCache = null;
function getMusicCacheFilePath() {
    const userDataPath = electron_1.app.getPath('userData');
    return path_1.default.join(userDataPath, 'music-cache.json');
}
function getLyricCacheFilePath() {
    const userDataPath = electron_1.app.getPath('userData');
    return path_1.default.join(userDataPath, 'lyric-cache.json');
}
function getPlaybackStateFilePath() {
    const userDataPath = electron_1.app.getPath('userData');
    return path_1.default.join(userDataPath, 'playback-state.json');
}
function getAppStateFilePath() {
    const userDataPath = electron_1.app.getPath('userData');
    return path_1.default.join(userDataPath, 'app-state.json');
}
function getThemeFilePath() {
    const userDataPath = electron_1.app.getPath('userData');
    return path_1.default.join(userDataPath, 'theme.json');
}
async function ensureDirExists() {
    const userDataPath = electron_1.app.getPath('userData');
    try {
        await fs_1.promises.access(userDataPath);
    }
    catch {
        await fs_1.promises.mkdir(userDataPath, { recursive: true });
    }
}
async function loadLyricCache() {
    if (lyricCache)
        return;
    const cachePath = getLyricCacheFilePath();
    try {
        const data = await fs_1.promises.readFile(cachePath, 'utf-8');
        const obj = JSON.parse(data);
        lyricCache = new Map(Object.entries(obj));
    }
    catch {
        lyricCache = new Map();
    }
}
async function saveLyricCache() {
    if (!lyricCache)
        return;
    const cachePath = getLyricCacheFilePath();
    await ensureDirExists();
    const obj = Object.fromEntries(lyricCache.entries());
    await fs_1.promises.writeFile(cachePath, JSON.stringify(obj, null, 2));
}
async function getCachedMusic() {
    if (musicCache) {
        return musicCache;
    }
    const cachePath = getMusicCacheFilePath();
    try {
        const data = await fs_1.promises.readFile(cachePath, 'utf-8');
        musicCache = JSON.parse(data);
        return musicCache;
    }
    catch {
        return [];
    }
}
async function cacheMusic(musicList) {
    const cachePath = getMusicCacheFilePath();
    await ensureDirExists();
    await fs_1.promises.writeFile(cachePath, JSON.stringify(musicList, null, 2));
    musicCache = musicList;
}
async function clearCache() {
    const cachePath = getMusicCacheFilePath();
    try {
        await fs_1.promises.unlink(cachePath);
    }
    catch {
        // ignore error
    }
    musicCache = null;
}
async function getLyrics(songName) {
    await loadLyricCache();
    return lyricCache?.get(songName) || null;
}
async function saveLyrics(songName, lyrics) {
    await loadLyricCache();
    if (lyricCache) {
        lyricCache.set(songName, lyrics);
        await saveLyricCache();
    }
}
async function deleteLyrics(songName) {
    await loadLyricCache();
    if (lyricCache) {
        lyricCache.delete(songName);
        await saveLyricCache();
    }
}
async function getPlaybackState() {
    const cachePath = getPlaybackStateFilePath();
    try {
        const data = await fs_1.promises.readFile(cachePath, 'utf-8');
        return JSON.parse(data);
    }
    catch {
        return {
            currentTime: 0,
            volume: 80
        };
    }
}
async function savePlaybackState(state) {
    const cachePath = getPlaybackStateFilePath();
    await ensureDirExists();
    await fs_1.promises.writeFile(cachePath, JSON.stringify(state, null, 2));
}
async function getAppState() {
    if (appStateCache) {
        return appStateCache;
    }
    const cachePath = getAppStateFilePath();
    try {
        const data = await fs_1.promises.readFile(cachePath, 'utf-8');
        appStateCache = JSON.parse(data);
        return appStateCache;
    }
    catch {
        appStateCache = {
            favorites: []
        };
        return appStateCache;
    }
}
async function saveAppState(state) {
    const cachePath = getAppStateFilePath();
    await ensureDirExists();
    await fs_1.promises.writeFile(cachePath, JSON.stringify(state, null, 2));
    appStateCache = state;
}
async function addToFavorites(musicId) {
    const state = await getAppState();
    if (!state.favorites.includes(musicId)) {
        state.favorites.push(musicId);
        await saveAppState(state);
    }
}
async function removeFromFavorites(musicId) {
    const state = await getAppState();
    state.favorites = state.favorites.filter(id => id !== musicId);
    await saveAppState(state);
}
async function getTheme() {
    if (themeCache) {
        return themeCache;
    }
    const cachePath = getThemeFilePath();
    try {
        const data = await fs_1.promises.readFile(cachePath, 'utf-8');
        const theme = JSON.parse(data);
        themeCache = theme;
        return theme;
    }
    catch {
        return null;
    }
}
async function saveTheme(theme) {
    const cachePath = getThemeFilePath();
    await ensureDirExists();
    await fs_1.promises.writeFile(cachePath, JSON.stringify(theme, null, 2));
    themeCache = theme;
}
