interface CacheEntry<T> {
  data: T
  timestamp: number
  expiresAt: number
}

const CACHE_PREFIX = 'papyrus_cache_'
const CACHE_VALIDITY_MS = 6 * 60 * 60 * 1000 // 6 hours

export const cacheService = {
  /**
   * Get data from cache if valid
   */
  get<T>(key: string): T | null {
    try {
      const cacheKey = CACHE_PREFIX + key
      const cached = localStorage.getItem(cacheKey)
      
      if (!cached) return null
      
      const entry: CacheEntry<T> = JSON.parse(cached)
      const now = Date.now()
      
      // Check if cache is still valid
      if (now < entry.expiresAt) {
        return entry.data
      }
      
      // Cache expired, remove it
      localStorage.removeItem(cacheKey)
      return null
    } catch (e) {
      console.error('Cache get error:', e)
      return null
    }
  },

  /**
   * Set data in cache with 6-hour validity
   */
  set<T>(key: string, data: T): void {
    try {
      const cacheKey = CACHE_PREFIX + key
      const now = Date.now()
      const entry: CacheEntry<T> = {
        data,
        timestamp: now,
        expiresAt: now + CACHE_VALIDITY_MS
      }
      
      localStorage.setItem(cacheKey, JSON.stringify(entry))
    } catch (e) {
      console.error('Cache set error:', e)
      // If localStorage is full, try to clear old cache entries
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        this.clearExpired()
        // Try again
        try {
          const cacheKey = CACHE_PREFIX + key
          const now = Date.now()
          const entry: CacheEntry<T> = {
            data,
            timestamp: now,
            expiresAt: now + CACHE_VALIDITY_MS
          }
          localStorage.setItem(cacheKey, JSON.stringify(entry))
        } catch (retryError) {
          console.error('Cache set retry error:', retryError)
        }
      }
    }
  },

  /**
   * Remove a specific cache entry
   */
  remove(key: string): void {
    try {
      const cacheKey = CACHE_PREFIX + key
      localStorage.removeItem(cacheKey)
    } catch (e) {
      console.error('Cache remove error:', e)
    }
  },

  /**
   * Clear all cache entries
   */
  clearAll(): void {
    try {
      const keys = Object.keys(localStorage)
      keys.forEach(key => {
        if (key.startsWith(CACHE_PREFIX)) {
          localStorage.removeItem(key)
        }
      })
    } catch (e) {
      console.error('Cache clear error:', e)
    }
  },

  /**
   * Clear only expired cache entries
   */
  clearExpired(): void {
    try {
      const now = Date.now()
      const keys = Object.keys(localStorage)
      
      keys.forEach(key => {
        if (key.startsWith(CACHE_PREFIX)) {
          try {
            const cached = localStorage.getItem(key)
            if (cached) {
              const entry: CacheEntry<unknown> = JSON.parse(cached)
              if (now >= entry.expiresAt) {
                localStorage.removeItem(key)
              }
            }
          } catch (e) {
            // If we can't parse it, remove it
            localStorage.removeItem(key)
          }
        }
      })
    } catch (e) {
      console.error('Cache clear expired error:', e)
    }
  },

  /**
   * Get cache statistics
   */
  getStats(): { count: number; size: number } {
    try {
      const keys = Object.keys(localStorage)
      const cacheKeys = keys.filter(k => k.startsWith(CACHE_PREFIX))
      
      let totalSize = 0
      cacheKeys.forEach(key => {
        const item = localStorage.getItem(key)
        if (item) {
          totalSize += item.length
        }
      })
      
      return {
        count: cacheKeys.length,
        size: totalSize
      }
    } catch (e) {
      console.error('Cache stats error:', e)
      return { count: 0, size: 0 }
    }
  }
}
