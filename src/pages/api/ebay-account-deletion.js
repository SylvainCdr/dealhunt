import { createHash, createVerify } from "node:crypto";
import { getEbayToken } from "../../utils/ebay.js";

const endpoint = "https://www.dealhuntify.com/api/ebay-account-deletion";
export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    const token = process.env.EBAY_NOTIFICATION_TOKEN?.trim();
    if (!token) return res.status(503).end();
    const challenge = req.query.challenge_code;
    if (typeof challenge !== "string" || !challenge || challenge.length > 1024) return res.status(400).end();
    const challengeResponse = createHash("sha256").update(challenge).update(token).update(endpoint).digest("hex");
    return res.status(200).json({ challengeResponse });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }

  const header = req.headers["x-ebay-signature"];
  if (typeof header !== "string" || header.length > 4096) return res.status(412).end();
  let signature;
  try {
    signature = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
  } catch {
    return res.status(412).end();
  }
  if (typeof signature?.kid !== "string" || !/^[a-zA-Z0-9_~-]{1,128}$/.test(signature.kid) ||
      typeof signature.signature !== "string" || !signature.signature) return res.status(412).end();
  if (req.body?.metadata?.topic !== "MARKETPLACE_ACCOUNT_DELETION" ||
      !req.body?.notification?.notificationId) return res.status(400).end();

  try {
    if (process.env.EBAY_ENV?.trim() !== "production") return res.status(503).end();
    const token = await getEbayToken();
    if (!token) return res.status(503).end();
    const response = await fetch(
      "https://api.ebay.com/commerce/notification/v1/public_key/" + encodeURIComponent(signature.kid),
      { headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, signal: AbortSignal.timeout(6000), redirect: "error" },
    );
    if (!response.ok) {
      console.warn("eBay notification public key HTTP", response.status);
      return res.status(response.status === 404 ? 412 : 503).end();
    }
    const { key } = await response.json();
    if (typeof key !== "string") return res.status(503).end();
    const encodedKey = key.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/g, "");
    const pem = "-----BEGIN PUBLIC KEY-----\n" + encodedKey + "\n-----END PUBLIC KEY-----";
    const verifier = createVerify("sha1");
    verifier.update(JSON.stringify(req.body));
    if (!verifier.verify(pem, signature.signature, "base64")) return res.status(412).end();
  } catch (error) {
    console.warn("eBay notification validation failed", error.code ?? error.name);
    return res.status(503).end();
  }

  // The importer keeps public listing fields without eBay account identifiers.
  return res.status(204).end();
}
