<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import MusicList from './components/MusicList.vue'
import PlayerControl from './components/PlayerControl.vue'
import FilterPanel from './components/FilterPanel.vue'
import LyricDetail from './components/LyricDetail.vue'
import { useMusicStore } from './stores/music'
import { useThemeStore } from './stores/theme'

const musicStore = useMusicStore()
const themeStore = useThemeStore()
const showFilter = ref(false)
const isMaximized = ref(false)
const showPlaylist = ref(false)
const showLyricDetail = ref(false)
const sidebarWidth = ref(256)
const playlistContainerRef = ref<HTMLElement | null>(null)

const isResizing = ref(false)

const startResize = (e: MouseEvent) => {
  isResizing.value = true
  document.addEventListener('mousemove', handleResize)
  document.addEventListener('mouseup', stopResize)
}

const handleResize = (e: MouseEvent) => {
  if (isResizing.value) {
    const newWidth = Math.max(150, Math.min(400, e.clientX))
    sidebarWidth.value = newWidth
  }
}

const stopResize = () => {
  isResizing.value = false
  document.removeEventListener('mousemove', handleResize)
  document.removeEventListener('mouseup', stopResize)
}

const electron = (window as any).require('electron')
const { ipcRenderer } = electron

const handleMinimize = () => {
  ipcRenderer.invoke('window-minimize')
}

const handleMaximize = () => {
  ipcRenderer.invoke('window-maximize')
}

const handleClose = () => {
  ipcRenderer.invoke('window-close')
}

const handleWindowStateChange = (_event: any, state: { isMaximized: boolean }) => {
  isMaximized.value = state.isMaximized
}

const removeFromPlaylist = (music: any) => {
  const index = musicStore.filteredList.findIndex(m => m.id === music.id)
  if (index > -1) {
    musicStore.filteredList.splice(index, 1)
  }
}

const playFromPlaylist = (music: any) => {
  musicStore.playMusic(music)
}

const playModeIcon = computed(() => {
  switch (musicStore.playMode) {
    case 'order':
      return 'M8 5v14l11-7z'
    case 'list-loop':
      return 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4'
    case 'single-loop':
      return 'M7 11l5-5m0 0l5 5m-5-5v12'
    case 'shuffle':
      return 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z'
    default:
      return 'M8 5v14l11-7z'
  }
})

const playModeTooltip = computed(() => {
  switch (musicStore.playMode) {
    case 'order':
      return '顺序播放'
    case 'list-loop':
      return '列表循环'
    case 'single-loop':
      return '单曲循环'
    case 'shuffle':
      return '随机播放'
    default:
      return '顺序播放'
  }
})

watch(showPlaylist, async (newVal) => {
  if (newVal) {
    await nextTick()
    setTimeout(() => {
      scrollToCurrentMusic()
    }, 50)
  }
})

function scrollToCurrentMusic() {
  if (!playlistContainerRef.value || !musicStore.currentMusic) return
  
  const container = playlistContainerRef.value
  const currentMusicId = musicStore.currentMusic.id
  
  const musicElements = container.querySelectorAll('[data-music-id]')
  let currentElement: HTMLElement | null = null
  
  for (const el of musicElements) {
    if ((el as HTMLElement).dataset.musicId === currentMusicId) {
      currentElement = el as HTMLElement
      break
    }
  }
  
  if (currentElement) {
    const containerHeight = container.clientHeight
    const elementTop = currentElement.offsetTop
    const elementHeight = currentElement.offsetHeight
    
    const targetScrollTop = elementTop - containerHeight / 2 + elementHeight / 2
    
    container.scrollTo({
      top: Math.max(0, targetScrollTop),
      behavior: 'smooth'
    })
  }
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.target instanceof HTMLInputElement) return
  
  switch (e.code) {
    case 'Space':
      e.preventDefault()
      musicStore.togglePlay()
      break
    case 'ArrowLeft':
      e.preventDefault()
      musicStore.seekTo(Math.max(0, musicStore.currentTime - 10))
      break
    case 'ArrowRight':
      e.preventDefault()
      musicStore.seekTo(Math.min(musicStore.totalDuration, musicStore.currentTime + 10))
      break
    case 'ArrowUp':
      e.preventDefault()
      musicStore.setVolume(Math.min(100, musicStore.volume + 10))
      break
    case 'ArrowDown':
      e.preventDefault()
      musicStore.setVolume(Math.max(0, musicStore.volume - 10))
      break
    case 'MediaPlayPause':
      musicStore.togglePlay()
      break
    case 'MediaNextTrack':
      musicStore.nextMusic()
      break
    case 'MediaPreviousTrack':
      musicStore.prevMusic()
      break
    case 'KeyM':
      musicStore.cyclePlayMode()
      break
    case 'KeyF':
      if (musicStore.currentMusic) {
        musicStore.toggleFavorite(musicStore.currentMusic.id)
      }
      break
  }
}

