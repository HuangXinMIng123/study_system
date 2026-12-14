/**
 * @file public/sw.js
 * @description Service Worker for offline caching and background sync
 * @lastModified 2026-04-04
 * @author Kiro AI
 *
 * Features:
 * - Cache-first strategy for static assets
 * - Network-first strategy for API calls with fallback
 * - Stale-while-revalidate for dynamic content
 * - Background sync for failed requests
 * - Offline page fallback
 */

const CACHE_NAME = 'teacher-app-v1';
const STATIC_CACHE = 'teacher-app-static-v1';
const API_CACHE = 'teacher-app-api-v1';
const OFFLINE_PAGE = '/offline.html';

// Static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json',
  // Add other critical static assets
];

// API endpoints that should be cached
const API_PATTERNS = [
  /^\/api\/courses/,
  /^\/api\/students/,
  /^\/api\/assignments/,
  /^\/api\/analytics/,
];

// Cache strategies configuration
const CACHE_STRATEGIES = {
  static: {
    cacheName: STATIC_CACHE,
    strategy: 'cache-first',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    maxEntries: 100,
  },
  api: {
    cacheName: API_CACHE,
    strategy: 'network-first',
    maxAge: 5 * 60 * 1000, // 5 minutes
    maxEntries: 50,
  },
  dynamic: {
    cacheName: CACHE_NAME,
    strategy: 'stale-while-revalidate',
    maxAge: 60 * 60 * 1000, // 1 hour
    maxEntries: 200,
  },
};

// ============================================================================
// Service Worker Event Handlers
// ============================================================================

/**
 * Install event - cache static assets
 */
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Static assets cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Failed to cache static assets:', error);
      })
  );
});

/**
 * Activate event - cleanup old caches
 */
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // Delete old caches
            if (cacheName !== CACHE_NAME && 
                cacheName !== STATIC_CACHE && 
                cacheName !== API_CACHE) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker activated');
        return self.clients.claim();
      })
  );
});

/**
 * Fetch event - handle network requests with caching strategies
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests for caching
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Determine cache strategy based on request
  if (isStaticAsset(request)) {
    event.respondWith(handleStaticAsset(request));
  } else if (isApiRequest(request)) {
    event.respondWith(handleApiRequest(request));
  } else {
    event.respondWith(handleDynamicRequest(request));
  }
});

/**
 * Background sync event - retry failed requests
 */
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

/**
 * Message event - handle messages from main thread
 */
self.addEventListener('message', (event) => {
  const { type, data } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
    case 'CACHE_URLS':
      event.waitUntil(cacheUrls(data.urls));
      break;
    case 'CLEAR_CACHE':
      event.waitUntil(clearCache(data.cacheName));
      break;
    case 'GET_CACHE_STATS':
      event.waitUntil(getCacheStats().then(stats => {
        event.ports[0].postMessage(stats);
      }));
      break;
  }
});

// ============================================================================
// Cache Strategy Handlers
// ============================================================================

/**
 * Handle static assets with cache-first strategy
 */
async function handleStaticAsset(request) {
  try {
    const cache = await caches.open(STATIC_CACHE);
    const cachedResponse = await cache.match(request);

    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.error('Static asset fetch failed:', error);
    
    // Return offline page for navigation requests
    if (request.mode === 'navigate') {
      const cache = await caches.open(STATIC_CACHE);
      return cache.match(OFFLINE_PAGE);
    }
    
    throw error;
  }
}

/**
 * Handle API requests with network-first strategy
 */
async function handleApiRequest(request) {
  try {
    // Try network first
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(API_CACHE);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    
    throw new Error(`Network response not ok: ${networkResponse.status}`);
  } catch (error) {
    console.log('Network failed, trying cache for API request:', request.url);
    
    // Fallback to cache
    const cache = await caches.open(API_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // Add header to indicate this is cached data
      const response = cachedResponse.clone();
      response.headers.set('X-Served-From', 'cache');
      return response;
    }
    
    throw error;
  }
}

/**
 * Handle dynamic requests with stale-while-revalidate strategy
 */
