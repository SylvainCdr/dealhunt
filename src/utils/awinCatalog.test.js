import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { selectFeeds, csv, normalize } from "./awinCatalog.js";
import { classify } from "./awinClassify.js";

test("CSV BOM, gzip, quotes and multiline fields", () => {
  const b = Buffer.from('\ufeffid,title\r\n1,"A, ""B""\nC"\r\n');
  for (const input of [b, gzipSync(b)]) assert.deepEqual(csv(input), [{id:"1", title:'A, "B"\nC'}]);
  assert.throws(()=>csv(Buffer.from('id,title\n1')));
});
test("US feed selection fails closed on missing or ambiguous feeds", () => {
  const feed = {"Advertiser ID":"1","Primary Region":"US","Datafeed Format":"Google"};
  const selection = new Map([["1","Google"]]);
  assert.deepEqual(selectFeeds([feed,{...feed,"Primary Region":"FR"}],selection),[feed]);
  assert.throws(()=>selectFeeds([feed,feed],selection));
  assert.throws(()=>selectFeeds([],selection));
});
test("Google price, scoped ID, no affiliate URLs retained", () => {
  const row = {id:"42",title:"A",price:"129.00 USD",sale_price:"99 USD",aw_deep_link:"private"};
  const p = normalize(row,"1");
  assert.equal(p.price,129);
  assert.equal(p.salePrice,99);
  assert.equal(p.currency,"USD");
  assert.notEqual(p.sourceId,normalize(row,"2").sourceId);
  assert.ok(!JSON.stringify(p).includes("private"));
  assert.throws(()=>normalize({...row,id:""},"1"));
});
test("Awin CSV does not invent a currency", () => {
  const p = normalize({product_name:"B",aw_product_id:"1",search_price:"12.50"},"2");
  assert.equal(p.price,12.5);
  assert.equal(p.currency,null);
});
for (const [title,universe,franchises] of [
  ["Dowinx Plush Executive Office Chair","gaming-pc",[]],
  ["Pokémon TCG: Mega Evolution Elite Trainer Box","tcg",["Pokémon"]],
  ["Pokemon Plush","toys-collectibles",["Pokémon"]],
  ["LEGO Star Wars","building-sets",["Star Wars"]],
  ["Magnetic Creator STEM Blocks 52PCS","building-sets",[]],
  ["Building Blocks – Squishy Fidget Toy","toys-collectibles",[]],
  ["One Piece TCG Booster Box","tcg",["One Piece"]],
  ["Diecast Figure One Piece","anime-manga",["One Piece"]],
  ["Street Fighter diecast figure","toys-collectibles",["Street Fighter"]],
  ["Hot Wheels Fast & Furious","toys-collectibles",["Hot Wheels","Fast & Furious"]],
  ["Model cars","unknown",[]],
]) test(title,()=>{
  const result = classify({title});
  assert.equal(result.universe,universe);
  assert.deepEqual(result.franchises,franchises);
});
