import {inventory,collection} from "../../utils/inventory.js";
export default async function handler(req,res){
  if(req.method!=="GET")return res.status(405).end();
  const catalog=await inventory();
  const product=catalog.products.find(x=>x.sourceId===req.query.id);
  if(!product)return res.status(404).end();
  res.setHeader("Cache-Control","no-store");
  if(process.env.NODE_ENV==="production" && !req.headers["next-router-prefetch"] && req.headers.purpose!=="prefetch") {
    const date=new Date().toISOString().slice(0,10);
    const {merchant,universe,sourceId,title}=product;
    try {
      const db=await collection("catalogClicks");
      await db.updateOne({_id:date+":"+sourceId},{$inc:{clicks:1},$set:{date,merchant,universe,sourceId,title}},{upsert:true});
    } catch { console.warn("Click counter unavailable"); }
  }
  return res.redirect(302,product.tracked || product.shop);
}
