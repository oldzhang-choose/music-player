import { defineStore } from 'pinia'
import { ref, onMounted } from 'vue'

export type Theme = 'dark' | 'light'

export const useThemeStore = defineStore('theme', () => {
  const currentTheme = ref<Theme>('light')

  function toggleTheme() {
    currentTheme.value = currentTheme.value === 'dark' ? 'light' : 'dark'
    applyTheme()
    saveThemeToFile()
  }

  function setTheme(theme: Theme) {
    currentTheme.value = theme
    applyTheme()
    saveThemeToFile()
  }

  function applyTheme() {
    const root = document.documentElement
    if (currentTheme.value === 'dark') {
      root.classList.remove('theme-light')
      root.classList.add('theme-dark')
    } else {
      root.classList.remove('theme-dark')
      root.classList.add('theme-light')
    }
  }

  async function saveThemeToFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      await ipcRenderer.invoke('save-theme', currentTheme.value)
    } catch (error) {
      console.error('Failed to save theme:', error)
    }
  }

  async function loadThemeFromFile() {
    try {
      const electron = (window as any).require('electron')
      const { ipcRenderer } = electron
      const theme = await ipcRenderer.invoke('get-theme')
      if (theme) {
        currentTheme.value = theme
        applyTheme()
      }
    } catch (error) {
      console.error('Failed to load theme:', error)
    }
  }

  onMounted(() => {
    loadThemeFromFile()
  })

  return {
    currentTheme,
    toggleTheme,
    setTheme
  }
})
