// Awin Product Feed integration
// Docs: https://wiki.awin.com/index.php/Product_Feed

// Awin provides CSV/XML product feeds per advertiser
// You download feeds and import them into your DB

import { gunzipSync } from "zlib";

const AWIN_API_BASE = "https://productdata.awin.com";

function parseCsv(text) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (!lines.length) return [];

  const headers = lines[0]
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((h) => h.trim().replace(/^"|"$/g, ""));

  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const rowValues = lines[i].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    if (rowValues.length !== headers.length) continue;

    const row = {};
    for (let j = 0; j < headers.length; j++) {
      let value = rowValues[j].trim();
      if (value.startsWith("\"") && value.endsWith("\"")) {
        value = value.slice(1, -1);
      }
      row[headers[j]] = value;
    }
    rows.push(row);
  }

  return rows;
}

export async function fetchAwinFeed({ advertiserId, feedId } = {}) {
  const apiKey = process.env.AWIN_API_KEY;
  const publisherId = process.env.AWIN_PUBLISHER_ID;
  const feedUrl = process.env.AWIN_FEED_URL;

  if (!publisherId) {
    console.warn("Awin publisher ID not configured");
    return [];
  }

  try {
    if (feedUrl) {
      const res = await fetch(feedUrl);
      if (!res.ok) {
        console.error("Awin feed URL fetch failed:", res.status);
        return [];
      }

      const contentType = res.headers.get("content-type") || "";
      const buffer = await res.arrayBuffer();
      let csvText;

      if (feedUrl.endsWith(".gz") || contentType.includes("gzip")) {
        const gunzipped = gunzipSync(Buffer.from(buffer));
        csvText = gunzipped.toString("utf8");
      } else {
        csvText = new TextDecoder("utf-8").decode(buffer);
      }

      return parseCsv(csvText);
    }

    if (!apiKey) {
      console.warn("Awin API key not configured");
      return [];
    }

    // Awin product feed URL format
    const fallbackUrl = `${AWIN_API_BASE}/datafeed/list/apikey/${apiKey}`;
    const resp = await fetch(fallbackUrl);
    if (!resp.ok) {
      console.error("Awin feed fetch failed:", resp.status);
      return [];
    }
    return (await resp.json()) || [];
  } catch (err) {
    console.error("Awin fetch error:", err.message);
    return [];
  }
}

// Parse Awin CSV feed into normalized deal format
export function parseAwinProducts(products, category) {
  if (!Array.isArray(products)) return [];

  return products
    .map((p) => ({
      sourceId: `awin_${p.product_id || p.aw_product_id}`,
      source: "awin",
      title: p.product_name || p.title || "",
      description: p.description || "",
      image: p.merchant_image_url || p.aw_image_url || "",
      price: parseFloat(p.search_price || p.store_price || 0),
      originalPrice: p.rrp_price ? parseFloat(p.rrp_price) : null,
      discount:
        p.rrp_price && p.search_price
          ? Math.round(
              (1 - parseFloat(p.search_price) / parseFloat(p.rrp_price)) * 100,
            )
          : null,
      currency: p.currency || "EUR",
      affiliateUrl: p.aw_deep_link || p.merchant_deep_link || "",
      category: category || p.merchant_category || "general",
      rating: p.rating ? parseFloat(p.rating) : null,
      orders: null,
    }))
    .filter((p) => p.affiliateUrl && p.title);
}
