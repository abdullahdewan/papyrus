import { useSettingsStore } from '@/stores/settings'
import { cacheService } from './cache'

export interface Post {
  id: number
  date: string
  slug: string
  title: { rendered: string }
  content: { rendered: string }
  excerpt: { rendered: string }
  _embedded?: {
    'wp:featuredmedia'?: Array<{
      source_url: string
      alt_text: string
    }>
    author?: Array<{
      name: string
      avatar_urls: Record<string, string>
    }>
  }
}

export interface FetchPostsOptions {
  page?: number
  per_page?: number
  search?: string
}

export const wpService = {
  async validateUrl(url: string): Promise<boolean> {
    try {
      const response = await fetch(`${url}/wp-json/`)
      if (!response.ok) return false
      const data = await response.json()
      return !!data.name
    } catch (e) {
      return false
    }
  },

  async getPosts(options: FetchPostsOptions = {}): Promise<{ posts: Post[], total: number, totalPages: number }> {
    const settings = useSettingsStore()
    const baseUrl = settings.activeSite?.url
    
    if (!baseUrl) {
      throw new Error('No active site selected')
    }

    // Generate cache key based on request parameters
    const cacheKey = `posts_${baseUrl}_page${options.page || 1}_pp${options.per_page || 10}_search${options.search || 'none'}`
    
    // Try to get from cache first
    const cached = cacheService.get<{ posts: Post[], total: number, totalPages: number }>(cacheKey)
    if (cached) {
      console.log('📦 Returning cached posts for:', cacheKey)
      return cached
    }

    const params = new URLSearchParams({
      _embed: 'true',
      page: (options.page || 1).toString(),
      per_page: (options.per_page || 10).toString(),
    })

    if (options.search) {
      params.append('search', options.search)
    }

    console.log('🌐 Fetching posts from API:', cacheKey)
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/posts?${params.toString()}`)
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`)
    }

    const total = parseInt(response.headers.get('X-WP-Total') || '0')
    const totalPages = parseInt(response.headers.get('X-WP-TotalPages') || '0')
    const posts = await response.json()

    const result = { posts, total, totalPages }
    
    // Cache the result
    cacheService.set(cacheKey, result)

    return result
  },

  async getPostBySlug(slug: string): Promise<Post | null> {
    const settings = useSettingsStore()
    const baseUrl = settings.activeSite?.url
    
    if (!baseUrl) {
      throw new Error('No active site selected')
    }

    // Generate cache key
    const cacheKey = `post_${baseUrl}_${slug}`
    
    // Try to get from cache first
    const cached = cacheService.get<Post | null>(cacheKey)
    if (cached) {
      console.log('📦 Returning cached post for:', slug)
      return cached
    }

    const params = new URLSearchParams({
      _embed: 'true',
      slug: slug
    })

    console.log('🌐 Fetching post from API:', slug)
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/posts?${params.toString()}`)
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`)
    }

    const posts = await response.json()
    const post = posts[0] || null
    
    // Cache the result
    cacheService.set(cacheKey, post)
    
    return post
  },

  async getRecentPosts(options: { per_page?: number; exclude?: number } = {}): Promise<Post[]> {
    const settings = useSettingsStore()
    const baseUrl = settings.activeSite?.url
    
    if (!baseUrl) {
      throw new Error('No active site selected')
    }

    // Generate cache key
    const cacheKey = `recent_${baseUrl}_pp${options.per_page || 5}_exclude${options.exclude || 'none'}`
    
    // Try to get from cache first
    const cached = cacheService.get<Post[]>(cacheKey)
    if (cached) {
      console.log('📦 Returning cached recent posts')
      return cached
    }

    const params = new URLSearchParams({
      _embed: 'true',
      per_page: (options.per_page || 5).toString(),
      orderby: 'date',
      order: 'desc'
    })

    if (options.exclude) {
      params.append('exclude', options.exclude.toString())
    }

    console.log('🌐 Fetching recent posts from API')
    const response = await fetch(`${baseUrl}/wp-json/wp/v2/posts?${params.toString()}`)
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`)
    }

    const posts = await response.json()
    
    // Cache the result
    cacheService.set(cacheKey, posts)
    
    return posts
  },

  async getAdjacentPosts(currentPost: Post): Promise<{ prev: Post | null; next: Post | null }> {
    const settings = useSettingsStore()
    const baseUrl = settings.activeSite?.url
    
    if (!baseUrl || !currentPost) {
      return { prev: null, next: null }
    }

    try {
      // Get the post published before this one (older)
      const prevParams = new URLSearchParams({
        _embed: 'true',
        per_page: '1',
        before: currentPost.date,
        orderby: 'date',
        order: 'desc'
      })

      const prevResponse = await fetch(`${baseUrl}/wp-json/wp/v2/posts?${prevParams.toString()}`)
      const prevPosts = prevResponse.ok ? await prevResponse.json() : []
      const prev = prevPosts[0] || null

      // Get the post published after this one (newer)
      const nextParams = new URLSearchParams({
        _embed: 'true',
        per_page: '1',
        after: currentPost.date,
        orderby: 'date',
        order: 'asc'
      })

      const nextResponse = await fetch(`${baseUrl}/wp-json/wp/v2/posts?${nextParams.toString()}`)
      const nextPosts = nextResponse.ok ? await nextResponse.json() : []
      const next = nextPosts[0] || null

      return { prev, next }
    } catch (e) {
      console.error('Error fetching adjacent posts:', e)
      return { prev: null, next: null }
    }
  }
}
