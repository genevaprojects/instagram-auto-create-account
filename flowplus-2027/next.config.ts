import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: import.meta.dirname,
  outputFileTracingIncludes: { '/api/og': ['./src/assets/fonts/*'], '/api/card': ['./src/assets/fonts/*'] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // A reading link is private. Never send it to another site.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      { source: '/reading/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
}
export default config
