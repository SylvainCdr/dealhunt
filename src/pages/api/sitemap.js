import { shopEntries, topicEntries } from "../../data/shop.js";
import { guideEntries } from "../../data/buyingGuides.js";
import { getAllSlugs } from "../../data/articles.js";
import {collections} from "../../data/collections.js";
// pages/api/sitemap.js — Dynamic XML sitemap for SEO

import { connectDB } from "../../utils/database.js";
import Deal from "../../models/Deal.js";

export default async function handler(req, res) {
  let categories = [];
  try {
    await connectDB();
    categories = await Deal.distinct("category", { active: true });
  } catch {
    console.warn("Serving sitemap without dynamic deal categories");
  }

  const baseUrl = "https://www.dealhuntify.com";


  // Static pages
  const staticPages = [
    ...[...shopEntries, ...topicEntries].map(([slug])=>({url:"/shop/"+slug,priority:"0.9",changefreq:"daily"})),
    ...Object.keys(collections).map(slug=>({url:"/collections/"+slug,priority:"0.8",changefreq:"daily"})),
    {url:"/catalog", priority:"0.95",changefreq:"daily"},
    { url: "/", priority: "1.0", changefreq: "daily" },
    { url: "/deals", priority: "0.9", changefreq: "hourly" },
    { url: "/blog", priority: "0.8", changefreq: "weekly" },
  ];

  // Category pages
  const categoryPages = categories.filter(cat => typeof cat === "string" && /^[a-z0-9-]+$/.test(cat)).map((cat) => ({
    url: `/deals/${cat}`,
    priority: "0.8",
    changefreq: "daily",
  }));

  // Blog articles
  const blogPages = getAllSlugs().map((slug) => ({
    url: `/blog/${slug}`,
    priority: "0.7",
    changefreq: "monthly",
  }));

  const allPages = [...staticPages, ...categoryPages, ...blogPages,
    ...guideEntries.map(([slug]) => ({url: "/guides/" + slug, priority: "0.8", changefreq: "daily"}))];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages
  .map(
    (p) => `  <url>
    <loc>${baseUrl}${p.url}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
  return res.status(200).send(sitemap);
}

function getBlogSlugs() {
  return [
    "best-tech-gadgets-under-10-dollars",
    "top-gaming-accessories-2026",
    "best-kitchen-gadgets-aliexpress",
    "phone-accessories-must-have",
    "home-organization-hacks-cheap",
  ];
}
