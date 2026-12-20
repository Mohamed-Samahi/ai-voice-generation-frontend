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