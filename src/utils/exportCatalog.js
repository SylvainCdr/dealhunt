import fs from "node:fs";
import {prepare} from "./inventory.js";
const input=JSON.parse(fs.readFileSync(".awin-preview/snapshot.json","utf8"));
const {products,merchants,fetchedAt,feeds}=prepare(input);
if(products.length<6000)throw Error("Check product count");
const result=JSON.stringify({
  products:products.map(({tracked,...product})=>product),
  merchants,fetchedAt,feeds:feeds.map(({merchant,status,count})=>({merchant,status,count})),
});
if(/\/apikey\/|aw_deep_link|awin1\.com|x-admin-secret/i.test(result))throw Error("Unexpected private data");
fs.writeFileSync("src/data/catalog.json",result);
console.log("Direct-link fallback",products.length);
