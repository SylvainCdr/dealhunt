export const publisherId = "2826332";

export function joined(status) {
  return ["active","joined"].includes(status?.trim().toLowerCase());
}

// Accept only the two formats actually supplied by Awin for this publisher.
export function validTracking(product, raw = product.tracked) {
  if (!raw || !product.shop) return null;
  try {
    const u = new URL(raw);
    if (!["https://www.awin1.com","https://awin1.com"].includes(u.origin) ||
        u.username || u.password || u.hash) return null;
    const q = u.searchParams;
    if ([...q.keys()].length !== 3) return null;
    const {merchant,sourceId}=product;
    if (!sourceId.startsWith("awin:"+merchant+":")) return null;
    if (u.pathname === "/pclick.php" && q.get("a")===publisherId && q.get("m")===merchant &&
        /^\d+$/.test(q.get("p")||"") && sourceId==="awin:"+merchant+":"+q.get("p")) return u.href;
    if (u.pathname === "/cread.php" && q.get("awinaffid")===publisherId &&
        q.get("awinmid")===merchant && q.get("ued")===product.shop) return u.href;
  } catch { /* Invalid links fall back to the validated merchant URL. */ }
  return null;
}

export function automated(headers) {
  if (["next-router-prefetch","x-middleware-prefetch","x-nextjs-data"].some(k=>k in headers)) return true;
  if (["purpose","sec-purpose","x-purpose","x-moz"].some(k=>/prefetch|prerender|preview/i.test(headers[k]))) return true;
  const agent=headers["user-agent"];
  return !agent || /bot|crawler|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl\/|wget\/|python-requests|uptimerobot|postmanruntime/i.test(agent);
}
