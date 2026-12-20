/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects(){
    return [
     {source:"/:path*",has:[{type:"host",value:"firmadeal[.]de"}],destination:"https://www.firmadeal.de/:path*",permanent:true},
     ...Object.entries({"/bewertung":"/unternehmenswert","/start":"/sell","/nachfolger-finden":"/kaufgesuche","/preise":"/pricing"}).map(([source,destination])=>({source,destination,permanent:true}))
    ]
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
