<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMusicStore } from '../stores/music'
import { useThemeStore } from '../stores/theme'
import { formatDuration } from '../utils/format'

const musicStore = useMusicStore()
const themeStore = useThemeStore()
const showSleepTimerMenu = ref(false)
const showHistoryMenu = ref(false)
const sleepTimerMinutes = ref(30)

defineProps<{
  playMode?: string
  playModeIcon?: string
  playModeTooltip?: string
}>()

const emit = defineEmits<{
  (e: 'toggle-playlist'): void
  (e: 'show-detail'): void
  (e: 'cycle-play-mode'): void
}>()

const progress = computed(() => {
  if (!musicStore.currentMusic || musicStore.totalDuration === 0)
    return 0
  return (musicStore.currentTime / musicStore.totalDuration) * 100
})

const sleepTimerDisplay = computed(() => {
  const mins = Math.floor(musicStore.sleepTimerRemaining / 60)
  const secs = musicStore.sleepTimerRemaining % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
})

function handleProgressChange(event: Event) {
  const target = event.target as HTMLInputElement
  const newTime = (parseFloat(target.value) / 100) * musicStore.totalDuration
  musicStore.seekTo(newTime)
}

function handleVolumeChange(event: Event) {
  const target = event.target as HTMLInputElement
  musicStore.setVolume(parseFloat(target.value))
}

function setSleepTimer() {
  musicStore.setSleepTimer(sleepTimerMinutes.value)
  showSleepTimerMenu.value = false
}

function playFromHistory(music: any) {
  musicStore.playMusic(music)
  showHistoryMenu.value = false
}</script>

