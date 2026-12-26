import {automated, joined, validTracking} from "../../utils/awinTracking.js";
import {inventory,collection} from "../../utils/inventory.js";
export default async function handler(req,res){
  if(!["GET","HEAD"].includes(req.method))return res.status(405).end();
  const catalog=await inventory();
  const product=catalog.products.find(x=>x.sourceId===req.query.id);
  if(!product)return res.status(404).end();
  res.setHeader("Cache-Control","no-store");
  const approved=catalog.feeds?.some(f=>f.merchant===product.merchant && joined(f.status));
  const tracked=approved && validTracking(product);
  const bot=req.method==="GET" && automated(req.headers);
  if(req.method==="HEAD") {
    res.setHeader("Location",tracked || product.shop);
    res.status(302).end();
    return;
  }
  if(process.env.NODE_ENV==="production" && !bot) {
    const date=new Date().toISOString().slice(0,10);
    const {merchant,universe,sourceId,title}=product;
    try {
      const db=await collection("catalogClicks");
      await db.updateOne({_id:date+":"+sourceId},{$inc:{clicks:1,trackedRedirects:tracked?1:0},$set:{date,merchant,universe,sourceId,title}},{upsert:true});
    } catch { console.warn("Click counter unavailable"); }
  }
  return res.redirect(302,(!bot && tracked) || product.shop);
}
