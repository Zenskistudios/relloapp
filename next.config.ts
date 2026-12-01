import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The whole site is built into plain files, which any web host can serve for
  // free. Response headers are therefore set in public/_headers.
  output: 'export',
  distDir: 'dist',
}

export default nextConfig
