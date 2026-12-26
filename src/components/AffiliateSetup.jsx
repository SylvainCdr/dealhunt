import {joined} from "../utils/awinTracking.js";
import {useState} from "react";
const topics={
  "87779":"diecast cars and scale models for collectors, including Hot Wheels",
  "101221":"gaming chairs and desk accessories for PC players",
  "122958":"miniature figures and animal collections",
  "123234":"portable monitors for gaming and multi-screen setups",
  "124026":"building sets and educational toys",
  "130509":"collectible toys, fidgets and trading cards"
};
export default function AffiliateSetup({shops,secret}) {
  const [message,set]=useState(""), [busy,wait]=useState(false);
  async function check(){
    wait(true);
    try {
      const r=await fetch("/api/admin/ebay-check",{method:"POST",headers:{"x-admin-secret":secret}});
      set((await r.json()).message);
    } catch {set("Test impossible. Vérifiez la session.")}
    finally{wait(false)}
  }
  return <div style={{margin:"18px 0",lineHeight:1.6}}>
    <details><summary style={{cursor:"pointer"}}>Candidatures Awin · textes à vérifier avant envoi</summary>
      {shops.filter(p=>!joined(p.status)).map(p=><div key={p.id} style={{marginTop:16}}>
        <a style={{color:"#4937bd"}} href={"https://ui.awin.com/merchant-profile/"+p.id} target="_blank" rel="noreferrer">{p.name} ↗</a>
        <textarea readOnly onFocus={e=>e.target.select()} style={{width:"100%",padding:10,height:120}}
          value={"Hello, I run Dealhuntify (https://www.dealhuntify.com/catalog), a France-based publisher serving US shoppers. We would like to feature your "+(topics[p.id]||"products")+" in our searchable catalog and curated collections. We use automated product feeds, direct store links and affiliate disclosures. We plan to promote your products through organic search and on-site recommendations. Please let us know if your program has any specific feed or price display requirements. Thank you!"}/>
      </div>)}
    </details>
    <h3 style={{marginTop:18}}>eBay US</h3>
    <a href="https://developer.ebay.com/my/keys" target="_blank" rel="noreferrer">Clés de production ↗</a> · <a href="https://partnernetwork.ebay.com/" target="_blank" rel="noreferrer">Campagne EPN ↗</a>
    <div><button style={{cursor:"pointer",padding:8}} disabled={busy} onClick={check}>Tester les liens eBay sans publier</button></div>
    <p role="status">{message}</p>
  </div>
}
