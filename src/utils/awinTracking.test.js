import test from "node:test";
import assert from "node:assert/strict";
import { joined, validTracking, automated } from "./awinTracking.js";
import {selectFeeds} from "./awinCatalog.js";
const a={merchant:"87779",sourceId:"awin:87779:13",shop:"https://www.diecastmodelswholesale.com/car"};
const b={merchant:"101221",sourceId:"awin:101221:12",shop:"https://dowinx.com/products/seat?variant=12"};
const direct="https://www.awin1.com/pclick.php?p=13&a=2826332&m=87779";
const deep="https://www.awin1.com/cread.php?awinmid=101221&awinaffid=2826332&ued="+encodeURIComponent(b.shop);
test("active and Joined only",()=>{
 for(const s of ["active","Joined"," ACTIVE "])assert.ok(joined(s));
 for(const s of ["Not Joined","inactive","pending",undefined])assert.ok(!joined(s));
});
test("both real feed formats require correct account, merchant and destination",()=>{
 for (const [p,u] of [[a,direct],[b,deep]]) {
   assert.equal(validTracking(p,u),u);
   for(const bad of ["invalid",u.replace("2826332","42"),u.replace(p.merchant,"55"),
       u.replace("www.awin1.com","www.awin1.com.example.org"),u+"&a=99",u.replace("https:","http:")])
     assert.equal(validTracking(p,bad),null);
 }
 assert.equal(validTracking(a,direct.replace("p=13","p=12")),null);
 assert.equal(validTracking(b,deep.replace("seat","desk")),null);
});
test("ignore robots and speculative navigation",()=>{
 const h={"user-agent":"Mozilla/5.0 Chrome/120.0"};
 assert.ok(!automated(h));
 for (const x of [{"sec-purpose":"prefetch;prerender"},{"next-router-prefetch":""},{"user-agent":"Googlebot"},{"purpose":"preview"}])
   assert.ok(automated({...h,...x}));
});
test("pin the confirmed Dowinx feed if a second Google feed appears",()=>{
 const f={"Advertiser ID":"101221","Primary Region":"US","Datafeed Format":"Google","Feed ID":"F2056"};
 assert.deepEqual(selectFeeds([{...f,"Feed ID":"99"},f],new Map([["101221","Google"]])),[f]);
});
