import { runAffiliateFetch } from "../affiliate/fetch.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const adminSecret = req.headers["x-admin-secret"];
  if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET?.trim()) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const data = await runAffiliateFetch();
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    console.error("Admin fetch error:", err);
    return res.status(500).json({ error: err.message || "Fetch failed" });
  }
}