<template>
  <div 
    :class="[
      'border-t p-4 backdrop-blur-sm',
      themeStore.currentTheme === 'dark' 
        ? 'border-white/10 bg-black/30' 
        : 'border-gray-200 bg-white/50'
    ]"
  >
    <div v-if="musicStore.currentMusic" class="flex items-center gap-6">
      <div
        @click="emit('show-detail')"
        class="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 hover:scale-105 transition-transform cursor-pointer overflow-hidden"
        title="查看详情"
      >
        <img 
          v-if="musicStore.currentMusic?.coverBase64" 
          :src="musicStore.currentMusic.coverBase64" 
          :alt="musicStore.currentMusic.name"
          class="w-full h-full object-cover"
        />
        <img 
          v-else-if="musicStore.currentSongDetail?.coverUrl" 
          :src="musicStore.currentSongDetail.coverUrl" 
          :alt="musicStore.currentMusic.name"
          class="w-full h-full object-cover"
        />
        <div v-else class="w-full h-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center">
          <svg v-if="!musicStore.isPlaying" class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z"/>
          </svg>
          <svg v-else class="w-8 h-8 text-white animate-pulse" fill="currentColor" viewBox="0 0 24 24">
            <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 010 1.393z"/>
            <path d="M15.5 11a3.5 3.5 0 110 7 3.5 3.5 0 010-7zm0 5.5a2 2 0 100-4 2 2 0 000 4z"/>
            <path d="M19.42 6.57a1.5 1.5 0 100 2.12 1.5 1.5 0 000-2.12zM19.42 16.57a1.5 1.5 0 100 2.12 1.5 1.5 0 000-2.12z"/>
          </svg>
        </div>
      </div>

      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-4 mb-2">
          <h4 
            :class="[
              'font-medium truncate',
              themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
            ]"
          >{{ musicStore.currentMusic.name }}</h4>
          <button
            @click="musicStore.toggleFavorite(musicStore.currentMusic.id)"
            :class="[
              'w-8 h-8 rounded-lg flex items-center justify-center transition-all',
              themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-100'
            ]"
            :title="musicStore.isFavorite(musicStore.currentMusic.id) ? '取消收藏' : '收藏'"
          >
            <svg
              :class="[
                'w-5 h-5 transition-all',
                musicStore.isFavorite(musicStore.currentMusic.id) ? 'text-red-500 fill-red-500' : '',
                !musicStore.isFavorite(musicStore.currentMusic.id) && themeStore.currentTheme === 'dark' ? 'text-white/60' : '',
                !musicStore.isFavorite(musicStore.currentMusic.id) && themeStore.currentTheme === 'light' ? 'text-gray-500' : ''
              ]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
            </svg>
          </button>
        </div>
        <div class="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="100"
            :value="progress"
            @input="handleProgressChange"
            :class="[
              'player-progress flex-1 h-1 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <span 
            :class="[
              'text-sm w-24 text-right',
              themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-500'
            ]"
          >
            {{ formatDuration(musicStore.currentTime) }} / {{ formatDuration(musicStore.totalDuration) }}
          </span>
        </div>
      </div>

      <div class="flex items-center gap-4">
        <button
          @click="musicStore.prevMusic"
          :class="[
            'w-10 h-10 rounded-full flex items-center justify-center transition-all',
            themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
            themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
          ]"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.333 4z"/>
          </svg>
        </button>

        <button
          @click="musicStore.togglePlay"
          class="w-14 h-14 rounded-full bg-gradient-to-br from-green-400 to-blue-500 hover:from-green-500 hover:to-blue-600 flex items-center justify-center transition-all shadow-lg shadow-green-500/30"
        >
          <svg v-if="!musicStore.isPlaying" class="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z"/>
          </svg>
          <svg v-else class="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
          </svg>
        </button>

        <button
          @click="musicStore.nextMusic"
          :class="[
            'w-10 h-10 rounded-full flex items-center justify-center transition-all',
            themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
            themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
          ]"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z"/>
          </svg>
        </button>

        <button
          @click="emit('cycle-play-mode')"
          :class="[
            'w-10 h-10 rounded-full flex items-center justify-center transition-all',
            themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
            themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
          ]"
          :title="playModeTooltip"
        >
          <svg v-if="playMode === 'order'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
          </svg>
          <svg v-else-if="playMode === 'list-loop'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
          <svg v-else-if="playMode === 'single-loop'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
          <svg v-else-if="playMode === 'shuffle'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
          </svg>
          <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
          </svg>
        </button>

        <div class="flex items-center gap-2 ml-4">
          <svg 
            :class="[
              'w-5 h-5',
              themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-500'
            ]"
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/>
          </svg>
          <input
            type="range"
            min="0"
            max="100"
            :value="musicStore.volume"
            @input="handleVolumeChange"
            :title="`音量: ${musicStore.volume}`"
            :class="[
              'player-volume w-20 h-1 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
        </div>

        <div class="relative">
          <button
            @click="showHistoryMenu = !showHistoryMenu"
            :class="[
              'px-3 py-2 rounded-lg transition-all flex items-center gap-2',
              themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
              themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
            ]"
            title="播放历史"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </button>
          <div 
            v-if="showHistoryMenu"
            :class="[
              'absolute bottom-full right-0 mb-2 w-64 border rounded-xl shadow-xl overflow-hidden z-50',
              themeStore.currentTheme === 'dark' ? 'bg-slate-800 border-white/10' : 'bg-white border-gray-200'
            ]"
          >
            <div 
              :class="[
                'p-3 border-b flex items-center justify-between',
                themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
              ]"
            >
              <span 
                :class="[
                  'font-semibold',
                  themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
                ]"
              >播放历史</span>
              <button
                @click="musicStore.clearHistory()"
                :class="[
                  'text-xs px-2 py-1 rounded',
                  themeStore.currentTheme === 'dark' ? 'text-white/60 hover:text-white hover:bg-white/10' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                ]"
              >清空</button>
            </div>
            <div class="max-h-48 overflow-y-auto">
              <div v-if="musicStore.playHistory.length === 0" :class="[
                'p-4 text-center',
                themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
              ]">
                暂无播放记录
              </div>
              <div
                v-for="(music, index) in musicStore.playHistory"
                :key="music.id + '-' + index"
                :class="[
                  'p-3 cursor-pointer transition-all',
                  themeStore.currentTheme === 'dark' ? 'hover:bg-white/10' : 'hover:bg-gray-50'
                ]"
                @click="playFromHistory(music)"
              >
                <span 
                  :class="[
                    'text-sm truncate block',
                    themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
                  ]"
                >{{ music.name }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="relative">
          <button
            @click="showSleepTimerMenu = !showSleepTimerMenu"
            :class="[
              'px-3 py-2 rounded-lg transition-all flex items-center gap-2',
              musicStore.isSleepTimerActive ? 'bg-orange-500/30' : '',
              themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
              themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
            ]"
            :title="musicStore.isSleepTimerActive ? `睡眠定时器: ${sleepTimerDisplay}` : '睡眠定时器'"
          >
            <svg v-if="!musicStore.isSleepTimerActive" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <svg v-else class="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span v-if="musicStore.isSleepTimerActive" class="text-sm">{{ sleepTimerDisplay }}</span>
          </button>
          <div 
            v-if="showSleepTimerMenu"
            :class="[
              'absolute bottom-full right-0 mb-2 w-56 border rounded-xl shadow-xl overflow-hidden z-50',
              themeStore.currentTheme === 'dark' ? 'bg-slate-800 border-white/10' : 'bg-white border-gray-200'
            ]"
          >
            <div 
              :class="[
                'p-3 border-b',
                themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
              ]"
            >
              <span 
                :class="[
                  'font-semibold',
                  themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
                ]"
              >睡眠定时器</span>
            </div>
            <div class="p-4 space-y-4">
              <div>
                <label 
                  :class="[
                    'text-xs mb-2 block',
                    themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-500'
                  ]"
                >设置时间（分钟）</label>
                <input
                  type="range"
                  min="5"
                  max="120"
                  step="5"
                  v-model="sleepTimerMinutes"
                  :class="[
                    'w-full h-2 rounded-full appearance-none cursor-pointer',
                    themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
                  ]"
                />
                <span 
                  :class="[
                    'text-sm block text-center mt-2',
                    themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
                  ]"
                >{{ sleepTimerMinutes }} 分钟</span>
              </div>
              <div class="flex gap-2">
                <button
                  @click="setSleepTimer"
                  :class="[
                    'flex-1 py-2 rounded-lg font-medium transition-all',
                    themeStore.currentTheme === 'dark' ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400' : 'bg-blue-100 hover:bg-blue-200 text-blue-600'
                  ]"
                >设置</button>
                <button
                  v-if="musicStore.isSleepTimerActive"
                  @click="musicStore.stopSleepTimer(); showSleepTimerMenu = false"
                  :class="[
                    'flex-1 py-2 rounded-lg font-medium transition-all',
                    themeStore.currentTheme === 'dark' ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400' : 'bg-red-100 hover:bg-red-200 text-red-600'
                  ]"
                >取消</button>
              </div>
            </div>
          </div>
        </div>

        <button
          @click="emit('toggle-playlist')"
          :class="[
            'ml-2 px-4 py-2 rounded-lg transition-all flex items-center gap-2',
            themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-100 hover:bg-gray-200',
            themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-700'
          ]"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
          </svg>
          <span class="text-sm">播放列表</span>
        </button>
      </div>
    </div>

    <div 
      v-else 
      :class="[
        'flex items-center justify-center h-20',
        themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400'
      ]"
    >
      <svg class="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/>
      </svg>
      <span>选择一首音乐开始播放</span>
    </div>

    <div 
      v-if="showSleepTimerMenu || showHistoryMenu"
      class="fixed inset-0 z-40"
      @click="showSleepTimerMenu = false; showHistoryMenu = false"
    ></div>
  </div>
</template>
