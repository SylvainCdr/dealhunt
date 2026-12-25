/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites(){return [{source:"/sitemap.xml",destination:"/api/sitemap"}]},
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.aliexpress-media.com" },
      { protocol: "https", hostname: "**.alicdn.com" },
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "i.ebayimg.com" },
    ],
  },
};

export default nextConfig;
