/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/api/buch": ["./src/lib/de48.bin", "./src/lib/us48.bin"],
    "/api/guide-test": ["./src/lib/de48.bin", "./src/lib/us48.bin"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "dgfradkmlelexoaayqfg.supabase.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60,
    deviceSizes: [375, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
};

export default nextConfig;
