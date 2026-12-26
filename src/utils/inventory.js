import { joined, validTracking } from "./awinTracking.js";
import mongoose from "mongoose";
import { gzipSync,gunzipSync } from "node:zlib";
import { connectDB } from "./database.js";
import fallback from "../data/catalog.json" with { type:"json" };
import { collect } from "./awinCatalog.js";
import { classify } from "./awinClassify.js";

let cache;
export async function collection(name) {
  await connectDB();
  return mongoose.connection.collection(name);
}
export async function inventory() {
  if(process.env.NODE_ENV==="development" || !process.env.MONGODB_URI) return fallback;
  if(cache && cache.until>Date.now()) return cache.value;
  try {
    const db=await collection("catalogSnapshots");
    const doc=await db.findOne({_id:"us"});
    const value=doc ? JSON.parse(gunzipSync(Buffer.from(doc.payload,"base64")).toString()) : fallback;
    cache={until:Date.now()+60000,value};
    return value;
  } catch {
    console.error("Catalog snapshot unavailable; serving bundled edition");
    return fallback;
  }
}
export function prepare({products,feeds,fetchedAt}) {
  if (!feeds.length || feeds.some(f=>!f.count || f.count!==f.expected) ||
      new Set(products.map(p=>p.sourceId)).size!==products.length ||
      products.length!==feeds.reduce((n,f)=>n+f.count,0)) throw Error("Feed integrity check failed");
  const merchants=Object.fromEntries(feeds.map(f=>[f.merchant,f.name]));
  const approved=new Set(feeds.filter(f=>joined(f.status)).map(f=>f.merchant));
  const rows=products.map(p=>{
    if(!p.shop || !p.title || !merchants[p.merchant]) throw Error("Incomplete product");
    const {sourceId,merchant,title,brand,image,price,currency,availability,shop}=p;
    const dates=p.salePeriod?.split("/").map(Date.parse);
    const valid=!dates || (dates[0]<=Date.parse(fetchedAt) && dates[1]>=Date.parse(fetchedAt));
    const savings=valid && currency==="USD" && p.salePrice>0 && p.salePrice<price && availability==="in_stock"
      ? Math.floor(100*(price-p.salePrice)/price) : 0;
    return {sourceId,merchant,title,brand,image,price,currency,availability,shop,...classify(p),
      ...(savings?{salePrice:p.salePrice,savings,expires:dates?.[1]}:{}),
      ...(approved.has(merchant)&&validTracking(p)?{tracked:p.tracked}:{})};
  });
  return {products:rows,merchants,feeds,fetchedAt};
}
export async function sync() {
  const snapshot=prepare(await collect(process.env,undefined,true));
  for (const feed of snapshot.feeds) {
    if (joined(feed.status) && !snapshot.products.some(p=>p.merchant===feed.merchant && p.tracked))
      throw Error("No validated links for active merchant "+feed.merchant);
  }
  const payload=gzipSync(JSON.stringify(snapshot)).toString("base64");
  if(payload.length>14000000)throw Error("Snapshot too large");
  const db=await collection("catalogSnapshots");
  const prev=await db.findOne({_id:"us"},{projection:{count:1}});
  if(snapshot.products.length<(prev?.count??fallback.products.length)*0.75)throw Error("Unexpected inventory drop");
  await db.replaceOne({_id:"us"},{payload,count:snapshot.products.length,updated:new Date()},{upsert:true});
  cache=null;
  return {count:snapshot.products.length,checked:snapshot.fetchedAt};
}
