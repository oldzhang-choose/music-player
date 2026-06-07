"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanMusic = scanMusic;
const promises_1 = require("fs/promises");
const path_1 = require("path");
const mm = __importStar(require("music-metadata"));
const supportedExtensions = ['.mp3', '.wav', '.flac', '.ogg', '.m4a', '.aac'];
async function getAudioMetadata(filePath, folderPath, fileStat) {
    const fileName = (0, path_1.basename)(filePath, (0, path_1.extname)(filePath));
    try {
        const metadata = await mm.parseFile(filePath, {
            duration: true
        });
        return {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: fileName,
            path: filePath,
            size: fileStat.size,
            duration: metadata.format.duration || 0,
            folder: folderPath,
            lastModified: fileStat.mtimeMs
        };
    }
    catch (error) {
        console.warn(`Failed to read metadata for ${filePath}:`, error);
        return {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: fileName,
            path: filePath,
            size: fileStat.size,
            duration: 180,
            folder: folderPath,
            lastModified: fileStat.mtimeMs
        };
    }
}
async function scanDirectory(dirPath, musicList) {
    try {
        const files = await (0, promises_1.readdir)(dirPath);
        for (const file of files) {
            const fullPath = (0, path_1.join)(dirPath, file);
            const fileStat = await (0, promises_1.stat)(fullPath);
            if (fileStat.isDirectory()) {
                await scanDirectory(fullPath, musicList);
            }
            else {
                const ext = (0, path_1.extname)(file).toLowerCase();
                if (supportedExtensions.includes(ext)) {
                    const musicItem = await getAudioMetadata(fullPath, dirPath, fileStat);
                    musicList.push(musicItem);
                }
            }
        }
    }
    catch (err) {
        console.error(`Error scanning directory: ${dirPath}`, err);
    }
}
async function scanMusic(directories) {
    const musicList = [];
    for (const dir of directories) {
        await scanDirectory(dir, musicList);
    }
    return musicList.sort((a, b) => a.name.localeCompare(b.name));
}
