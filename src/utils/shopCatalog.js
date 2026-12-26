import Deal from "../models/Deal.js";
import { inventory } from "./inventory.js";
import { connectDB } from "./database.js";
import { excludedListing } from "../data/shop.js";

const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
let ebayCache;

async function ebayProducts() {
  const campaign = process.env.EBAY_CAMPAIGN_ID?.trim();
  if (!campaign || !process.env.MONGODB_URI) return [];
  if (ebayCache?.until > Date.now()) return ebayCache.rows;
  try {
    await connectDB();
    const rows = await Deal.find({
      source: "ebay", active: true, currency: "USD",
      updatedAt: { $gte: new Date(Date.now() - 3 * 86400000) },
    }).select("sourceId title image price discount originalPrice affiliateUrl universe franchises category")
      .sort({ updatedAt: -1, _id: -1 }).lean();
    const products = rows.filter(row => row.price > 0 && !excludedListing.test(row.title) &&
      /^https:\/\/www\.ebay\.com\//.test(row.affiliateUrl) &&
      new URL(row.affiliateUrl).searchParams.get("campid") === campaign).map(row => ({
      sourceId: row.sourceId, title: row.title, image: row.image || null, price: row.price,
      universe: row.universe || (row.category === "gaming" ? "gaming-pc" : "toys-collectibles"),
      franchises: row.franchises || [], merchant: "ebay", currency: "USD", availability: "in_stock",
      shop: "/api/go/" + row._id,
    }));
    ebayCache = { rows: products, until: Date.now() + 60000 };
    return products;
  } catch {
    console.warn("eBay catalog unavailable");
    return ebayCache?.rows ?? [];
  }
}

export async function shopInventory() {
  const [awin, ebay] = await Promise.all([inventory(), ebayProducts()]);
  const merchants = { ...awin.merchants, ...(ebay.length ? { ebay: "eBay" } : {}) };
  const rows = [];
  const mixedCount = Math.min(ebay.length, Math.ceil(awin.products.length / 2));
  for (let i = 0; i < mixedCount; i++) {
    rows.push(...awin.products.slice(i * 2, i * 2 + 2), ebay[i]);
  }
  return { products: rows.concat(awin.products.slice(mixedCount * 2), ebay.slice(mixedCount)),
    merchants, fetchedAt: awin.fetchedAt ?? null };
}

function matchesSearch(product, tokens) {
  const text = fold([product.brand, product.title, ...product.franchises].join(" "));
  return tokens.every(token => text.includes(token));
}

export function browseCatalog(snapshot, filters = {}) {
  const { products, merchants, fetchedAt } = snapshot;
  const { q = "", universe = "", merchant = "", franchise = "", page = "1", ids = "", sort = "", stock = "" } = filters;
  const tokens = fold(q).split(" ").filter(Boolean);
  const saved = new Set(ids.split(","));
  const now = Date.now();
  const discount = p => p.expires && now >= p.expires ? 0 : p.savings || 0;
  const price = p => discount(p) ? p.salePrice : p.price;
  const rows = products.filter(p => (!universe || universe === p.universe) &&
    (!merchant || merchant === p.merchant) && (!franchise || p.franchises.includes(franchise)) &&
    (!ids || saved.has(p.sourceId)) && (!stock || ["1", "in_stock"].includes(p.availability)) &&
    (!tokens.length || matchesSearch(p, tokens)));
  if (sort === "price") rows.sort((a, b) =>
    (a.currency === "USD" ? price(a) ?? Infinity : Infinity) -
    (b.currency === "USD" ? price(b) ?? Infinity : Infinity));
  if (sort === "discount") rows.sort((a, b) => discount(b) - discount(a));
  const pages = Math.max(1, Math.ceil(rows.length / 36));
  const current = Math.min(pages, Math.max(1, parseInt(page, 10) || 1));
  return {
    items: rows.slice((current - 1) * 36, current * 36).map(p => ({
      sourceId: p.sourceId, title: p.title, merchant: p.merchant, image: p.image ?? null,
      brand: p.brand || null,
      price: price(p) ?? null, savings: discount(p), availability: p.availability ?? null,
      currency: p.currency ?? null, universe: p.universe, franchises: p.franchises,
      shop: p.merchant === "ebay" ? p.shop : "/api/visit?id=" + encodeURIComponent(p.sourceId),
    })),
    merchants, franchises: [...new Set(products.flatMap(p => p.franchises))].sort(),
    fetchedAt, total: rows.length, pages, page: current,
  };
}