async function handleDynamicRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  // Start network request in background
  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch((error) => {
      console.log('Network request failed:', error);
      return null;
    });

  // Return cached response immediately if available
  if (cachedResponse) {
    // Don't await the network promise, let it update cache in background
    networkPromise.catch(() => {}); // Prevent unhandled rejection
    return cachedResponse;
  }

  // No cached response, wait for network
  try {
    const networkResponse = await networkPromise;
    if (networkResponse) {
      return networkResponse;
    }
  } catch (error) {
    console.error('Dynamic request failed:', error);
  }

  // Return offline page for navigation requests
  if (request.mode === 'navigate') {
    const staticCache = await caches.open(STATIC_CACHE);
    return staticCache.match(OFFLINE_PAGE);
  }

  throw new Error('No cached response available');
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if request is for a static asset
 */
function isStaticAsset(request) {
  const url = new URL(request.url);
  
  // Static file extensions
  const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2'];
  
  return staticExtensions.some(ext => url.pathname.endsWith(ext)) ||
         url.pathname === '/' ||
         url.pathname === '/manifest.json' ||
         url.pathname === '/offline.html';
}

/**
 * Check if request is for an API endpoint
 */
function isApiRequest(request) {
  const url = new URL(request.url);
  return API_PATTERNS.some(pattern => pattern.test(url.pathname));
}

/**
 * Background sync handler
 */
async function doBackgroundSync() {
  console.log('Performing background sync...');
  
  try {
    // Get failed requests from IndexedDB or other storage
    const failedRequests = await getFailedRequests();
    
    for (const requestData of failedRequests) {
      try {
        const response = await fetch(requestData.url, {
          method: requestData.method,
          headers: requestData.headers,
          body: requestData.body,
        });
        
        if (response.ok) {
          // Request succeeded, remove from failed requests
          await removeFailedRequest(requestData.id);
          console.log('Background sync successful for:', requestData.url);
        }
      } catch (error) {
        console.log('Background sync failed for:', requestData.url, error);
      }
    }
  } catch (error) {
    console.error('Background sync error:', error);
  }
}

/**
 * Cache multiple URLs
 */
async function cacheUrls(urls) {
  const cache = await caches.open(CACHE_NAME);
  
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        await cache.put(url, response);
      }
    } catch (error) {
      console.error('Failed to cache URL:', url, error);
    }
  }
}

/**
 * Clear specific cache
 */
async function clearCache(cacheName) {
  if (cacheName) {
    await caches.delete(cacheName);
  } else {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
  }
}

/**
 * Get cache statistics
 */
async function getCacheStats() {
  const cacheNames = await caches.keys();
  const stats = {};

  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    stats[cacheName] = {
      entryCount: keys.length,
      urls: keys.map(request => request.url),
    };
  }

  return stats;
}

/**
 * Get failed requests from storage (placeholder implementation)
 */
async function getFailedRequests() {
  // This would typically read from IndexedDB
  // For now, return empty array
  return [];
}

/**
 * Remove failed request from storage (placeholder implementation)
 */
async function removeFailedRequest(id) {
  // This would typically remove from IndexedDB
  console.log('Removing failed request:', id);
}

// ============================================================================
// Cache Management
// ============================================================================

/**
 * Clean up old cache entries
 */
async function cleanupCaches() {
  const cacheNames = await caches.keys();
  
  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const requests = await cache.keys();
    
    // Get cache strategy for this cache
    let strategy = CACHE_STRATEGIES.dynamic;
    if (cacheName === STATIC_CACHE) {
      strategy = CACHE_STRATEGIES.static;
    } else if (cacheName === API_CACHE) {
      strategy = CACHE_STRATEGIES.api;
    }
    
    // Remove expired entries
    for (const request of requests) {
      const response = await cache.match(request);
      if (response) {
        const dateHeader = response.headers.get('date');
        if (dateHeader) {
          const age = Date.now() - new Date(dateHeader).getTime();
          if (age > strategy.maxAge) {
            await cache.delete(request);
          }
        }
      }
    }
    
    // Limit cache size
    const remainingRequests = await cache.keys();
    if (remainingRequests.length > strategy.maxEntries) {
      const excessRequests = remainingRequests.slice(strategy.maxEntries);
      for (const request of excessRequests) {
        await cache.delete(request);
      }
    }
  }
}

// Run cache cleanup periodically
setInterval(cleanupCaches, 60 * 60 * 1000); // Every hour