import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useDark, useToggle } from '@vueuse/core'

export type ViewMode = 'grid' | 'list'

export const useThemeStore = defineStore('theme', () => {
  // Dark mode handling via VueUse
  const isDark = useDark()
  const toggleDark = useToggle(isDark)

  // Customization State
  const primaryColor = ref('zinc') // Default to zinc
  const radius = ref(0.5)
  const viewMode = ref<ViewMode>('grid')
  const fontPrimary = ref('Inter')
  const fontSecondary = ref('Inter')
  const baseFontSize = ref(16)

  // Google Fonts Loading
  function loadGoogleFont(fontName: string) {
    if (!fontName) return
    const linkId = `google-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`
    if (document.getElementById(linkId)) return

    const link = document.createElement('link')
    link.id = linkId
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, '+')}:wght@400;700&display=swap`
    document.head.appendChild(link)
  }

  // Apply CSS variables for customization
  function applyTheme() {
    const root = document.documentElement
    root.style.setProperty('--radius', `${radius.value}rem`)
    root.style.setProperty('--font-primary', fontPrimary.value ? `"${fontPrimary.value}", sans-serif` : 'sans-serif')
    root.style.setProperty('--font-secondary', fontSecondary.value ? `"${fontSecondary.value}", sans-serif` : 'sans-serif')
    root.style.setProperty('font-size', `${baseFontSize.value}px`)
    
    if (fontPrimary.value) loadGoogleFont(fontPrimary.value)
    if (fontSecondary.value) loadGoogleFont(fontSecondary.value)
  }

  // Apply theme immediately on initialization
  applyTheme()

  watch([radius, fontPrimary, fontSecondary, baseFontSize], () => {
    applyTheme()
  })
  
  // Ensure theme is applied on mount/change
  watch(isDark, () => {
    // useDark handles the class, but we might need to trigger other updates if needed
  })

  return {
    isDark,
    toggleDark,
    primaryColor,
    radius,
    viewMode,
    fontPrimary,
    fontSecondary,
    baseFontSize,
    applyTheme
  }
}, {
  persist: true
})
