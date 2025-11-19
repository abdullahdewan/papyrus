<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { wpService } from '@/services/wordpress'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { toast } from 'vue-sonner'
import { Loader2, ArrowUp } from 'lucide-vue-next'
import { useScroll } from '@vueuse/core'

const router = useRouter()
const settingsStore = useSettingsStore()
const { y } = useScroll(window)

const url = ref('')
const isLoading = ref(false)
const error = ref('')

async function handleSubmit() {
  if (!url.value) return

  isLoading.value = true
  error.value = ''

  try {
    let cleanUrl = url.value.trim()
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = 'https://' + cleanUrl
    }

    const isValid = await wpService.validateUrl(cleanUrl)

    if (isValid) {
      settingsStore.addSite(cleanUrl)
      toast.success('Site connected successfully!')
      router.push('/')
    } else {
      error.value = 'Could not connect to the API. Please provide a valid API URL.'
      toast.error(error.value)
    }
  } catch (e) {
    error.value = 'An unexpected error occurred.'
    toast.error(error.value) // Changed from errorMessage to error.value to maintain correctness
  }
  isLoading.value = false
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-muted/20">
    <Card class="w-full max-w-lg shadow-2xl">
      <CardHeader class="text-center space-y-2">
        <div class="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mb-4 shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-8 h-8 text-primary-foreground">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
          </svg>
        </div>
        <h1 class="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
          Papyrus
        </h1>
        <p class="text-muted-foreground text-lg">
          Your WordPress content, beautifully reimagined
        </p>
      </CardHeader>
      <CardContent class="space-y-6">
        <div class="space-y-2">
          <p class="text-center text-sm text-muted-foreground">
            Enter your WordPress site URL to get started
          </p>
          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div class="space-y-2">
              <Input
                v-model="url"
                type="url"
                placeholder="https://example.com"
                required
                class="text-center text-lg"
                :disabled="isLoading"
              />
              <p v-if="error" class="text-sm text-destructive text-center">
                {{ error }}
              </p>
            </div>
            <Button 
              type="submit" 
              class="w-full"
              :disabled="isLoading"
            >
              <Loader2 v-if="isLoading" class="mr-2 h-4 w-4 animate-spin" />
              {{ isLoading ? 'Connecting...' : 'Connect Site' }}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>

    <!-- Scroll to Top -->
    <transition name="fade">
      <Button
        v-if="y > 400"
        size="icon"
        class="fixed bottom-6 right-6 z-40 rounded-full shadow-lg"
        @click="scrollToTop"
      >
        <ArrowUp class="h-5 w-5" />
      </Button>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
