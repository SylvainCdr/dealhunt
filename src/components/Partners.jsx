import AffiliateSetup from "./AffiliateSetup";
import {useEffect,useState} from "react";
export default function Partners({secret}) {
  const [data,set]=useState(null), [message,notify]=useState(""), [busy,wait]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin/partners",{headers:{"x-admin-secret":secret},signal:controller.signal})
      .then(r=>r.ok?r.json():Promise.reject()).then(set).catch(()=>{if(!controller.signal.aborted)notify("Statistiques indisponibles")});
    return ()=>controller.abort();
  },[secret,busy]);
  async function sync(){
    wait(true);notify("Actualisation des six flux…");
    try {
      const r=await fetch("/api/admin/catalog-sync",{method:"POST",headers:{"x-admin-secret":secret}});
      const info=await r.json();
      notify(r.ok?info.count+" fiches synchronisées.":info.error);
    }catch{notify("Import indisponible.")}
    finally{wait(false)}
  }
  return <section style={{background:"white",color:"#192342",borderRadius:14,padding:20,marginBottom:20,overflowX:"auto"}}>
    <h2>Partenaires Awin</h2>
    {data&&<><p>Tâche quotidienne {data.cronConfigured?'configurée':'non configurée'} · Dernier catalogue · {new Date(data.checked).toLocaleString("fr-FR")}</p>
    <table style={{width:"100%",textAlign:"left",lineHeight:2,minWidth:580}}>
      <thead><tr><th>Marchand</th><th>Adhésion</th><th>Produits</th><th>Liens affiliés</th><th>Clics · 30 j</th><th>Vers Awin · 30 j</th></tr></thead>
      <tbody>{data.shops.map(p=><tr key={p.id}><td><a style={{color:"#4937bd"}} href={"https://ui.awin.com/merchant-profile/"+p.id} target="_blank" rel="noreferrer">{p.name} ↗</a></td><td>{p.status==="Not Joined"?"Non inscrit":p.status}</td><td>{p.count}</td><td>{p.monetized}</td><td>{p.clicks??"—"}</td><td>{p.tracked??"—"}</td></tr>)}</tbody>
    </table><AffiliateSetup shops={data.shops} secret={secret}/>
    <details><summary>Brouillon de sélection · aucun envoi</summary><textarea style={{width:"100%",height:210}} readOnly value={data.digest}/></details>
    {data.top.length>0&&<details><summary>Produits les plus consultés · 30 j</summary>{data.top.map(t=><p key={t._id}>{t.clicks} · {t._id}</p>)}</details>}</>}
    <button style={{padding:10,marginTop:14,background:"#4937bd",color:"white",border:0,borderRadius:8,cursor:"pointer"}} disabled={busy} onClick={sync}>Actualiser le catalogue</button>
    <p role="status">{message}</p>
  </section>
}
