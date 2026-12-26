import Deal from "../../../models/Deal.js";
import { connectDB } from "../../../utils/database.js";
import { searchEbayProducts } from "../../../utils/ebay.js";
import { productionGaps } from "../../../utils/epn.js";

export const config = { maxDuration: 60 };

const queries = [
  ["Pokemon Elite Trainer Box", "toys"],
  ["One Piece TCG booster box", "toys"],
  ["LEGO Star Wars building set", "toys"],
  ["anime collectible figure", "toys"],
  ["PC gaming mouse keyboard", "gaming"],
];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const cron = process.env.CRON_SECRET?.trim();
  const admin = process.env.ADMIN_SECRET?.trim();
  const authorized = (req.method === "GET" && cron && req.headers.authorization === "Bearer " + cron) ||
    (req.method === "POST" && admin && req.headers["x-admin-secret"] === admin);
  if (!authorized) return res.status(401).end();
  if (productionGaps().length) return res.status(503).json({ error: "eBay production is unavailable" });

  try {
    const batches = await Promise.allSettled(queries.map(([keywords, category]) =>
      searchEbayProducts({ keywords, category, limit: 25 })));
    const campaign = process.env.EBAY_CAMPAIGN_ID.trim();
    const listings = new Map();
    const searches = batches.map((batch, index) => {
      const offers = batch.status === "fulfilled" ? batch.value.filter(offer =>
        new URL(offer.affiliateUrl).searchParams.get("campid") === campaign) : [];
      for (const offer of offers) {
        if (!listings.has(offer.sourceId)) listings.set(offer.sourceId, offer);
      }
      return { query: queries[index][0], count: offers.length };
    });
    if (!listings.size) return res.status(503).json({ error: "No confirmed EPN links", searches });

    await connectDB();
    const now = new Date();
    const wasExpiredBySync = { $eq: ["$expiredBySync", true] };
    const result = await Deal.bulkWrite([...listings.values()].map(offer => ({
      updateOne: {
        filter: { source: "ebay", sourceId: offer.sourceId },
        update: [{ $set: {
          ...Object.fromEntries(Object.entries(offer).map(([field, value]) => [field, { $literal: value }])),
          updatedAt: now,
          createdAt: { $ifNull: ["$createdAt", now] },
          active: { $cond: [wasExpiredBySync, true, { $ifNull: ["$active", true] }] },
          expiredBySync: false,
          clicks: { $ifNull: ["$clicks", 0] },
          featured: { $ifNull: ["$featured", false] },
        } }],
        upsert: true,
      },
    })), { ordered: false });

    const stale = searches.every(search => search.count > 0) ? await Deal.updateMany({
      source: "ebay", active: true, featured: false,
      updatedAt: { $lt: new Date(now.getTime() - 3 * 86400000) },
    }, { $set: { active: false, expiredBySync: true } }) : null;

    return res.json({
      searched: searches, imported: listings.size, inserted: result.upsertedCount,
      refreshed: result.modifiedCount, expired: stale?.modifiedCount ?? 0,
    });
  } catch (error) {
    console.error("eBay sync failed", error.code ?? error.name);
    return res.status(503).json({ error: "eBay sync failed" });
  }
}
