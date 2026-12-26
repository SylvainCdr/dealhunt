import test from "node:test";
import assert from "node:assert/strict";
import {prepare} from "./inventory.js";

const raw={feeds:[{merchant:"101221",count:1,expected:1,status:"Not Joined",name:"Test"}],
 fetchedAt:"2026-12-25T10:00:00Z",
 products:[{sourceId:"awin:101221:1",merchant:"101221",title:"Gaming chair",currency:"USD",price:100,
 salePrice:70,availability:"in_stock",shop:"https://dowinx.com",tracked:"https://www.awin1.com/pclick.php?p=1&a=2826332&m=101221"}]};
test("refuse an incomplete feed before any database write",()=>{
 assert.throws(()=>prepare({...raw,products:[]}));
 assert.throws(()=>prepare({...raw,products:[{}]}));
});
test("no commission links unless membership is active",()=>{
 assert.equal(prepare(raw).products[0].tracked,undefined);
 assert.ok(prepare({...raw,feeds:[{...raw.feeds[0],status:"Joined"}]}).products[0].tracked);
});
test("discounts require currency, stock and valid dates",()=>{
 const item=x=>prepare({...raw,products:[{...raw.products[0],...x}]}).products[0];
 assert.equal(item({}).savings,30);
 for(const x of [{currency:null},{availability:"out_of_stock"},{salePeriod:"2025-01-01/2025-02-01"}])
   assert.equal(item(x).savings,undefined);
});
