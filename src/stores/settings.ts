import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface Site {
  id: string
  name: string
  url: string
}

export const useSettingsStore = defineStore('settings', () => {
  const sites = ref<Site[]>([])
  const activeSiteId = ref<string | null>(null)

  const activeSite = computed(() => {
    return sites.value.find(s => s.id === activeSiteId.value) || null
  })

  function addSite(url: string, name: string = 'WordPress Site') {
    const id = crypto.randomUUID()
    // Ensure URL has protocol
    let cleanUrl = url.trim()
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = 'https://' + cleanUrl
    }
    // Remove trailing slash
    cleanUrl = cleanUrl.replace(/\/$/, '')

    const newSite: Site = { id, name, url: cleanUrl }
    sites.value.push(newSite)
    
    if (!activeSiteId.value) {
      activeSiteId.value = id
    }
    
    return newSite
  }

  function removeSite(id: string) {
    sites.value = sites.value.filter(s => s.id !== id)
    if (activeSiteId.value === id) {
      activeSiteId.value = sites.value[0]?.id || null
    }
  }

  function setActiveSite(id: string) {
    activeSiteId.value = id
  }

  return {
    sites,
    activeSiteId,
    activeSite,
    addSite,
    removeSite,
    setActiveSite
  }
}, {
  persist: true
})
