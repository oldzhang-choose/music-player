import { defineStore } from 'pinia'
import { ref, computed, watch, onUnmounted, onMounted } from 'vue'
import type { LyricLine, SongDetail } from '../services/lyrics'
import { fetchLyricsWithCache, providers, getSongDetail } from '../services/lyrics'

export type PlayMode = 'order' | 'single-loop' | 'list-loop' | 'shuffle'

export const useMusicStore = defineStore('music', () => {
  const musicList = ref<any[]>([])
  const filteredList = ref<any[]>([])
  const currentMusic = ref<any | null>(null)
  const isPlaying = ref(false)
  const currentTime = ref(0)
  const volume = ref(80)
  const minSize = ref(0)
  const maxSize = ref(100)
  const minDuration = ref(0)
  const maxDuration = ref(600)
  const isScanning = ref(false)
  const folders = ref<string[]>([])
  const selectedFolder = ref<string | null>(null)
  const queue = ref<any[]>([])
  const lyrics = ref<LyricLine[]>([])
  const currentLyricIndex = ref(-1)
  const selectedProvider = ref<string>('')
  const isLoadingLyrics = ref(false)
  const isInitialized = ref(false)
  const currentSongDetail = ref<SongDetail | null>(null)
  const isLoadingCover = ref(false)
  
  // 播放历史记录
  const playHistory = ref<any[]>([])
  const maxHistoryLength = 50
  
  // 睡眠定时器
  const sleepTimer = ref<number | null>(null)
  const sleepTimerRemaining = ref<number>(0)
  const isSleepTimerActive = ref(false)
  
  // 新增功能状态
  const playMode = ref<PlayMode>('order')
  const searchQuery = ref('')
  const favorites = ref<Set<string>>(new Set())
  const sortBy = ref<'name' | 'duration' | 'size' | 'date'>('name')
  const sortOrder = ref<'asc' | 'desc'>('asc')
  const showFavoritesOnly = ref(false)

  let audioElement: HTMLAudioElement | null = null
  let savePlaybackTimer: NodeJS.Timeout | null = null

  const totalDuration = computed(() => {
    if (audioElement && !isNaN(audioElement.duration)) {
      return audioElement.duration
    }
    return currentMusic.value?.duration || 0
  })

  const folderList = computed(() => {
    const folderSet = new Set<string>()
    musicList.value.forEach(music => {
      folderSet.add(music.folder)
    })
    return Array.from(folderSet)
  })

  // 定期保存播放状态
  function startSavePlaybackTimer() {
    if (savePlaybackTimer) {
      clearInterval(savePlaybackTimer)
    }
    savePlaybackTimer = setInterval(() => {
      savePlaybackStateToFile()
    }, 3000) // 每3秒保存一次
  }

  function stopSavePlaybackTimer() {
    if (savePlaybackTimer) {
      clearInterval(savePlaybackTimer)
      savePlaybackTimer = null
    }
  }

  // 保存播放状态到文件
  async function savePlaybackStateToFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      await ipcRenderer.invoke('save-playback-state', {
        musicId: currentMusic.value?.id,
        currentTime: currentTime.value,
        volume: volume.value
      })
    } catch (error) {
      console.error('Failed to save playback state:', error)
    }
  }

  // 从文件加载播放状态
  async function loadPlaybackStateFromFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      const state = await ipcRenderer.invoke('get-playback-state')
      
      if (state) {
        volume.value = state.volume || 80
        
        // 尝试恢复上次播放的歌曲
        if (state.musicId && musicList.value.length > 0) {
          const music = musicList.value.find(m => m.id === state.musicId)
          if (music) {
            currentMusic.value = music
            if (audioElement) {
              audioElement.src = music.path
              audioElement.volume = volume.value / 100
              audioElement.currentTime = state.currentTime || 0
              currentTime.value = state.currentTime || 0
            }
            // 加载歌词
            loadLyrics(music.name)
          }
        }
      }
    } catch (error) {
      console.error('Failed to load playback state:', error)
    }
  }

  // 从文件加载应用状态（收藏等）
  async function loadAppStateFromFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      const state = await ipcRenderer.invoke('get-app-state')
      
      if (state) {
        favorites.value = new Set(state.favorites || [])
        if (state.playMode) {
          playMode.value = state.playMode as PlayMode
        }
      }
    } catch (error) {
      console.error('Failed to load app state:', error)
    }
  }

  // 保存应用状态到文件
  async function saveAppStateToFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      await ipcRenderer.invoke('save-app-state', {
        favorites: Array.from(favorites.value),
        playMode: playMode.value
      })
    } catch (error) {
      console.error('Failed to save app state:', error)
    }
  }

  // 初始化音频播放器
  function initAudio() {
    if (audioElement) return
    audioElement = new Audio()
    
    audioElement.addEventListener('timeupdate', () => {
      currentTime.value = audioElement?.currentTime || 0
      updateCurrentLyric()
    })

    audioElement.addEventListener('ended', () => {
      nextMusic()
    })

    audioElement.addEventListener('loadedmetadata', () => {
      // 音频加载完成后更新时长
    })

    // 设置初始音量
    audioElement.volume = volume.value / 100
  }

  function updateCurrentLyric() {
    if (lyrics.value.length === 0) {
      currentLyricIndex.value = -1
      return
    }
    const current = currentTime.value
    for (let i = lyrics.value.length - 1; i >= 0; i--) {
      if (lyrics.value[i].time <= current) {
        currentLyricIndex.value = i
        return
      }
    }
    currentLyricIndex.value = -1
  }

  // 从缓存获取歌词
  async function getLyricsFromDB(songName: string): Promise<LyricLine[] | null> {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      return await ipcRenderer.invoke('get-lyrics', songName)
    } catch {
      return null
    }
  }

  // 保存歌词到缓存
  async function saveLyricsToDB(songName: string, lyricsData: LyricLine[]) {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      await ipcRenderer.invoke('save-lyrics', songName, lyricsData)
    } catch {
      // 忽略错误
    }
  }

  async function loadLyrics(songName: string, providerName?: string) {
    isLoadingLyrics.value = true
    lyrics.value = []
    currentLyricIndex.value = -1
    
    try {
      const cachedLyrics = await getLyricsFromDB(songName)
      if (cachedLyrics && cachedLyrics.length > 0) {
        lyrics.value = cachedLyrics
        isLoadingLyrics.value = false
        return
      }
      
      const result = await fetchLyricsWithCache(songName, undefined, providerName || selectedProvider.value || undefined)
      if (result.lyrics) {
        lyrics.value = result.lyrics
        await saveLyricsToDB(songName, result.lyrics)
      }
    } catch {
      // 忽略错误
    } finally {
      isLoadingLyrics.value = false
    }
  }

  async function loadSongDetail(songName: string) {
    isLoadingCover.value = true
    currentSongDetail.value = null
    
    try {
      const detail = await getSongDetail(songName)
      if (detail) {
        currentSongDetail.value = detail
      }
    } catch {
      // 忽略错误
    } finally {
      isLoadingCover.value = false
    }
  }

  function setLyricsProvider(provider: string) {
    selectedProvider.value = provider
    if (currentMusic.value) {
      loadLyrics(currentMusic.value.name, provider)
    }
  }

  // 初始化时加载缓存
  onMounted(async () => {
    initAudio()
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      const cachedMusic = await ipcRenderer.invoke('get-cached-music')
      if (cachedMusic && cachedMusic.length > 0) {
        musicList.value = cachedMusic
        filterBySize()
      }
      
      // 加载应用状态（收藏、播放模式等）
      await loadAppStateFromFile()
      
      // 加载播放状态
      await loadPlaybackStateFromFile()
      isInitialized.value = true
      
      // 开始定期保存播放状态
      startSavePlaybackTimer()
    } catch (error) {
      console.error('Failed to initialize:', error)
    }
  })

  async function scanMusic() {
    initAudio()
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      
      // 先选择文件夹
      const result = await ipcRenderer.invoke('select-folders')
      
      if (!result.canceled && result.filePaths.length > 0) {
        // 选择完成后开始扫描，显示动画
        isScanning.value = true
        const musicListResult = await ipcRenderer.invoke('scan-music', result.filePaths)
        musicList.value = [...musicList.value, ...musicListResult]
        filterBySize()
      }
    } catch (error) {
      console.error('Failed to scan music:', error)
    } finally {
      isScanning.value = false
    }
  }

  function selectFolder(folder: string | null) {
    selectedFolder.value = folder
    filterBySize()
  }

  function removeMusic(music: any) {
    const index = musicList.value.findIndex(m => m.id === music.id)
    if (index > -1) {
      musicList.value.splice(index, 1)
    }
    filterBySize()
  }

  function addToNext(music: any) {
    if (!currentMusic.value) {
      playMusic(music)
    } else {
      const currentIndex = filteredList.value.findIndex(m => m.id === currentMusic.value?.id)
      if (currentIndex > -1) {
        const newList = [...filteredList.value]
        // 先移除如果已存在
        const existingIndex = newList.findIndex(m => m.id === music.id)
        if (existingIndex > -1) {
          newList.splice(existingIndex, 1)
        }
        newList.splice(currentIndex + 1, 0, music)
        filteredList.value = newList
      }
    }
  }

  function filterBySize() {
    let result = musicList.value.filter(item => {
      const sizeMB = item.size / (1024 * 1024)
      const sizeFilter = sizeMB >= minSize.value && sizeMB <= maxSize.value
      const durationFilter = item.duration >= minDuration.value && item.duration <= maxDuration.value
      const folderFilter = selectedFolder.value ? item.folder === selectedFolder.value : true
      
      // 搜索过滤 - 支持搜索文件名和路径
      let searchFilter = true
      if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase()
        searchFilter = item.name.toLowerCase().includes(query) || 
                       item.path.toLowerCase().includes(query)
      }
      
      // 收藏筛选
      const favoriteFilter = showFavoritesOnly.value ? favorites.value.has(item.id) : true
      
      return sizeFilter && folderFilter && durationFilter && searchFilter && favoriteFilter
    })
    
    // 排序
    result.sort((a, b) => {
      let comparison = 0
      switch (sortBy.value) {
        case 'name':
          comparison = a.name.localeCompare(b.name)
          break
        case 'duration':
          comparison = a.duration - b.duration
          break
        case 'size':
          comparison = a.size - b.size
          break
        case 'date':
          comparison = a.lastModified - b.lastModified
          break
      }
      return sortOrder.value === 'asc' ? comparison : -comparison
    })
    
    filteredList.value = result
  }

  function toggleShowFavoritesOnly() {
    showFavoritesOnly.value = !showFavoritesOnly.value
    filterBySize()
  }

  function setFilterRange(minSizeVal: number, maxSizeVal: number) {
    minSize.value = minSizeVal
    maxSize.value = maxSizeVal
    filterBySize()
  }

  function setDurationFilter(minDur: number, maxDur: number) {
    minDuration.value = minDur
    maxDuration.value = maxDur
    filterBySize()
  }

  function addToHistory(music: any) {
    const existingIndex = playHistory.value.findIndex(h => h.id === music.id)
    if (existingIndex > -1) {
      playHistory.value.splice(existingIndex, 1)
    }
    playHistory.value.unshift({ ...music, playedAt: Date.now() })
    if (playHistory.value.length > maxHistoryLength) {
      playHistory.value.pop()
    }
  }

  function clearHistory() {
    playHistory.value = []
  }

  function playMusic(music: any, startTime: number = 0) {
    initAudio()
    if (audioElement) {
      currentMusic.value = music
      audioElement.src = music.path
      if (startTime > 0) {
        audioElement.currentTime = startTime
        currentTime.value = startTime
      } else {
        currentTime.value = 0
      }
      audioElement.play()
      isPlaying.value = true
      loadLyrics(music.name)
      loadSongDetail(music.name)
      addToHistory(music)
    }
  }

  function setSleepTimer(minutes: number) {
    if (sleepTimer.value) {
      clearInterval(sleepTimer.value)
    }
    
    const totalSeconds = minutes * 60
    sleepTimerRemaining.value = totalSeconds
    isSleepTimerActive.value = true
    
    sleepTimer.value = window.setInterval(() => {
      sleepTimerRemaining.value -= 1
      
      if (sleepTimerRemaining.value <= 0) {
        stopSleepTimer()
        stopMusic()
      }
    }, 1000)
  }

  function stopSleepTimer() {
    if (sleepTimer.value) {
      clearInterval(sleepTimer.value)
      sleepTimer.value = null
    }
    sleepTimerRemaining.value = 0
    isSleepTimerActive.value = false
  }

  function togglePlay() {
    initAudio()
    if (!audioElement || !currentMusic.value) return

    if (isPlaying.value) {
      audioElement.pause()
      isPlaying.value = false
    } else {
      if (!audioElement.src) {
        audioElement.src = currentMusic.value.path
      }
      audioElement.play()
      isPlaying.value = true
    }
  }

  function stopMusic() {
    if (audioElement) {
      audioElement.pause()
      audioElement.currentTime = 0
    }
    isPlaying.value = false
    currentTime.value = 0
  }

  function seekTo(time: number) {
    initAudio()
    if (audioElement) {
      audioElement.currentTime = time
      currentTime.value = time
    }
  }

  function setVolume(vol: number) {
    volume.value = vol
    initAudio()
    if (audioElement) {
      audioElement.volume = vol / 100
    }
    // 保存音量状态
    savePlaybackStateToFile()
  }

  function nextMusic() {
    if (filteredList.value.length === 0) return
    
    const currentIndex = filteredList.value.findIndex(m => m.id === currentMusic.value?.id)
    
    let nextIndex = currentIndex
    switch (playMode.value) {
      case 'order':
        if (currentIndex < filteredList.value.length - 1) {
          nextIndex = currentIndex + 1
        } else {
          // 顺序播放到最后一首停止
          stopMusic()
          return
        }
        break
      case 'single-loop':
        // 单曲循环，保持当前歌曲
        nextIndex = currentIndex
        break
      case 'list-loop':
        nextIndex = (currentIndex + 1) % filteredList.value.length
        break
      case 'shuffle':
        // 随机播放
        nextIndex = Math.floor(Math.random() * filteredList.value.length)
        break
    }
    
    playMusic(filteredList.value[nextIndex])
  }

  function prevMusic() {
    if (filteredList.value.length === 0) return
    
    const currentIndex = filteredList.value.findIndex(m => m.id === currentMusic.value?.id)
    
    let prevIndex = currentIndex
    switch (playMode.value) {
      case 'order':
      case 'list-loop':
        prevIndex = (currentIndex - 1 + filteredList.value.length) % filteredList.value.length
        break
      case 'single-loop':
        // 单曲循环，保持当前歌曲
        prevIndex = currentIndex
        break
      case 'shuffle':
        // 随机播放
        prevIndex = Math.floor(Math.random() * filteredList.value.length)
        break
    }
    
    playMusic(filteredList.value[prevIndex])
  }

  function cyclePlayMode() {
    const modes: PlayMode[] = ['order', 'list-loop', 'single-loop', 'shuffle']
    const currentIndex = modes.indexOf(playMode.value)
    playMode.value = modes[(currentIndex + 1) % modes.length]
    saveAppStateToFile()
  }

  async function toggleFavorite(musicId: string) {
    const electron = (window as any).require('electron')
    const { ipcRenderer } = electron
    
    if (favorites.value.has(musicId)) {
      favorites.value.delete(musicId)
      await ipcRenderer.invoke('remove-from-favorites', musicId)
    } else {
      favorites.value.add(musicId)
      await ipcRenderer.invoke('add-to-favorites', musicId)
    }
  }

  function isFavorite(musicId: string): boolean {
    return favorites.value.has(musicId)
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
    filterBySize()
  }

  function setSortBy(field: 'name' | 'duration' | 'size' | 'date') {
    if (sortBy.value === field) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    } else {
      sortBy.value = field
      sortOrder.value = 'asc'
    }
    filterBySize()
  }

  // 清理音频播放器
  onUnmounted(() => {
    stopSavePlaybackTimer()
    if (audioElement) {
      audioElement.pause()
      audioElement = null
    }
  })

  return {
    musicList,
    filteredList,
    currentMusic,
    isPlaying,
    currentTime,
    volume,
    minSize,
    maxSize,
    minDuration,
    maxDuration,
    isScanning,
    folderList,
    selectedFolder,
    totalDuration,
    lyrics,
    currentLyricIndex,
    selectedProvider,
    isLoadingLyrics,
    isInitialized,
    currentSongDetail,
    isLoadingCover,
    playHistory,
    sleepTimerRemaining,
    isSleepTimerActive,
    playMode,
    searchQuery,
    favorites,
    sortBy,
    sortOrder,
    showFavoritesOnly,
    scanMusic,
    filterBySize,
    setFilterRange,
    setDurationFilter,
    playMusic,
    togglePlay,
    stopMusic,
    seekTo,
    setVolume,
    nextMusic,
    prevMusic,
    selectFolder,
    removeMusic,
    addToNext,
    loadLyrics,
    loadSongDetail,
    setLyricsProvider,
    cyclePlayMode,
    toggleFavorite,
    isFavorite,
    setSearchQuery,
    setSortBy,
    toggleShowFavoritesOnly,
    clearHistory,
    setSleepTimer,
    stopSleepTimer
  }
})
