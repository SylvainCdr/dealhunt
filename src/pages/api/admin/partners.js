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
      const aggregate=field=>db.aggregate([{$match:{date:{$gte:since}}},{$group:{_id:"$"+field,clicks:{$sum:"$clicks"}}},{$sort:{clicks:-1}},{$limit:10}]).toArray();
      [clicks,top]=await Promise.all([aggregate("merchant"),aggregate("title")]);
    }catch{clicks=null}
  }
  res.json({checked:data.fetchedAt,top,shops:Object.entries(data.merchants).map(([id,name])=>{
    const rows=data.products.filter(p=>p.merchant===id);
    return {id,name,status:data.feeds?.find(f=>f.merchant===id)?.status??"À vérifier",count:rows.length,
      monetized:rows.filter(p=>p.tracked).length, clicks:clicks?(clicks.find(c=>c._id===id)?.clicks??0):null};
  })});
}
