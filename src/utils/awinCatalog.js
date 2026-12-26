import { joined, publisherId, validTracking } from "./awinTracking.js";
import { parse } from "csv-parse/sync";
import { gunzipSync } from "node:zlib";

export const merchants = new Map([
  ["87779", "Awin"], ["101221", "Google"], ["122958", "Google"],
  ["123234", "Google"], ["124026", "Google"], ["130509", "Google"],
]);

export function csv(buffer) {
  const data = buffer[0] === 31 && buffer[1] === 139
    ? gunzipSync(buffer, { maxOutputLength: 128 * 1024 ** 2 }) : buffer;
  try {
    return parse(data, { bom: true, columns: h => h.map(k => k.trim()),
      skip_empty_lines: true, trim: true });
  } catch (e) {
    throw Error("CSV invalide, ligne " + (e.lines ?? "?"));
  }
}

async function download(url) {
  if (!["https://ui.awin.com", "https://productdata.awin.com"].includes(url.origin))
    throw Error("Domaine Awin inattendu");
  const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw Error("Awin HTTP " + res.status);
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > 64 * 1024 ** 2) throw Error("Flux trop volumineux");
    chunks.push(chunk);
  }
  return csv(Buffer.concat(chunks));
}

const feedIds = {"87779":"115236","101221":"F2056","122958":"F2343","123234":"F2531","124026":"F2594","130509":"F4820"};
export function selectFeeds(list, selected = merchants) {
  return Array.from(selected, ([id, format]) => {
    const matches = list.filter(f => f["Primary Region"] === "US" &&
      f["Advertiser ID"] === id && f["Datafeed Format"] === format);
    if (matches.length > 1) {
      const pinned = matches.filter(f=>f["Feed ID"]===feedIds[id] && feedIds[id]);
      if (pinned.length===1) return pinned[0];
    }
    if (matches.length !== 1) throw Error("Flux absent ou ambigu pour " + id);
    return matches[0];
  });
}

function money(raw) {
  const match = raw?.trim().match(/^(\d+(?:\.\d+)?)\s*([A-Z]{3})?$/);
  return match && Number(match[1]) > 0 ? { amount: Number(match[1]), currency: match[2] } : null;
}

// Retain only public CDN image paths. Never store tracking URLs or credentials.
function shopLink(raw) {
  try {
    const url = new URL(raw);
    if (!["https://dowinx.com","https://groveflowerandtoys.com","https://www.ingnok.com",
      "https://mojofun.com","https://joyrealtoys.com","https://www.diecastmodelswholesale.com"].includes(url.origin)) return null;
    const variant = url.searchParams.get("variant");
    return url.origin + url.pathname + (variant && /^\d+$/.test(variant) ? "?variant="+variant : "");
  } catch { return null; }
}
function thumbnail(value) {
  try {
    const url = new URL(value);
    if (["https://cdn.shopify.com","https://cdn11.bigcommerce.com"].includes(url.origin))
      return url.origin + url.pathname;
  } catch { /* Optional merchant image */ }
  return null;
}
export function normalize(row, merchant) {
  const id = row.id || row.aw_product_id || row.product_id;
  const title = row.title || row.product_name;
  if (!id || !title || (row.advertiser_id || row.merchant_id || merchant) !== merchant)
    throw Error("Identité produit invalide pour " + merchant);
  const base = money(row.price || row.search_price || row.store_price);
  const sale = money(row.sale_price);
  return {
    sourceId: "awin:" + merchant + ":" + id, merchant, title, image: thumbnail(row.image_link || row.merchant_image_url),
    category: row.product_type || row.merchant_category || row.category_name || "",
    brand: row.brand || row.brand_name || "",
    price: base?.amount ?? null, currency: base?.currency || row.currency || null,
    salePrice: sale && base && sale.currency === base.currency && sale.amount < base.amount
      ? sale.amount : null,
    salePeriod: row.sale_price_effective_date || null,
    availability: row.availability || row.in_stock || null,
    shop: shopLink(row.link || row.merchant_deep_link), hasTrackingLink: Boolean(row.aw_deep_link),
  };
}

export async function loadFeedList(env) {
  const publisher = env.AWIN_PUBLISHER_ID?.trim();
  const key = env.AWIN_DATAFEED_KEY?.trim() || env.AWIN_FEED_URL?.match(/\/apikey\/([a-zA-Z0-9_-]+)\//)?.[1];
  if (!key || !/^\d+$/.test(publisher || "")) throw Error("Configuration Awin manquante");
  if (publisher!==publisherId) throw Error("Éditeur Awin inattendu");
  return download(new URL("https://ui.awin.com/productdata-darwin-download/publisher/" +
    publisher + "/" + key + "/1/feedList"));
}

export async function collect(env, selected = merchants, tracking = false, list) {
  list ??= await loadFeedList(env);
  const feeds = [], products = [];
  for (const f of selectFeeds(list, selected)) {
    const merchant = f["Advertiser ID"];
    const rows = await download(new URL(f.URL));
    if (!rows.length) throw Error("Flux vide pour " + merchant);
    feeds.push({ merchant, name: f["Advertiser Name"], status: f["Membership Status"],
      format: f["Datafeed Format"], feedId: f["Feed ID"], expected: Number(f["No of products"]),
      count: rows.length, updated: f["Last Imported"] });
    for (const row of rows) {
      const product = normalize(row, merchant);
      if (tracking && joined(f["Membership Status"])) {
        const tracked = validTracking(product,row.aw_deep_link);
        if (tracked) product.tracked = tracked;
      }
      products.push(product);
    }
  }
  return { fetchedAt: new Date().toISOString(), feeds, products };
}
