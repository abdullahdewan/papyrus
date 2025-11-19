<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { type Post } from '@/services/wordpress'
import { useThemeStore } from '@/stores/theme'
import { Card, CardFooter, CardHeader } from '@/components/ui/card'
import { Calendar, User } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps<{
  post: Post
}>()

const router = useRouter()
const themeStore = useThemeStore()

const featuredImage = computed(() => {
  return props.post._embedded?.['wp:featuredmedia']?.[0]?.source_url
})

const authorName = computed(() => {
  return props.post._embedded?.author?.[0]?.name || 'Unknown'
})

const formattedDate = computed(() => {
  return new Date(props.post.date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
})

function navigateToPost() {
  router.push({ name: 'post', params: { slug: props.post.slug } })
}
</script>

<template>
  <Card 
    class="group cursor-pointer overflow-hidden transition-all hover:shadow-lg"
    :class="cn(
      themeStore.viewMode === 'list' ? 'flex flex-row h-48' : 'flex flex-col h-full',
      'border-border/50 bg-card'
    )"
    @click="navigateToPost"
  >
    <!-- Image -->
    <div 
      v-if="featuredImage" 
      class="relative overflow-hidden bg-muted"
      :class="themeStore.viewMode === 'list' ? 'w-1/3 shrink-0' : 'aspect-video w-full'"
    >
      <img 
        :src="featuredImage" 
        :alt="post.title.rendered"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>

    <div class="flex flex-1 flex-col justify-between p-4">
      <CardHeader class="p-0 space-y-2">
        <h2 
          class="font-bold leading-tight group-hover:text-primary transition-colors"
          :class="themeStore.viewMode === 'list' ? 'text-lg line-clamp-2' : 'text-xl line-clamp-2'"
          v-html="post.title.rendered"
        ></h2>
        
        <div 
          v-if="themeStore.viewMode !== 'list'"
          class="text-muted-foreground text-sm line-clamp-3"
          v-html="post.excerpt.rendered"
        ></div>
      </CardHeader>

      <CardFooter class="p-0 mt-4 flex items-center justify-between text-xs text-muted-foreground">
        <div class="flex items-center gap-2">
          <User class="h-3 w-3" />
          <span>{{ authorName }}</span>
        </div>
        <div class="flex items-center gap-2">
          <Calendar class="h-3 w-3" />
          <span>{{ formattedDate }}</span>
        </div>
      </CardFooter>
    </div>
  </Card>
</template>
