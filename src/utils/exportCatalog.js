import fs from "node:fs";
import {collect} from "./awinCatalog.js";
import dotenv from "dotenv";
const {products,feeds,fetchedAt} = await collect(dotenv.config({path:[".env.local",".env"],quiet:true}).parsed);
const urls = new Map(products.map(p=>[p.sourceId,p.shop]));
const read = name=>JSON.parse(fs.readFileSync(".awin-preview/"+name+".json","utf8"));
const {fetchedAt: snapshotDate} = read("summary");
const rows = read("products").map(({sourceId,title,merchant,brand,image,price,currency,universe,franchises,evidence})=>{
  const shop = urls.get(sourceId);
  if(!shop) throw Error("Missing shop URL: "+sourceId);
  return {sourceId,title,merchant,brand,image,price,currency,universe,franchises,evidence,shop};
});
if(rows.length!==9037 || new Set(rows.map(r=>r.sourceId)).size!==rows.length) throw Error("Unexpected inventory");
const merchants=Object.fromEntries(feeds.map(f=>[f.merchant,f.name]));
const out=JSON.stringify({products:rows,merchants,fetchedAt:snapshotDate,linksChecked:fetchedAt});
if(/\/apikey\/|aw_deep_link|awin1\.com|x-admin-secret/i.test(out)) throw Error("Unexpected private data");
fs.writeFileSync("src/data/catalog.json",out);
console.log("Public rows:",rows.length,"bytes:",Buffer.byteLength(out));
