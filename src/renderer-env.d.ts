/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface MusicItem {
  id: string
  name: string
  path: string
  size: number
  duration: number
  artist: string
  album: string
}
