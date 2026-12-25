import {inventory} from "../../utils/inventory.js";
const fold=s=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
export default async function handler(req,res) {
  if(req.method!=="GET")return res.status(405).end();
  const {q="",universe="",merchant="",franchise="",page="1",ids="",sort="",stock=""}=req.query;
  if(![q,universe,merchant,franchise,page,ids,sort,stock].every(v=>typeof v==="string"))return res.status(400).end();
  const term=fold(q.trim()), saved=new Set(ids.split(","));
  const {products,merchants,fetchedAt}=await inventory();
  const franchises=[...new Set(products.flatMap(p=>p.franchises))].sort();
  const rows=products.filter(p=>(!universe||p.universe===universe) && (!ids||saved.has(p.sourceId)) &&
    (!stock||["1","in_stock"].includes(p.availability)) &&
    (!merchant||p.merchant===merchant) && (!franchise||p.franchises.includes(franchise)) &&
    (!term||fold([p.brand,p.title,...p.franchises].join(" ")).includes(term)));
  const discount=p=>p.expires && Date.now()>p.expires?0:p.savings||0;
  if(sort==="discount")rows.sort((a,b)=>discount(b)-discount(a));
  if(sort==="price") {
    const price=p=>p.currency==="USD"?(discount(p)?p.salePrice:p.price)??Infinity:Infinity;
    rows.sort((a,b)=>price(a)-price(b));
  }
  const pages=Math.max(1,Math.ceil(rows.length/36));
  const current=Math.min(pages,Math.max(1,parseInt(page,10)||1));
  const items=rows.slice((current-1)*36,current*36).map(p=>({
    sourceId:p.sourceId,title:p.title,merchant:p.merchant,image:p.image,price:discount(p)?p.salePrice:p.price,
    savings:discount(p),availability:p.availability,currency:p.currency,universe:p.universe,franchises:p.franchises,
    shop:"/api/visit?id="+encodeURIComponent(p.sourceId)
  }));
  res.setHeader("Cache-Control",ids||term?"private, no-store":"public, s-maxage=300, stale-while-revalidate=600");
  res.json({items,merchants,franchises,fetchedAt,total:rows.length,pages,page:current});
}
