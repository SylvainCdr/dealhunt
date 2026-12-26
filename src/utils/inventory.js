import { joined, validTracking } from "./awinTracking.js";
import mongoose from "mongoose";
import { gzipSync,gunzipSync } from "node:zlib";
import { connectDB } from "./database.js";
import fallback from "../data/catalog.json" with { type:"json" };
import { collect, loadFeedList, merchants as configuredMerchants } from "./awinCatalog.js";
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
    const docs=await db.find({_id:{$in:["us",...configuredMerchants.keys()].map(id=>id==="us"?id:"us:"+id)}}).toArray();
    const legacy=docs.find(doc=>doc._id==="us");
    const baseline=legacy ? decode(legacy) : fallback;
    const overrides=docs.filter(doc=>doc._id!=="us").map(doc=>decode(doc));
    const replaced=new Set(overrides.flatMap(snapshot=>snapshot.feeds.map(feed=>feed.merchant)));
    const value={
      ...baseline,
      products:[...baseline.products.filter(p=>!replaced.has(p.merchant)),...overrides.flatMap(s=>s.products)],
      feeds:[...(baseline.feeds??[]).filter(f=>!replaced.has(f.merchant)),...overrides.flatMap(s=>s.feeds)],
      merchants:Object.assign({},baseline.merchants,...overrides.map(s=>s.merchants)),
      fetchedAt:[baseline.fetchedAt,...overrides.map(s=>s.fetchedAt)].filter(Boolean).sort().at(-1),
    };
    cache={until:Date.now()+60000,value};
    return value;
  } catch {
    console.error("Catalog snapshot unavailable; serving bundled edition");
    return fallback;
  }
}
function decode(doc) {
  return JSON.parse(gunzipSync(Buffer.from(doc.payload,"base64")).toString());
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
  const started=new Date();
  const [db,list,baseline]=await Promise.all([
    collection("catalogSnapshots"),loadFeedList(process.env),inventory(),
  ]);
  const ids=[...configuredMerchants.keys()];
  const results=await Promise.allSettled(ids.map(async merchant=>{
    const snapshot=prepare(await collect(process.env,new Map([[merchant,configuredMerchants.get(merchant)]]),true,list));
    const [feed]=snapshot.feeds;
    if(joined(feed.status) && !snapshot.products.some(p=>p.tracked))
      throw Error("No validated links for active merchant");
    const count=snapshot.products.length;
    const payload=gzipSync(JSON.stringify(snapshot)).toString("base64");
    if(payload.length>14000000)throw Error("Snapshot too large");
    const _id="us:"+merchant;
    const previous=await db.findOne({_id},{projection:{count:1,started:1}});
    if(previous?.started>=started)return {merchant,status:"superseded"};
    const minimum=(previous?.count??baseline.products.filter(p=>p.merchant===merchant).length)*0.75;
    if(count<minimum)throw Error("Unexpected inventory drop");
    try {
      const result=await db.replaceOne({_id,...(previous?{started:previous.started}: {started:{$exists:false}})},
        {payload,count,started,updated:new Date()},{upsert:!previous});
      return result.modifiedCount || result.upsertedCount
        ? {merchant,status:"updated",count} : {merchant,status:"superseded"};
    } catch (error) {
      if(!previous && error.code===11000)return {merchant,status:"superseded"};
      throw error;
    }
  }));
  cache=null;
  const feeds=results.map((result,index)=>result.status==="fulfilled"
    ? result.value : {merchant:ids[index],status:"retained"});
  if(feeds.every(feed=>feed.status==="retained"))throw Error("No feed updated");
  return {count:(await inventory()).products.length,checked:new Date().toISOString(),feeds};
}
