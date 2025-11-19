<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { wpService, type Post } from '@/services/wordpress'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PostCard from '@/components/PostCard.vue'
import { ArrowLeft, ChevronLeft, ChevronRight, ArrowUp } from 'lucide-vue-next'
import { useScroll } from '@vueuse/core'
import DOMPurify from 'dompurify'

const route = useRoute()
const router = useRouter()
const { y } = useScroll(window)

const post = ref<Post | null>(null)
const relatedPosts = ref<Post[]>([])
const prevPost = ref<Post | null>(null)
const nextPost = ref<Post | null>(null)
const isLoading = ref(true)
const isLoadingRelated = ref(true)

const sanitizedContent = computed(() => {
  if (!post.value) return ''
  return DOMPurify.sanitize(post.value.content.rendered)
})

const featuredImage = computed(() => {
  return post.value?._embedded?.['wp:featuredmedia']?.[0]?.source_url || ''
})

const author = computed(() => {
  return post.value?._embedded?.author?.[0]?.name || 'Unknown'
})

const formattedDate = computed(() => {
  if (!post.value) return ''
  return new Date(post.value.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
})

const loadPost = async () => {
  isLoading.value = true
  try {
    const slug = route.params.slug as string
    post.value = await wpService.getPostBySlug(slug)
  } catch (e) {
    console.error(e)
  } finally {
    isLoading.value = false
  }
}

const loadAdjacentPosts = async () => {
  if (!post.value) return
  
  try {
    const adjacent = await wpService.getAdjacentPosts(post.value)
    prevPost.value = adjacent.prev
    nextPost.value = adjacent.next
  } catch (e) {
    console.error('Error loading adjacent posts:', e)
  }
}

const loadRelatedPosts = async () => {
  if (!post.value) return
  
  isLoadingRelated.value = true
  try {
    const posts = await wpService.getRecentPosts({
      per_page: 6,
      exclude: post.value.id
    })
    relatedPosts.value = posts
  } catch (e) {
    console.error(e)
  } finally {
    isLoadingRelated.value = false
  }
}

const navigateToPost = (slug: string) => {
  router.push(`/post/${slug}`)
  // Reload post data when navigating
  setTimeout(async () => {
    await loadPost()
    if (post.value) {
      // Load these in parallel in the background
      Promise.all([
        loadAdjacentPosts(),
        loadRelatedPosts()
      ])
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, 100)
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(async () => {
  // Load main content first
  await loadPost()
  
  // Then load adjacent and related posts in the background (non-blocking)
  if (post.value) {
    // Load these in parallel without awaiting
    Promise.all([
      loadAdjacentPosts(),
      loadRelatedPosts()
    ])
  }
})
</script>

<template>
  <div class="min-h-screen pb-20">
    <!-- Header -->
    <header class="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div class="container flex h-16 items-center">
        <Button variant="ghost" size="icon" @click="router.push('/')">
          <ArrowLeft class="h-5 w-5" />
        </Button>
      </div>
    </header>

    <!-- Loading State -->
    <div v-if="isLoading" class="container max-w-4xl py-8 space-y-6">
      <Skeleton class="h-8 w-3/4" />
      <Skeleton class="h-4 w-1/4" />
      <Skeleton class="h-96 w-full" />
      <Skeleton class="h-4 w-full" />
      <Skeleton class="h-4 w-full" />
      <Skeleton class="h-4 w-3/4" />
    </div>

    <!-- Post Content -->
    <article v-else-if="post" class="container max-w-4xl py-8">
      <!-- Title -->
      <h1 class="text-4xl md:text-5xl font-bold mb-4" v-html="post.title.rendered"></h1>

      <!-- Meta -->
      <div class="flex items-center gap-4 text-sm text-muted-foreground mb-8">
        <span>{{ author }}</span>
        <span>•</span>
        <time>{{ formattedDate }}</time>
      </div>

      <!-- Featured Image -->
      <img 
        v-if="featuredImage" 
        :src="featuredImage" 
        :alt="post.title.rendered"
        class="w-full h-auto rounded-lg mb-8 shadow-lg"
      />

      <!-- Content -->
      <div class="prose prose-zinc dark:prose-invert max-w-none post-content" v-html="sanitizedContent"></div>

      <!-- Navigation (Previous/Next) -->
      <nav class="flex items-center justify-between gap-4 mt-12 pt-8 border-t">
        <Button
          v-if="prevPost"
          variant="outline"
          class="flex-1 justify-start px-4 py-2 mr-2"
          @click="navigateToPost(prevPost.slug)"
        >
          <ChevronLeft class="h-4 w-4 mr-2" />
          <div class="text-left overflow-hidden">
            <p class="text-xs text-muted-foreground">Previous</p>
            <p class="font-medium truncate" v-html="prevPost.title.rendered"></p>
          </div>
        </Button>
        <div v-else class="flex-1"></div>

        <Button
          v-if="nextPost"
          variant="outline"
          class="flex-1 justify-end px-4 py-2 ml-2"
          @click="navigateToPost(nextPost.slug)"
        >
          <div class="text-right overflow-hidden">
            <p class="text-xs text-muted-foreground">Next</p>
            <p class="font-medium truncate" v-html="nextPost.title.rendered"></p>
          </div>
          <ChevronRight class="h-4 w-4 ml-2" />
        </Button>
        <div v-else class="flex-1"></div>
      </nav>

      <!-- Related Posts -->
      <section v-if="relatedPosts.length > 0" class="mt-12 pt-8 border-t">
        <h2 class="text-2xl font-bold mb-6">More from this site</h2>
        <div v-if="isLoadingRelated" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton class="h-64" v-for="i in 4" :key="i" />
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <PostCard
            v-for="relatedPost in relatedPosts.slice(0, 6)"
            :key="relatedPost.id"
            :post="relatedPost"
          />
        </div>
      </section>
    </article>

    <!-- Error State -->
    <div v-else class="container max-w-4xl py-8">
      <p class="text-center text-muted-foreground">Post not found</p>
    </div>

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

<style>
/* Custom Typography Styles for Content */
.content-wrapper {
  font-family: var(--font-secondary, sans-serif);
  font-size: 1.125rem;
  line-height: 1.8;
}

.content-wrapper h1,
.content-wrapper h2,
.content-wrapper h3,
.content-wrapper h4,
.content-wrapper h5,
.content-wrapper h6 {
  font-family: var(--font-primary, sans-serif);
  font-weight: 700;
  margin-top: 2em;
  margin-bottom: 1em;
  line-height: 1.3;
}

.content-wrapper p {
  margin-bottom: 1.5em;
}

.content-wrapper a {
  color: hsl(var(--primary));
  text-decoration: underline;
  text-underline-offset: 4px;
}

.content-wrapper img {
  border-radius: var(--radius);
  max-width: 100%;
  height: auto;
  margin: 2em 0;
}

.content-wrapper blockquote {
  border-left: 4px solid hsl(var(--primary));
  padding-left: 1em;
  font-style: italic;
  margin: 2em 0;
  color: hsl(var(--muted-foreground));
}

.content-wrapper ul,
.content-wrapper ol {
  margin: 1.5em 0;
  padding-left: 1.5em;
  list-style-position: outside;
}

.content-wrapper ul {
  list-style-type: disc;
}

.content-wrapper ol {
  list-style-type: decimal;
}

.content-wrapper li {
  margin-bottom: 0.5em;
}

.content-wrapper pre {
  background-color: hsl(var(--muted));
  padding: 1em;
  border-radius: var(--radius);
  overflow-x: auto;
  margin: 2em 0;
}

.content-wrapper code {
  background-color: hsl(var(--muted));
  padding: 0.2em 0.4em;
  border-radius: 0.25rem;
  font-size: 0.875em;
  font-family: monospace;
}

.content-wrapper pre code {
  background-color: transparent;
  padding: 0;
}
</style>
