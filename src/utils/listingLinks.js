export function listingPath(id) {
  return "/listing/" + encodeURIComponent(id);
}

export function comparePath(ids) {
  return "/compare?" + new URLSearchParams({ ids: ids.join(",") });
}

export function priceText(item) {
  return item.currency === "USD" && item.price > 0
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(item.price)
    : "Check price on seller’s site";
}

export function availabilityText(item) {
  if (item.merchant === "ebay") return "Check on eBay";
  if (["1", "in_stock"].includes(item.availability)) return "In stock in seller feed";
  if (["0", "out_of_stock"].includes(item.availability)) return "Out of stock in seller feed";
  return "Check with seller";
}

