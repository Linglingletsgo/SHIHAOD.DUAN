import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: let the dev server serve client JS / HMR when opened by IP (loopback or LAN preview).
  allowedDevOrigins: ['127.0.0.1', '192.168.1.17'],
  // 首页作品大图用 90，模糊背景用 50，其余默认 75
  images: {
    qualities: [50, 75, 90],
    // 优先给支持的浏览器 AVIF（比 WebP 再小 20–30%），其余用 WebP
    formats: ['image/avif', 'image/webp'],
    // 封面地址带 ?v=修改时间：替换同名文件后地址会变，图片压缩缓存不会再给旧图
    localPatterns: [{ pathname: '/**' }],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
        ],
      },
      {
        source: '/pdfs/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/pdfs/undergraduate-thesis-embodied-carbon.pdf',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, noarchive',
          },
        ],
      },
      {
        source: '/pdfs/undergraduate-thesis-embodied-carbon-en.pdf',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, noarchive',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
