<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { WifiOff } from 'lucide-vue-next'

const router = useRouter()

onMounted(async () => {
  // In a real implementation, we would query the Cache Storage API
  // to find cached API responses for posts.
  // For this MVP, we'll rely on the service worker's automatic caching
  // and just show a message or try to fetch what's available.
  
  if ('caches' in window) {
    // This is a simplified way to check. 
    // Real offline mode often requires a dedicated IndexedDB for metadata.
  }
})
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center p-4 text-center">
    <div class="bg-muted rounded-full p-6 mb-6">
      <WifiOff class="h-12 w-12 text-muted-foreground" />
    </div>
    <h1 class="text-2xl font-bold mb-2">You are offline</h1>
    <p class="text-muted-foreground mb-8 max-w-md">
      It seems you don't have an internet connection. 
      You can still read articles you've previously visited.
    </p>
    <Button @click="router.push('/')">Go to Feed</Button>
  </div>
</template>
