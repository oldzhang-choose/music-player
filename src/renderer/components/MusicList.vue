<script setup lang="ts">
import { useMusicStore } from '../stores/music'
import { useThemeStore } from '../stores/theme'
import { formatDuration, formatFileSize } from '../utils/format'

const musicStore = useMusicStore()
const themeStore = useThemeStore()


function selectMusic(music: any) {
  musicStore.playMusic(music)
}

function isSelected(music: any): boolean {
  return musicStore.currentMusic?.id === music.id
}

function addToNext(music: any) {
  musicStore.addToNext(music)
}

function removeMusic(music: any) {
  musicStore.removeMusic(music)
}

function toggleFavorite(music: any) {
  musicStore.toggleFavorite(music.id)
}
</script>

<template>
  <div class="flex-1 overflow-y-auto p-6">
    <div class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-3">
        <button
          @click="musicStore.toggleShowFavoritesOnly"
          :class="[
            'px-4 py-2 rounded-lg text-sm transition-all flex items-center gap-2',
            musicStore.showFavoritesOnly 
              ? (themeStore.currentTheme === 'dark'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'bg-red-50 border border-red-200 text-red-600')
              : (themeStore.currentTheme === 'dark'
                  ? 'bg-white/10 text-white/60 hover:bg-white/20'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
          ]"
        >
          <svg class="w-4 h-4" :class="musicStore.showFavoritesOnly ? 'fill-current' : ''" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
          </svg>
          <span>{{ musicStore.showFavoritesOnly ? '显示全部' : '仅显示收藏' }}</span>
        </button>
      </div>
      <div :class="['text-sm', themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-500']">
        共 {{ musicStore.filteredList.length }} 首音乐
      </div>
    </div>

    <div v-if="musicStore.isScanning" class="flex flex-col items-center justify-center h-64">
      <div class="w-24 h-24 rounded-full bg-gradient-to-br from-green-500/20 to-blue-500/20 flex items-center justify-center mb-4">
        <svg class="w-12 h-12 text-green-500 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
        </svg>
      </div>
      <p :class="themeStore.currentTheme === 'dark' ? 'text-white/80' : 'text-gray-700'">正在扫描本地音乐...</p>
      <p :class="['text-sm mt-1', themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400']">请稍候</p>
    </div>

    <div v-else-if="musicStore.filteredList.length === 0" class="flex flex-col items-center justify-center h-64">
      <div 
        :class="[
          'w-24 h-24 rounded-full flex items-center justify-center mb-4',
          themeStore.currentTheme === 'dark' ? 'bg-white/5' : 'bg-gray-100'
        ]"
      >
        <svg 
          :class="['w-12 h-12', themeStore.currentTheme === 'dark' ? 'text-white/30' : 'text-gray-400']" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/>
        </svg>
      </div>
      <p :class="[themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500']">暂无音乐文件</p>
      <p :class="['text-sm mt-1', themeStore.currentTheme === 'dark' ? 'text-white/30' : 'text-gray-400']">点击左侧"扫描音乐"按钮开始扫描</p>
    </div>

    <div v-else class="space-y-2">
      <div
        v-for="music in musicStore.filteredList"
        :key="music.id"
        :class="[
          'p-4 rounded-xl transition-all duration-200 cursor-pointer',
          themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-50',
          isSelected(music) 
            ? (themeStore.currentTheme === 'dark'
                ? 'bg-gradient-to-r from-green-500/20 to-blue-500/20 border border-green-500/30'
                : 'bg-gradient-to-r from-green-50 to-blue-50 border border-green-200')
            : (themeStore.currentTheme === 'dark' ? 'bg-white/5' : 'bg-white')
        ]"
        @click="selectMusic(music)"
      >
        <div class="flex items-center gap-4">
          <button
            @click.stop="selectMusic(music)"
            :class="[
              'w-12 h-12 rounded-lg flex items-center justify-center transition-all',
              isSelected(music) && musicStore.isPlaying 
                ? 'bg-gradient-to-br from-green-400 to-blue-500 animate-pulse' 
                : (themeStore.currentTheme === 'dark'
                    ? 'bg-white/10 hover:bg-white/20'
                    : 'bg-gray-100 hover:bg-gray-200'),
              isSelected(music) && themeStore.currentTheme === 'dark' ? 'text-white' : '',
              !isSelected(music) && themeStore.currentTheme === 'light' ? 'text-gray-700' : ''
            ]"
          >
            <svg v-if="!isSelected(music) || !musicStore.isPlaying" class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
            <svg v-else class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
            </svg>
          </button>
          <div class="flex-1 min-w-0">
            <h3 
              :class="[
                'font-medium truncate',
                themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
              ]"
            >{{ music.name }}</h3>
            <p 
              :class="[
                'text-xs truncate mt-1',
                themeStore.currentTheme === 'dark' ? 'text-white/30' : 'text-gray-400'
              ]"
            >{{ music.path }}</p>
          </div>
          <div 
            :class="[
              'flex items-center gap-4 text-sm',
              themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-500'
            ]"
          >
            <span>{{ formatFileSize(music.size) }}</span>
            <span>{{ formatDuration(music.duration) }}</span>
            <!-- Action Buttons -->
            <div class="flex items-center gap-2 ml-2" @click.stop>
              <!-- Favorite Button -->
              <button
                @click="toggleFavorite(music)"
                :class="[
                  'p-2 rounded-lg transition-all',
                  themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-100',
                  musicStore.isFavorite(music.id) ? 'text-red-500' : '',
                  !musicStore.isFavorite(music.id) && themeStore.currentTheme === 'dark' ? 'text-white/60 hover:text-white' : '',
                  !musicStore.isFavorite(music.id) && themeStore.currentTheme === 'light' ? 'text-gray-500 hover:text-gray-700' : ''
                ]"
                :title="musicStore.isFavorite(music.id) ? '取消收藏' : '收藏'"
              >
                <svg class="w-4 h-4" :class="musicStore.isFavorite(music.id) ? 'fill-current' : ''" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                </svg>
              </button>
              <button
                @click="addToNext(music)"
                :class="[
                  'p-2 rounded-lg transition-all',
                  themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-100',
                  themeStore.currentTheme === 'dark' ? 'text-white/60 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                ]"
                title="添加到下一首"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                </svg>
              </button>
              <button
                @click="removeMusic(music)"
                :class="[
                  'p-2 rounded-lg transition-all',
                  themeStore.currentTheme === 'dark' ? 'hover:bg-red-500/20' : 'hover:bg-red-50',
                  themeStore.currentTheme === 'dark' ? 'text-white/60 hover:text-red-400' : 'text-gray-500 hover:text-red-500'
                ]"
                title="从列表移除"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
