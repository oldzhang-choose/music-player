# 🎵 Music Player

一个现代化的本地音乐播放器，基于 Electron + Vue + TypeScript 构建。

## ✨ 功能特性

### 核心功能
- 📂 **本地音乐管理** - 扫描并管理本地音乐文件
- 🎵 **歌词显示** - 支持LRC歌词同步显示
  - 鼠标滚动查看歌词
  - 3秒无操作自动回到当前播放位置
  - 点击歌词跳转到对应播放进度
- 🔊 **音效调节** - 内置10段均衡器，支持自定义音效预设
- 🎨 **主题切换** - 支持明暗主题切换

### 播放器功能
- ▶️ 播放/暂停/上一首/下一首
- 🔀 播放模式（顺序播放/随机播放/单曲循环）
- 🔊 音量控制
- 📊 播放进度条（支持拖动跳转）
- 📋 播放历史记录

### 界面特色
- 🎨 现代化UI设计，使用 Tailwind CSS
- 🌙 深色/浅色主题
- 📱 响应式布局
- ✨ 流畅的动画效果

## 🛠️ 技术栈

- **框架**: Electron 28 + Vue 3
- **构建工具**: Vite
- **语言**: TypeScript
- **状态管理**: Pinia
- **样式**: Tailwind CSS
- **数据库**: better-sqlite3
- **歌词解析**: 自定义LRC解析器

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
├── build/                 # 构建资源（图标等）
├── dist/                  # 编译输出目录
├── release-*/            # 打包输出目录
├── scripts/              # 构建脚本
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

## 🎨 界面预览

播放器采用现代化设计，支持：
- 左侧音乐列表和筛选功能
- 中间歌词显示区域（可点击交互）
- 底部播放控制栏

## 📝 许可证

本项目仅供学习交流使用。

## 🙏 致谢

感谢所有开源项目的贡献者们！
