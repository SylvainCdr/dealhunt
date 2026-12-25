import {sync} from "../../../utils/inventory.js";
export const config={maxDuration:60};
export default async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  const cron=req.method==="GET" && process.env.CRON_SECRET?.trim() && req.headers.authorization==="Bearer "+process.env.CRON_SECRET?.trim();
  const admin=req.method==="POST" && process.env.ADMIN_SECRET?.trim() && req.headers["x-admin-secret"]===process.env.ADMIN_SECRET?.trim();
  if(!cron&&!admin)return res.status(401).end();
  if(process.env.NODE_ENV==="development")return res.status(409).json({error:"En local, utilisez npm run awin:preview."});
  if(!process.env.AWIN_DATAFEED_KEY && !process.env.AWIN_FEED_URL)return res.status(503).json({error:"Awin non configuré"});
  try {return res.json(await sync())}
  catch {return res.status(503).json({error:"Import refusé ou indisponible. Catalogue précédent conservé."})}
}
