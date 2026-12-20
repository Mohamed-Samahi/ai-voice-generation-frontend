import type { NextConfig } from 'next';

const apiOrigin = process.env.API_ORIGIN;

if (!apiOrigin) {
  throw new Error('API_ORIGIN is required.');
}

const nextConfig: NextConfig = {
  reactStrictMode: true,

  poweredByHeader: false,

  turbopack: {
    root: process.cwd(),

    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },

  async headers() {
    return [
      {
        source: '/:path*',

        headers: [
          {
            key: 'X-Content-Type-Options',

            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',

            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',

            value:
              process.env.NODE_ENV === 'development'
                ? 'no-referrer-when-downgrade'
                : 'strict-origin-when-cross-origin',
          },
          {
            key: 'Cross-Origin-Opener-Policy',

            value: 'same-origin-allow-popups',
          },
          {
            key: 'Permissions-Policy',

            value:
              'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;