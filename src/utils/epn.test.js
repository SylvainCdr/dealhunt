import assert from "node:assert/strict";
import test from "node:test";
import {eligibleListing,productionGaps} from "./epn.js";
const env={EBAY_ENV:"production",EBAY_CLIENT_ID:"app-PRD-x",EBAY_CLIENT_SECRET:"PRD-abc",EBAY_CAMPAIGN_ID:"1234567890"};
test("sandbox and missing campaigns cannot enter production",()=>{
 assert.deepEqual(productionGaps(env),[]);
 for(const field of Object.keys(env))assert.deepEqual(productionGaps({...env,[field]:""}),[field]);
 assert.deepEqual(productionGaps({...env,EBAY_CLIENT_ID:"app-SBX-x"}),["EBAY_CLIENT_ID"]);
});
test("only eBay US fixed-price items with an actual affiliate URL",()=>{
 const listing={itemId:"1",price:{currency:"USD"},buyingOptions:["FIXED_PRICE"],itemAffiliateWebUrl:"https://www.ebay.com/itm/1?campid=123"};
 assert.ok(eligibleListing(listing));
 for(const patch of [{itemAffiliateWebUrl:undefined,itemWebUrl:listing.itemAffiliateWebUrl},{itemAffiliateWebUrl:"https://ebay.com.invalid/"},{price:{currency:"EUR"}},{buyingOptions:["AUCTION"]}])assert.equal(eligibleListing({...listing,...patch}),false);
});
