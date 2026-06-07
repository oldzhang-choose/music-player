<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMusicStore } from '../stores/music'
import { useThemeStore } from '../stores/theme'

const musicStore = useMusicStore()
const themeStore = useThemeStore()
const minSize = ref(musicStore.minSize)
const maxSize = ref(musicStore.maxSize)
const minDuration = ref(musicStore.minDuration)
const maxDuration = ref(musicStore.maxDuration)

watch([minSize, maxSize], () => {
  musicStore.setFilterRange(minSize.value, maxSize.value)
})

watch([minDuration, maxDuration], () => {
  musicStore.setDurationFilter(minDuration.value, maxDuration.value)
})

function resetFilter() {
  minSize.value = 0
  maxSize.value = 100
  minDuration.value = 0
  maxDuration.value = 600
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
</script>

<template>
  <div 
    :class="[
      'p-4 border-b',
      themeStore.currentTheme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'
    ]"
  >
    <div class="flex items-center justify-between mb-4">
      <h3 
        :class="[
          'font-medium flex items-center gap-2',
          themeStore.currentTheme === 'dark' ? 'text-white' : 'text-gray-800'
        ]"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM13 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1h-6a1 1 0 01-1-1v-6z"/>
        </svg>
        筛选过滤
      </h3>
      <button
        @click="resetFilter"
        :class="[
          'text-sm transition-colors',
          themeStore.currentTheme === 'dark' ? 'text-white/50 hover:text-white' : 'text-gray-500 hover:text-gray-700'
        ]"
      >
        重置
      </button>
    </div>

    <!-- 文件大小过滤 -->
    <div class="mb-6">
      <div 
        :class="[
          'text-sm mb-3 font-medium',
          themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-600'
        ]"
      >
        文件大小
      </div>
      <div class="flex items-center gap-6">
        <div class="flex-1">
          <label 
            :class="[
              'text-xs mb-2 block',
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            最小 (MB)
          </label>
          <input
            type="range"
            min="0"
            max="50"
            v-model="minSize"
            :class="[
              'w-full h-2 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <div class="text-right text-sm text-green-500 mt-1">{{ minSize }} MB</div>
        </div>
        <div 
          :class="[
            'text-2xl',
            themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400'
          ]"
        >-</div>
        <div class="flex-1">
          <label 
            :class="[
              'text-xs mb-2 block',
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            最大 (MB)
          </label>
          <input
            type="range"
            min="1"
            max="100"
            v-model="maxSize"
            :class="[
              'w-full h-2 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <div class="text-right text-sm text-blue-500 mt-1">{{ maxSize }} MB</div>
        </div>
      </div>
    </div>

    <!-- 时长过滤 -->
    <div>
      <div 
        :class="[
          'text-sm mb-3 font-medium',
          themeStore.currentTheme === 'dark' ? 'text-white/60' : 'text-gray-600'
        ]"
      >
        音乐时长
      </div>
      <div class="flex items-center gap-6">
        <div class="flex-1">
          <label 
            :class="[
              'text-xs mb-2 block',
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            最短
          </label>
          <input
            type="range"
            min="0"
            max="600"
            step="30"
            v-model="minDuration"
            :class="[
              'w-full h-2 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <div class="text-right text-sm text-green-500 mt-1">{{ formatDuration(minDuration) }}</div>
        </div>
        <div 
          :class="[
            'text-2xl',
            themeStore.currentTheme === 'dark' ? 'text-white/40' : 'text-gray-400'
          ]"
        >-</div>
        <div class="flex-1">
          <label 
            :class="[
              'text-xs mb-2 block',
              themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
            ]"
          >
            最长
          </label>
          <input
            type="range"
            min="30"
            max="600"
            step="30"
            v-model="maxDuration"
            :class="[
              'w-full h-2 rounded-full appearance-none cursor-pointer',
              themeStore.currentTheme === 'dark' ? 'bg-white/20' : 'bg-gray-200'
            ]"
          />
          <div class="text-right text-sm text-blue-500 mt-1">{{ formatDuration(maxDuration) }}</div>
        </div>
      </div>
    </div>

    <div 
      :class="[
        'mt-4 text-sm',
        themeStore.currentTheme === 'dark' ? 'text-white/50' : 'text-gray-500'
      ]"
    >
      当前显示 {{ musicStore.filteredList.length }} / {{ musicStore.musicList.length }} 首音乐
    </div>
  </div>
</template>