onMounted(async () => {
  const state = await ipcRenderer.invoke('get-window-state')
  isMaximized.value = state.isMaximized
  ipcRenderer.on('window-state-changed', handleWindowStateChange)
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  ipcRenderer.removeListener('window-state-changed', handleWindowStateChange)
  document.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <div 
    class="h-full flex flex-col"
    :class="[
      themeStore.currentTheme === 'dark' 
        ? 'bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900' 
        : 'bg-gradient-to-br from-slate-50 via-purple-50 to-slate-100'
    ]"
  >
    <header 
      :class="[
        'border-b',
        themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
      ]"
    >
      <div
        class="h-14 flex items-center px-4"
        style="-webkit-app-region: drag"
      >
        <div class="flex items-center gap-3 flex-1">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-400/80 to-purple-500/80 flex items-center justify-center" style="-webkit-app-region: no-drag">
            <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
          <h1 class="text-lg font-semibold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
            Music Player
          </h1>
        </div>

        <div class="flex items-center gap-3 mr-4" style="-webkit-app-region: no-drag">
          <div class="relative">
            <input
              type="text"
              :value="musicStore.searchQuery"
              @input="(e) => musicStore.setSearchQuery((e.target as HTMLInputElement).value)"
              placeholder="搜索歌曲..."
              :class="[
                'w-64 px-4 py-1.5 pl-10 rounded-lg border text-sm focus:outline-none transition-all',
                themeStore.currentTheme === 'dark'
                  ? 'bg-white/10 border-white/20 text-white placeholder-white/40 focus:border-blue-500/50'
                  : 'bg-white/80 border-gray-300 text-gray-800 placeholder-gray-500 focus:border-blue-500'
              ]"
            />
            <svg 
              :class="['absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4', themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-500']" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0a7 7 0 0114 0z"/>
            </svg>
          </div>

          <button
            @click="themeStore.toggleTheme()"
            :class="[
              'p-2 rounded-lg transition-all flex items-center justify-center',
              themeStore.currentTheme === 'dark'
                ? 'bg-white/10 hover:bg-white/20'
                : 'bg-white/80 hover:bg-white border border-gray-200'
            ]"
            title="切换主题"
          >
            <svg 
              v-if="themeStore.currentTheme === 'dark'" 
              class="w-5 h-5 text-white" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>
            </svg>
            <svg 
              v-else 
              class="w-5 h-5 text-gray-700" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0a4 4 0 018 0z"/>
            </svg>
          </button>

          <button
            @click="showFilter = !showFilter"
            :class="[
              'px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 text-sm',
              themeStore.currentTheme === 'dark'
                ? 'bg-white/10 hover:bg-white/20'
                : 'bg-white/80 hover:bg-white border border-gray-200'
            ]"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM13 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1h-6a1 1 0 01-1-1v-6z"/>
            </svg>
            <span>筛选</span>
          </button>
        </div>

        <div class="flex items-center gap-1" style="-webkit-app-region: no-drag">
          <button
            @click="handleMinimize"
            :class="[
              'w-10 h-10 flex items-center justify-center rounded-md transition-all',
              themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-200'
            ]"
          >
            <svg 
              :class="['w-4 h-4', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-600']" 
              fill="currentColor" 
              viewBox="0 0 24 24"
            >
              <path d="M5 12h14v1H5z"/>
            </svg>
          </button>

          <button
            @click="handleMaximize"
            :class="[
              'w-10 h-10 flex items-center justify-center rounded-md transition-all',
              themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-200'
            ]"
          >
            <svg 
              v-if="!isMaximized" 
              :class="['w-4 h-4', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-600']" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4h16v16H4z"/>
            </svg>
            <svg 
              v-else 
              :class="['w-4 h-4', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-600']" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 8h8v8H8z"/>
            </svg>
          </button>

          <button
            @click="handleClose"
            class="w-10 h-10 flex items-center justify-center rounded-md hover:bg-red-500/80 transition-all"
          >
            <svg 
              :class="['w-4 h-4', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-600']" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 6l12 12M18 6l-12 12"/>
            </svg>
          </button>
        </div>
      </div>
    </header>

    <main class="flex-1 overflow-hidden flex">
      <div 
        :class="[
          'border-r p-4 overflow-y-auto',
          themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
        ]"
        :style="{ width: sidebarWidth + 'px' }"
      >
        <div class="mb-4">
          <button
            @click="musicStore.scanMusic"
            :disabled="musicStore.isScanning"
            :class="[
              'w-full px-3 py-2 rounded-lg text-left transition-all mb-2 flex items-center gap-2',
              musicStore.isScanning
                ? 'bg-gray-600/50 cursor-not-allowed text-white/50'
                : themeStore.currentTheme === 'dark'
                  ? 'bg-gradient-to-r from-green-500/20 to-emerald-600/20 hover:from-green-500/30 hover:to-emerald-600/30 text-white'
                  : 'bg-gradient-to-r from-green-500/10 to-emerald-600/10 hover:from-green-500/20 hover:to-emerald-600/20 text-gray-700'
            ]"
          >
            <svg
              v-if="musicStore.isScanning"
              class="w-4 h-4 animate-spin"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <svg
              v-else
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0a7 7 0 0114 0z"
              />
            </svg>
            <span class="text-sm font-medium">{{ musicStore.isScanning ? '扫描中...' : '扫描音乐' }}</span>
          </button>

          <button
            @click="musicStore.selectFolder(null)"
            :class="[
              'w-full px-3 py-2 rounded-lg text-left transition-all mt-2',
              musicStore.selectedFolder === null && musicStore.searchQuery === '' 
                ? (themeStore.currentTheme === 'dark'
                    ? 'bg-gradient-to-r from-green-500/20 to-blue-500/20 text-white'
                    : 'bg-gradient-to-r from-green-500/10 to-blue-500/10 text-gray-800')
                : (themeStore.currentTheme === 'dark'
                    ? 'hover:bg-white/10 text-white/60 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-800')
            ]"
          >
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
              </svg>
              <span class="text-sm font-medium">全部音乐</span>
            </div>
          </button>

          <div class="mt-4">
            <div 
              :class="[
                'mb-2 text-xs font-semibold uppercase tracking-wider',
                themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400'
              ]"
            >排序方式</div>
            <div class="space-y-1">
              <button
                @click="musicStore.setSortBy('name')"
                :class="[
                  'w-full px-3 py-2 rounded-lg text-left transition-all text-sm',
                  themeStore.currentTheme === 'dark'
                    ? 'hover:bg-white/10 text-white/60 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-800'
                ]"
              >
                <span 
                  :class="{ 
                    'font-medium': musicStore.sortBy === 'name',
                    'text-white': musicStore.sortBy === 'name' && themeStore.currentTheme === 'dark',
                    'text-gray-800': musicStore.sortBy === 'name' && themeStore.currentTheme === 'light'
                  }"
                >
                  {{ musicStore.sortBy === 'name' ? (musicStore.sortOrder === 'asc' ? '↑ ' : '↓ ') : '' }}名称
                </span>
              </button>
              <button
                @click="musicStore.setSortBy('duration')"
                :class="[
                  'w-full px-3 py-2 rounded-lg text-left transition-all text-sm',
                  themeStore.currentTheme === 'dark'
                    ? 'hover:bg-white/10 text-white/60 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-800'
                ]"
              >
                <span 
                  :class="{ 
                    'font-medium': musicStore.sortBy === 'duration',
                    'text-white': musicStore.sortBy === 'duration' && themeStore.currentTheme === 'dark',
                    'text-gray-800': musicStore.sortBy === 'duration' && themeStore.currentTheme === 'light'
                  }"
                >
                  {{ musicStore.sortBy === 'duration' ? (musicStore.sortOrder === 'asc' ? '↑ ' : '↓ ') : '' }}时长
                </span>
              </button>
              <button
                @click="musicStore.setSortBy('date')"
                :class="[
                  'w-full px-3 py-2 rounded-lg text-left transition-all text-sm',
                  themeStore.currentTheme === 'dark'
                    ? 'hover:bg-white/10 text-white/60 hover:text-white'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-800'
                ]"
              >
                <span 
                  :class="{ 
                    'font-medium': musicStore.sortBy === 'date',
                    'text-white': musicStore.sortBy === 'date' && themeStore.currentTheme === 'dark',
                    'text-gray-800': musicStore.sortBy === 'date' && themeStore.currentTheme === 'light'
                  }"
                >
                  {{ musicStore.sortBy === 'date' ? (musicStore.sortOrder === 'asc' ? '↑ ' : '↓ ') : '' }}日期
                </span>
              </button>
            </div>
          </div>
        </div>
        
        <div 
          :class="[
            'mb-2 text-xs font-semibold uppercase tracking-wider',
            themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400'
          ]"
        >Folders</div>
        <div class="space-y-1">
          <div
            v-for="folder in musicStore.folderList"
            :key="folder"
          >
            <button
              @click="musicStore.selectFolder(folder)"
              :class="[
                'w-full px-3 py-2 rounded-lg text-left transition-all',
                musicStore.selectedFolder === folder 
                  ? (themeStore.currentTheme === 'dark'
                      ? 'bg-gradient-to-r from-green-500/20 to-blue-500/20 text-white'
                      : 'bg-gradient-to-r from-green-500/10 to-blue-500/10 text-gray-800')
                  : (themeStore.currentTheme === 'dark'
                      ? 'hover:bg-white/10 text-white/60 hover:text-white'
                      : 'hover:bg-gray-100 text-gray-600 hover:text-gray-800')
              ]"
            >
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
                </svg>
                <span class="text-sm truncate">{{ folder.split('\\').pop() || folder.split('/').pop() }}</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div
        class="w-1 cursor-col-resize bg-transparent hover:bg-white/20 transition-colors flex-shrink-0"
        @mousedown="startResize"
      ></div>

      <div class="flex-1 flex flex-col overflow-hidden">
        <FilterPanel v-if="showFilter" />
        <MusicList />
      </div>
    </main>

    <PlayerControl 
      @toggle-playlist="showPlaylist = !showPlaylist" 
      @show-detail="showLyricDetail = true"
      @cycle-play-mode="musicStore.cyclePlayMode"
      :play-mode="musicStore.playMode"
      :play-mode-icon="playModeIcon"
      :play-mode-tooltip="playModeTooltip"
    />

    <div v-if="showPlaylist" class="fixed bottom-24 right-4 z-50">
      <div 
        :class="[
          'rounded-2xl w-[400px] max-h-[400px] border shadow-2xl overflow-hidden',
          themeStore.currentTheme === 'dark' 
            ? 'bg-slate-800 border-white/10' 
            : 'bg-white border-gray-200'
        ]"
      >
        <div 
          :class="[
            'p-4 border-b flex items-center justify-between',
            themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
          ]"
        >
          <h3 
            :class="[
              'text-lg font-semibold',
              themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
            ]"
          >播放列表</h3>
          <button
            @click="showPlaylist = false"
            :class="[
              'w-8 h-8 rounded-lg flex items-center justify-center transition-all',
              themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-100'
            ]"
          >
            <svg 
              :class="['w-5 h-5', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-500']" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="p-3 overflow-y-auto max-h-[300px]" ref="playlistContainerRef">
          <div 
            v-if="musicStore.filteredList.length === 0" 
            :class="['text-center py-8', themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-400']"
          >
            <p>播放列表为空</p>
          </div>
          <div
            v-for="(music, index) in musicStore.filteredList"
            :key="music.id"
            :data-music-id="music.id"
            class="flex items-center gap-3 p-2 rounded-lg transition-all group cursor-pointer"
            :class="[
              musicStore.currentMusic?.id === music.id && themeStore.currentTheme === 'dark' ? 'bg-green-500/20' : '',
              musicStore.currentMusic?.id === music.id && themeStore.currentTheme === 'light' ? 'bg-green-100' : '',
              themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-50'
            ]"
            @click="playFromPlaylist(music)"
          >
            <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center flex-shrink-0">
              <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <h4 
                :class="['text-sm font-medium truncate', themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800']"
              >{{ music.name }}</h4>
            </div>
            <button
              @click.stop="removeFromPlaylist(music)"
              class="w-7 h-7 rounded-lg hover:bg-red-500/50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
              title="移除"
            >
              <svg 
                :class="['w-3 h-3', themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-500']" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <LyricDetail v-if="showLyricDetail" @close="showLyricDetail = false" />
  </div>
</template>
