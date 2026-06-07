<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useMusicStore } from '../stores/music'
import { useThemeStore } from '../stores/theme'

const musicStore = useMusicStore()
const themeStore = useThemeStore()
const emit = defineEmits<{
  (e: 'close'): void
}>()

const showDetail = ref(false)
const lyricContainer = ref<HTMLElement | null>(null)

const progress = computed(() => {
  if (!musicStore.currentMusic || musicStore.totalDuration === 0)
    return 0
  return (musicStore.currentTime / musicStore.totalDuration) * 100
})

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function scrollToCurrentLyric() {
  if (!lyricContainer.value || musicStore.currentLyricIndex < 0) return
  
  const lyricElements = lyricContainer.value.querySelectorAll('.lyric-line')
  if (!lyricElements || lyricElements.length === 0) return
  
  const currentLyricElement = lyricElements[musicStore.currentLyricIndex] as HTMLElement
  if (!currentLyricElement) return
  
  const container = lyricContainer.value
  const containerHeight = container.clientHeight
  const elementTop = currentLyricElement.offsetTop
  const elementHeight = currentLyricElement.offsetHeight
  
  // 计算目标位置，使当前歌词显示在窗口最下面再往上一点
  const targetScrollTop = elementTop - containerHeight + elementHeight * 2
  
  // 使用平滑滚动
  container.scrollTo({
    top: Math.max(0, targetScrollTop),
    behavior: 'smooth'
  })
}

// 监听播放时间变化
watch(() => musicStore.currentTime, async () => {
  await nextTick()
  scrollToCurrentLyric()
})

// 监听当前歌词索引变化
watch(() => musicStore.currentLyricIndex, async () => {
  await nextTick()
  scrollToCurrentLyric()
})

// 监听歌词加载
watch(() => musicStore.lyrics, async () => {
  await nextTick()
  // 歌词加载后延迟一小段时间再滚动，确保DOM已经渲染
  setTimeout(() => {
    scrollToCurrentLyric()
  }, 100)
})

onMounted(() => {
  setTimeout(() => {
    showDetail.value = true
  }, 50)
  
  nextTick(() => {
    scrollToCurrentLyric()
  })
})

onUnmounted(() => {
  showDetail.value = false
})

function handleClose() {
  showDetail.value = false
  setTimeout(() => {
    emit('close')
  }, 300)
}

function handleProgressChange(event: Event) {
  const target = event.target as HTMLInputElement
  musicStore.seekTo((parseFloat(target.value) / 100) * musicStore.totalDuration)
}

