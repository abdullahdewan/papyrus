<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useThemeStore } from '@/stores/theme'
import { useSettingsStore } from '@/stores/settings'
import { cacheService } from '@/services/cache'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Settings2, Moon, Sun, Trash2, Database } from 'lucide-vue-next'

const router = useRouter()
const themeStore = useThemeStore()
const settingsStore = useSettingsStore()

// Cache stats
const cacheStats = ref({ count: 0, size: 0 })

// WordPress site URL management
const newSiteUrl = ref('')
const isChangingSite = ref(false)
const isValidatingUrl = ref(false)

const cacheSize = computed(() => {
  const bytes = cacheStats.value.size
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
})

const updateCacheStats = () => {
  const stats = cacheService.getStats()
  cacheStats.value = stats
}

const clearCache = () => {
  cacheService.clearAll()
  updateCacheStats()
  toast.success('Cache cleared successfully')
}

const currentSiteUrl = computed(() => settingsStore.activeSite?.url || 'No site configured')

const changeSite = async () => {
  if (!newSiteUrl.value.trim()) {
    toast.error('Please enter a URL')
    return
  }

  isValidatingUrl.value = true
  try {
    // Validate URL format
    const url = new URL(newSiteUrl.value)
    const baseUrl = url.origin

    // Test the WordPress REST API
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/posts?per_page=1`)
    
    if (!response.ok) {
      toast.error('Not a valid WordPress site or REST API disabled')
      return
    }

    // Update or add the site
    const newSite = settingsStore.addSite(baseUrl, baseUrl)
    settingsStore.setActiveSite(newSite.id)

    // Clear cache since we're changing sites
    cacheService.clearAll()
    updateCacheStats()

    toast.success('WordPress site changed successfully')
    newSiteUrl.value = ''
    isChangingSite.value = false

    // Redirect to home to reload posts
    router.push('/')
  } catch (error) {
    toast.error('Invalid URL or unable to connect')
  } finally {
    isValidatingUrl.value = false
  }
}

onMounted(() => {
  updateCacheStats()
})
</script>

<template>
  <div class="fixed bottom-6 right-6 z-50">
    <Sheet>
      <SheetTrigger as-child>
        <Button size="icon" class="h-14 w-14 rounded-full shadow-2xl transition-transform hover:scale-105 bg-primary text-primary-foreground border-2 border-border">
          <Settings2 class="h-6 w-6" />
          <span class="sr-only">Customize Theme</span>
        </Button>
      </SheetTrigger>
      <SheetContent class="w-full sm:w-[540px] overflow-y-auto p-4 sm:p-6">
        <SheetHeader class="mb-4 sm:mb-6">
          <SheetTitle class="text-xl sm:text-2xl font-bold">Appearance</SheetTitle>
          <p class="text-xs sm:text-sm text-muted-foreground">Customize your reading experience.</p>
        </SheetHeader>
        
        <div class="space-y-6 sm:space-y-8">
          <!-- Theme Mode -->
          <section class="space-y-4">
            <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">Theme</h3>
            <div class="flex items-center justify-between bg-muted/50 p-4 rounded-lg border">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-background rounded-md shadow-sm">
                  <component :is="themeStore.isDark ? Moon : Sun" class="h-5 w-5" />
                </div>
                <div class="flex flex-col">
                  <span class="font-medium">Dark Mode</span>
                  <span class="text-xs text-muted-foreground">Switch between light and dark themes</span>
                </div>
              </div>
              <Switch :modelValue="themeStore.isDark" @update:modelValue="themeStore.toggleDark" />
            </div>
          </section>

          <!-- Typography -->
          <section class="space-y-4">
            <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">Typography</h3>
            
            <div class="grid gap-4">
              <div class="space-y-2">
                <Label>Headings Font</Label>
                <div class="relative">
                  <Input v-model="themeStore.fontPrimary" placeholder="e.g. Inter, Roboto, Playfair Display" />
                  <p class="text-xs text-muted-foreground mt-1">Enter any Google Font name</p>
                </div>
              </div>
              
              <div class="space-y-2">
                <Label>Body Font</Label>
                <div class="relative">
                  <Input v-model="themeStore.fontSecondary" placeholder="e.g. Merriweather, Open Sans" />
                  <p class="text-xs text-muted-foreground mt-1">Enter any Google Font name</p>
                </div>
              </div>

              <div class="space-y-4 pt-2">
                <div class="flex justify-between">
                  <Label>Base Size</Label>
                  <span class="text-xs text-muted-foreground">{{ themeStore.baseFontSize }}px</span>
                </div>
                <Slider
                  :model-value="[themeStore.baseFontSize]"
                  @update:model-value="(v) => { if (v?.[0] !== undefined) themeStore.baseFontSize = v[0] }"
                  :min="14"
                  :max="24"
                  :step="1"
                  class="py-2"
                />
              </div>
            </div>
          </section>

          <!-- Interface -->
          <section class="space-y-4">
            <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">Interface</h3>
            
            <div class="space-y-4">
              <div class="flex justify-between">
                <Label>Border Radius</Label>
                <span class="text-xs text-muted-foreground">{{ themeStore.radius }}rem</span>
              </div>
              <Slider
                :model-value="[themeStore.radius]"
                @update:model-value="(v) => { if (v?.[0] !== undefined) themeStore.radius = v[0] }"
                :min="0"
                :max="1.5"
                :step="0.1"
                class="py-2"
              />
            </div>
          </section>

          <!-- Cache Management -->
          <section class="space-y-4">
            <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">Cache</h3>
            
            <div class="space-y-4">
              <div class="bg-muted/50 p-4 rounded-lg border space-y-3">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <Database class="h-4 w-4 text-muted-foreground" />
                    <span class="text-sm font-medium">Cached Items</span>
                  </div>
                  <span class="text-sm text-muted-foreground">{{ cacheStats.count }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-sm font-medium">Cache Size</span>
                  <span class="text-sm text-muted-foreground">{{ cacheSize }}</span>
                </div>
              </div>

              <Button
                variant="destructive"
                class="w-full"
                @click="clearCache"
              >
                <Trash2 class="h-4 w-4 mr-2" />
                Clear Cache
              </Button>
              <p class="text-xs text-muted-foreground text-center">
                Cached data expires after 6 hours
              </p>
            </div>
          </section>

          <!-- WordPress Site -->
          <section class="space-y-4">
            <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">WordPress Site</h3>
            <div class="space-y-3">
              <div>
                <Label class="text-sm text-muted-foreground">Current Site</Label>
                <p class="text-sm font-medium truncate mt-1">{{ currentSiteUrl }}</p>
              </div>
              
              <div v-if="!isChangingSite">
                <Button 
                  variant="outline" 
                  class="w-full"
                  @click="isChangingSite = true"
                >
                  Change Site
                </Button>
              </div>

              <div v-else class="space-y-3">
                <div>
                  <Label>New WordPress URL</Label>
                  <Input
                    v-model="newSiteUrl"
                    type="url"
                    placeholder="https://example.com"
                    class="mt-1"
                    :disabled="isValidatingUrl"
                  />
                </div>
                <div class="flex gap-2">
                  <Button 
                    @click="changeSite"
                    :disabled="isValidatingUrl"
                    class="flex-1"
                  >
                    {{ isValidatingUrl ? 'Validating...' : 'Save' }}
                  </Button>
                  <Button 
                    variant="outline"
                    @click="isChangingSite = false; newSiteUrl = ''"
                    :disabled="isValidatingUrl"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  </div>
</template>
