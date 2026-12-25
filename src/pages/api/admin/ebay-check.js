import {productionGaps} from "../../../utils/epn.js";
import {searchEbayProducts} from "../../../utils/ebay.js";
export default async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  if(!process.env.ADMIN_SECRET?.trim() || req.headers["x-admin-secret"]!==process.env.ADMIN_SECRET.trim())
    return res.status(401).end();
  if(req.method!=="POST")return res.status(405).end();
  const missing=productionGaps();
  if(missing.length)return res.status(409).json({message:"Configuration incomplète : "+missing.join(", ")});
  try {
    const items=await searchEbayProducts({keywords:"Pokemon Elite Trainer Box",limit:10,category:"toys"});
    if(!items.length)return res.status(422).json({message:"Aucun lien EPN obtenu. Vérifiez les accès OAuth, Browse API et la campagne."});
    return res.json({message:items.length+" offres US avec lien EPN reçues. Aucune publication."});
  } catch {return res.status(502).json({message:"eBay indisponible ou accès refusé."})}
}
