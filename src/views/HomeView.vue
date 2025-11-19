<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { wpService, type Post } from '@/services/wordpress'
import { useRouter } from 'vue-router'
import { useInfiniteScroll, useScroll, useDebounceFn } from '@vueuse/core'
import PostCard from '@/components/PostCard.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LayoutGrid, List, Search, Loader2, ArrowUp } from 'lucide-vue-next'

const router = useRouter()
const settingsStore = useSettingsStore()
const themeStore = useThemeStore()

const posts = ref<Post[]>([])
const page = ref(1)
const isLoading = ref(false)
const hasMore = ref(true)
const searchQuery = ref('')
const { y } = useScroll(window)

// Check for active site
onMounted(() => {
  if (!settingsStore.activeSite) {
    router.push('/onboarding')
    return
  }
  loadPosts(true)
})

const loadPosts = async (reset = false) => {
  if (isLoading.value || (!hasMore.value && !reset)) return
  
  isLoading.value = true
  if (reset) {
    page.value = 1
    posts.value = []
    hasMore.value = true
  }

  try {
    const { posts: newPosts, totalPages } = await wpService.getPosts({
      page: page.value,
      search: searchQuery.value
    })

    if (newPosts.length === 0 || page.value >= totalPages) {
      hasMore.value = false
    }

    posts.value.push(...newPosts)
    page.value++

    // Prefetch next page in the background if there are more pages
    if (page.value <= totalPages) {
      // Use setTimeout to avoid blocking the UI
      setTimeout(() => {
        wpService.getPosts({
          page: page.value,
          search: searchQuery.value
        }).catch(() => {
          // Silently fail - it's just a prefetch
        })
      }, 100)
    }
  } catch (e) {
    console.error(e)
    hasMore.value = false
  } finally {
    isLoading.value = false
  }
}

// Debounced search handler
const debouncedLoadPosts = useDebounceFn(() => {
  loadPosts(true)
}, 500)

// Watch search query with debounced handler
watch(searchQuery, () => {
  debouncedLoadPosts()
})

// Infinite Scroll - use window instead of element ref
useInfiniteScroll(
  window,
  () => {
    if (!isLoading.value && hasMore.value) {
      loadPosts()
    }
  },
  { distance: 100 }
)

// Scroll to Top
const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="min-h-screen pb-20">
    <!-- Header -->
    <header class="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div class="container flex h-16 items-center gap-4">
        <h1 class="hidden md:block text-lg font-bold truncate max-w-[200px]">
          {{ settingsStore.activeSite?.name }}
        </h1>
        
        <!-- Search -->
        <div class="flex flex-1 items-center gap-2">
          <div class="relative flex-1 max-w-md">
            <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              v-model="searchQuery"
              type="search"
              placeholder="Search posts..."
              class="pl-9 w-full bg-muted/50"
            />
          </div>
        </div>

        <!-- View Toggle -->
        <div class="flex items-center border rounded-md">
          <Button
            variant="ghost"
            size="icon"
            :class="{ 'bg-muted': themeStore.viewMode === 'grid' }"
            @click="themeStore.viewMode = 'grid'"
          >
            <LayoutGrid class="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            :class="{ 'bg-muted': themeStore.viewMode === 'list' }"
            @click="themeStore.viewMode = 'list'"
          >
            <List class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>

    <!-- Feed -->
    <main class="container py-6">
      <div 
        class="grid gap-6"
        :class="themeStore.viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 max-w-3xl mx-auto'"
      >
        <PostCard 
          v-for="post in posts" 
          :key="post.id" 
          :post="post" 
        />
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="flex justify-center py-8">
        <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
      </div>

      <!-- End of Content -->
      <div v-if="!hasMore && posts.length > 0" class="text-center py-8 text-muted-foreground">
        You've reached the end.
      </div>
      
      <!-- No Results -->
      <div v-if="!isLoading && posts.length === 0" class="text-center py-12">
        <p class="text-lg text-muted-foreground">No posts found.</p>
      </div>
    </main>

    <!-- Scroll to Top -->
    <transition name="fade">
      <Button
        v-if="y > 400"
        size="icon"
        class="fixed bottom-24 right-6 z-40 rounded-full shadow-lg"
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
