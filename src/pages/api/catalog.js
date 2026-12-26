import { browseCatalog, shopInventory } from "../../utils/shopCatalog.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { q = "", universe = "", merchant = "", franchise = "", page = "1", ids = "", sort = "", stock = "" } = req.query;
  if (![q, universe, merchant, franchise, page, ids, sort, stock].every(v => typeof v === "string")) {
    return res.status(400).end();
  }
  const result = browseCatalog(await shopInventory(), { q, universe, merchant, franchise, page, ids, sort, stock });
  res.setHeader("Cache-Control", ids || q ? "private, no-store" : "public, s-maxage=300, stale-while-revalidate=600");
  res.json(result);
}
