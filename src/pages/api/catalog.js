import catalog from "../../data/catalog.json";

const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
const { products, merchants, fetchedAt } = catalog;
const franchises = [...new Set(products.flatMap(p=>p.franchises))].sort();
const titles = products.map(p=>fold([p.brand,p.title,...p.franchises].join(" ")));

export default function handler(req,res) {
  if(req.method!=="GET")return res.status(405).end();
  const {q="",universe="",merchant="",franchise="",page="1"}=req.query;
  if(![q,universe,merchant,franchise,page].every(v=>typeof v==="string"))return res.status(400).end();
  const term=fold(q.trim());
  const rows=products.filter((p,i)=>(!universe||p.universe===universe) &&
    (!merchant||p.merchant===merchant) && (!franchise||p.franchises.includes(franchise)) &&
    (!term||titles[i].includes(term)));
  const pages=Math.max(1,Math.ceil(rows.length/36));
  const current=Math.min(pages,Math.max(1,parseInt(page,10)||1));
  const items=rows.slice((current-1)*36,current*36).map(({title,merchant,image,price,currency,universe,franchises,shop})=>
    ({title,merchant,image,price,currency,universe,franchises,shop}));
  res.setHeader("Cache-Control","public, s-maxage=300, stale-while-revalidate=600");
  res.json({items,merchants,franchises,fetchedAt,total:rows.length,pages,page:current});
}
