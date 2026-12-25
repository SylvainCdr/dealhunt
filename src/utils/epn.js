export function productionGaps(env=process.env) {
  const missing=[];
  if(env.EBAY_ENV?.trim()!=="production") missing.push("EBAY_ENV");
  if(!env.EBAY_CLIENT_ID?.trim() || /-SBX-/i.test(env.EBAY_CLIENT_ID)) missing.push("EBAY_CLIENT_ID");
  if(!env.EBAY_CLIENT_SECRET?.trim() || /-SBX-/i.test(env.EBAY_CLIENT_SECRET)) missing.push("EBAY_CLIENT_SECRET");
  if(!/^\d+$/.test(env.EBAY_CAMPAIGN_ID?.trim()||"")) missing.push("EBAY_CAMPAIGN_ID");
  return missing;
}
export function eligibleListing(item){
  if(!item.itemId || item.price?.currency!=="USD" || !item.buyingOptions?.includes("FIXED_PRICE"))return false;
  try {
    const url=new URL(item.itemAffiliateWebUrl);
    return url.protocol==="https:" && !url.username && !url.password &&
      (url.hostname==="ebay.com"||url.hostname.endsWith(".ebay.com"));
  } catch {return false;}
}