function handleVolumeChange(event: Event) {
  const target = event.target as HTMLInputElement
  musicStore.setVolume(parseFloat(target.value))
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center"
    :class="{ 'pointer-events-none': !showDetail }"
  >
    <!-- 背景遮罩 -->
    <div
      :class="[
        'absolute inset-0 backdrop-blur-sm transition-opacity duration-300',
        themeStore.currentTheme === 'dark' ? 'bg-black/80' : 'bg-black/50',
        showDetail ? 'opacity-100' : 'opacity-0'
      ]"
      @click="handleClose"
    ></div>

    <!-- 详情面板 -->
    <div
      :class="[
        'relative w-[95%] max-w-6xl h-[90vh] border shadow-2xl overflow-hidden flex flex-col',
        themeStore.currentTheme === 'dark' 
          ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-white/10' 
          : 'bg-white border-gray-200',
        showDetail ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
      ]"
      style="transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)"
    >
      <!-- 头部 -->
      <div 
        :class="[
          'p-4 border-b flex items-center justify-between flex-shrink-0',
          themeStore.currentTheme === 'dark' ? 'border-white/10' : 'border-gray-200'
        ]"
      >
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-xl overflow-hidden shadow-lg">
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
            <div v-else class="w-full h-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center">
              <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"></path>
              </svg>
            </div>
          </div>
          <div>
            <h2 
              :class="[
                'text-lg font-bold',
                themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
              ]"
            >
              {{ musicStore.currentMusic?.name }}
            </h2>
            <p 
              :class="[
                'text-xs mt-0.5',
                themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
              ]"
            >
              {{ musicStore.currentMusic?.artist || 'Unknown Artist' }} - {{ musicStore.currentMusic?.album || 'Unknown Album' }}
            </p>
          </div>
        </div>
        <button
          @click="handleClose"
          :class="[
            'w-10 h-10 rounded-lg flex items-center justify-center transition-all',
            themeStore.currentTheme === 'dark' ? 'hover:bg-white/10 text-white' : 'hover:bg-gray-100 text-gray-700'
          ]"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      <!-- 歌词显示区 -->
      <div
        ref="lyricContainer"
        class="flex-1 overflow-y-auto px-16 py-20 text-center scroll-smooth"
      >
        <div v-if="musicStore.isLoadingLyrics" class="flex flex-col items-center justify-center h-full">
          <svg class="w-10 h-10 text-blue-500 animate-spin mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          <p 
            :class="[
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            正在加载歌词...
          </p>
        </div>

        <div v-else-if="musicStore.lyrics.length === 0" class="flex flex-col items-center justify-center h-full">
          <svg 
            :class="[
              'w-20 h-20 mb-4',
              themeStore.currentTheme === 'dark' ? 'text-white/30' : 'text-gray-300'
            ]"
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <p 
            :class="[
              'text-lg',
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            暂无歌词
          </p>
        </div>

        <div v-else class="space-y-8 py-32">
          <div
            v-for="(lyric, index) in musicStore.lyrics"
            :key="index"
            class="lyric-line py-4 px-6 rounded-xl transition-all duration-300"
            :class="[
              index === musicStore.currentLyricIndex 
                ? 'bg-gradient-to-r from-blue-500/25 to-purple-500/25 scale-105 shadow-lg'
                : ''
            ]"
          >
            <div
              :class="[
                'text-xl transition-all',
                index === musicStore.currentLyricIndex 
                  ? 'text-2xl font-semibold ' + (themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800')
                  : themeStore.currentTheme === 'dark' ? 'text-white/45 hover:text-white/70' : 'text-gray-500 hover:text-gray-700'
              ]"
            >
              {{ lyric.text }}
            </div>
            <div
              v-if="lyric.translation"
              :class="[
                'text-sm mt-2 transition-all',
                index === musicStore.currentLyricIndex 
                  ? themeStore.currentTheme === 'dark' ? 'text-white/70' : 'text-gray-600'
                  : themeStore.currentTheme === 'dark' ? 'text-white/30' : 'text-gray-400'
              ]"
            >
              {{ lyric.translation }}
            </div>
          </div>
        </div>
      </div>

      <!-- 播放控制栏 -->
      <div 
        :class="[
          'p-8 border-t flex-shrink-0',
          themeStore.currentTheme === 'dark' ? 'border-white/10 bg-black/30' : 'border-gray-200 bg-gray-50'
        ]"
      >
        <!-- 进度条 -->
        <div class="flex items-center gap-6 mb-6">
          <span 
            :class="[
              'text-base w-20',
              themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-600'
            ]"
          >
            {{ formatDuration(musicStore.currentTime) }}
          </span>
          <input
            type="range"
            min="0"
            max="100"
            :value="progress"
            @input="handleProgressChange"
            :class="[
              'flex-1 h-2.5 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <span 
            :class="[
              'text-base w-20 text-right',
              themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-600'
            ]"
          >
            {{ formatDuration(musicStore.totalDuration) }}
          </span>
        </div>

        <!-- 播放控制按钮 -->
        <div class="flex items-center justify-center gap-8">
          <!-- 上一曲 -->
          <button
            @click="musicStore.prevMusic"
            :class="[
              'w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110',
              themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            ]"
            title="上一曲"
          >
            <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.333 4z"></path>
            </svg>
          </button>

          <!-- 播放/暂停 -->
          <button
            @click="musicStore.togglePlay"
            class="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 flex items-center justify-center transition-all shadow-xl shadow-blue-500/40 text-white hover:scale-105"
          >
            <svg v-if="!musicStore.isPlaying" class="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"></path>
            </svg>
            <svg v-else class="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"></path>
            </svg>
          </button>

          <!-- 下一曲 -->
          <button
            @click="musicStore.nextMusic"
            :class="[
              'w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110',
              themeStore.currentTheme === 'dark' ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            ]"
            title="下一曲"
          >
            <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z"></path>
            </svg>
          </button>

          <!-- 音量控制 -->
          <div class="flex items-center gap-4 ml-12">
            <svg 
              :class="[
                'w-6 h-6',
                themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-600'
              ]"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"></path>
            </svg>
            <input
              type="range"
              min="0"
              max="100"
              :value="musicStore.volume"
              @input="handleVolumeChange"
              :title="`音量: ${musicStore.volume}`"
              :class="[
                'w-32 h-2 rounded-full appearance-none cursor-pointer',
                themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
              ]"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(to right, #3b82f6, #8b5cf6);
  cursor: pointer;
}

input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(to right, #3b82f6, #8b5cf6);
  cursor: pointer;
  border: none;
}

.scroll-smooth {
  scroll-behavior: smooth;
}
</style>
