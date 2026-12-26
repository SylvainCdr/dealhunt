import {validTracking,joined} from "../../../utils/awinTracking.js";
import {inventory,collection} from "../../../utils/inventory.js";
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  if(!process.env.ADMIN_SECRET?.trim()||req.headers["x-admin-secret"]!==process.env.ADMIN_SECRET?.trim())return res.status(401).end();
  if(req.method!=="GET")return res.status(405).end();
  const data=await inventory();
  const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
  let clicks=null,top=[];
  if(process.env.MONGODB_URI){
    try{
      const db=await collection("catalogClicks");
      const aggregate=field=>db.aggregate([{$match:{date:{$gte:since}}},{$group:{_id:"$"+field,clicks:{$sum:"$clicks"},tracked:{$sum:"$trackedRedirects"}}},{$sort:{clicks:-1}},{$limit:10}]).toArray();
      [clicks,top]=await Promise.all([aggregate("merchant"),aggregate("title")]);
    }catch{clicks=null}
  }
  const picks = Object.keys(data.merchants).map(id=>data.products.find(p=>p.merchant===id && p.availability==="in_stock" && p.currency==="USD" && p.price)).filter(Boolean);
  const digest = ["This week on Dealhuntify",...picks.map(p=>p.title+" — $"+p.price.toFixed(2)+"\nhttps://www.dealhuntify.com/catalog?q="+encodeURIComponent(p.title.slice(0,42))),"Check the store for price and availability. We may earn commissions from qualifying purchases."].join("\n\n");
  res.json({cronConfigured:Boolean(process.env.CRON_SECRET?.trim()),digest,checked:data.fetchedAt,top,shops:Object.entries(data.merchants).map(([id,name])=>{
    const rows=data.products.filter(p=>p.merchant===id);
    return {id,name,status:data.feeds?.find(f=>f.merchant===id)?.status??"À vérifier",count:rows.length,
      tracked:clicks?(clicks.find(c=>c._id===id)?.tracked??0):null,monetized:joined(data.feeds?.find(f=>f.merchant===id)?.status)?rows.filter(p=>validTracking(p)).length:0, clicks:clicks?(clicks.find(c=>c._id===id)?.clicks??0):null};
  })});
}
