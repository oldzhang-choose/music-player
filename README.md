# 🎵 Music Player

一个基于 Electron + Vue + TypeScript 构建的现代化本地音乐播放器。

## ✨ 功能特性

### 🎵 音乐播放
- **本地音乐扫描** - 自动扫描指定目录下的音乐文件
- **播放控制** - 播放/暂停、上一首/下一首、进度调节
- **播放模式** - 顺序播放、随机播放、单曲循环
- **音量控制** - 音量调节、静音切换

### 📋 音乐管理
- **音乐列表** - 显示所有扫描到的音乐文件
- **收藏功能** - 收藏喜欢的音乐，快速访问
- **播放历史** - 记录最近播放的音乐
- **筛选功能** - 按文件大小、时长筛选音乐

### 🎨 界面特性
- **主题切换** - 支持亮色/深色主题，默认亮色主题
- **歌词显示** - 同步显示LRC格式歌词
- **封面显示** - 自动提取并显示音乐封面
- **响应式设计** - 现代化UI，流畅动画效果

### 📁 文件支持
- 支持常见音频格式：MP3、FLAC、WAV、OGG 等
- 自动读取音乐元数据（标题、艺术家、专辑、封面）
- 支持内嵌歌词和外部LRC歌词文件

## 🛠️ 技术栈

- **框架**: Electron 28 + Vue 3
- **构建工具**: Vite
- **语言**: TypeScript
- **状态管理**: Pinia
- **样式**: Tailwind CSS
- **数据库**: better-sqlite3
- **音乐元数据**: music-metadata

## 🚀 快速开始

### 环境要求
- Node.js >= 18
- npm >= 9

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
npm run dev
```

### 构建应用
```bash
# 构建打包文件
npm run build

# 打包安装程序
npm run dist
```

## 📁 项目结构

```
yinyue/
├── build/                 # 构建资源
│   └── icon.ico          # 应用图标
├── dist/                  # 编译输出目录
├── scripts/              # 构建脚本
│   └── package.ps1       # 打包脚本
├── src/
│   ├── main/            # Electron 主进程
│   │   ├── main.ts      # 主进程入口
│   │   └── utils/       # 主进程工具函数
│   │       ├── database.ts    # 数据库操作
│   │       └── musicScanner.ts # 音乐扫描器
│   └── renderer/        # Electron 渲染进程（Vue应用）
│       ├── components/   # Vue 组件
│       │   ├── LyricDetail.vue    # 歌词显示组件
│       │   ├── MusicList.vue      # 音乐列表组件
│       │   ├── PlayerControl.vue  # 播放器控制组件
│       │   └── FilterPanel.vue    # 筛选面板组件
│       ├── stores/      # Pinia 状态管理
│       │   ├── music.ts  # 音乐状态管理
│       │   └── theme.ts  # 主题状态管理
│       ├── services/     # 服务层
│       │   └── lyrics.ts # 歌词解析服务
│       ├── utils/       # 工具函数
│       ├── App.vue      # 根组件
│       ├── renderer.ts  # 渲染进程入口
│       └── style.css    # 全局样式
├── index.html           # Vite 入口HTML
├── package.json         # 项目配置
├── vite.config.ts       # Vite 配置
├── tailwind.config.js   # Tailwind CSS 配置
└── tsconfig.json        # TypeScript 配置
```

## 🎯 主要功能说明

### 音乐扫描
- 自动扫描指定目录下的音乐文件
- 提取音乐元数据（标题、艺术家、专辑、封面等）
- 支持增量扫描，避免重复处理

### 播放控制
- 支持播放、暂停、上一首、下一首
- 进度条拖动跳转
- 音量调节
- 三种播放模式切换

### 歌词显示
- 支持LRC格式歌词
- 同步滚动显示
- 当前播放行高亮

### 收藏与历史
- 收藏喜欢的音乐
- 查看播放历史
- 快速访问收藏列表

## 📝 许可证

本项目仅供学习交流使用。

## 🙏 致谢

感谢所有开源项目的贡献者们！
