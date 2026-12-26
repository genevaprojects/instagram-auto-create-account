import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Flow+ 2027 Year Ahead', short_name: 'Flow+ 2027', id: '/', start_url: '/', scope: '/', display: 'standalone',
    description: 'When to push, when to pause, and where your momentum moves in 2027.',
    background_color: '#FAF8F4', theme_color: '#FAF8F4', orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
