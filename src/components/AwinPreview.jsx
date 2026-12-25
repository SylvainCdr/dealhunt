import { useState, useEffect, useRef } from "react";
import Head from "next/head";
import s from "./AwinPreview.module.css";

const categories = {
  "gaming-pc":"Gaming & PC", "building-sets":"Construction", tcg:"Cartes TCG",
  "anime-manga":"Anime & manga", "toys-collectibles":"Jouets & collection", unknown:"Non classé",
};
const initial = {q:"", merchant:"", universe:"", franchise:"", status:"", page:1};
const fmt = n => n.toLocaleString("fr-FR");
const endpoint = "/api/admin/awin-preview";
const options = map => Object.entries(map).map(([v,name])=><option key={v} value={v}>{name}</option>);

function Photo({product}) {
  const [failed,setFailed] = useState(false);
  return <div className={s.photo}>{product.image && !failed ?
    <img alt="" loading="lazy" referrerPolicy="no-referrer" src={product.image} onError={()=>setFailed(true)}/> :
    <span>Sans visuel</span>}</div>;
}

function Editor({product:p,tags,onClose,onSave}) {
  const dialog = useRef(null);
  const [universe,setUniverse] = useState(p.universe);
  const [labels,setLabels] = useState(p.franchises.join(", "));
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  useEffect(()=>{dialog.current.showModal()},[]);
  async function submit(reset) {
    setSaving(true);
    try {
      const franchises = labels.split(",").map(x=>x.trim()).filter(Boolean)
        .map(t=>tags.find(k=>k.toLowerCase()===t.toLowerCase()) || t);
      await onSave({sourceId:p.sourceId,revision:p.revision,universe,franchises,reset});
    } catch (e) {setError(e.message);setSaving(false)}
  }
  return <dialog ref={dialog} className={s.dialog} aria-labelledby="edit-title"
    onCancel={e=>{e.preventDefault();if(!saving)onClose()}}>
    <form onSubmit={e=>{e.preventDefault();submit(false)}}>
      <div className={s.line}><h2 id="edit-title">Classification privée</h2>
        <button type="button" disabled={saving} onClick={onClose} aria-label="Fermer">×</button></div>
      <Photo product={p}/><strong>{p.title}</strong><small>{p.sourceId}</small>
      <label>Univers<select value={universe} onChange={e=>setUniverse(e.target.value)}>{options(categories)}</select></label>
      <label>Franchises, séparées par une virgule
        <input value={labels} placeholder="Aucune franchise" onChange={e=>setLabels(e.target.value)}/>
      </label>
      <select aria-label="Ajouter une franchise existante" value="" onChange={e=>{
        const parts = labels.split(",").map(x=>x.trim()).filter(Boolean);
        if (!parts.includes(e.target.value)) setLabels([...parts,e.target.value].join(", "));
      }}><option value="" disabled>+ Ajouter une franchise existante</option>
        {tags.map(t=><option key={t}>{t}</option>)}</select>
      <small>Classement automatique · {categories[p.automatic.universe]} · {p.automatic.franchises.join(", ")||"Sans franchise"}</small>
      {error && <p role="alert">{error}</p>}
      <div className={s.line}>
        {p.revision && <button type="button" disabled={saving} onClick={()=>submit(true)}>Rétablir l’original</button>}
        <button className={s.action} disabled={saving}>Enregistrer</button>
      </div>
    </form>
  </dialog>
}

export default function AwinPreview({secret,back,logout}) {
  const [filters,setFilters] = useState(initial);
  const [data,setData] = useState(null);
  const [item,setItem] = useState(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(true);
  const [notice,setNotice] = useState("");
  const [refresh,setRefresh] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    setBusy(true);setError("");
    const timeout = setTimeout(async()=>{
      try {
        const res = await fetch(endpoint+"?"+new URLSearchParams(filters),{
          headers:{"x-admin-secret":secret},signal:controller.signal,cache:"no-store"});
        const result = await res.json();
        if (!res.ok) throw Error(result.error);
        if (!controller.signal.aborted) setData(result);
      } catch(e) {if(!controller.signal.aborted)setError(e.message)}
      finally {if(!controller.signal.aborted)setBusy(false)}
    },160);
    return ()=>{clearTimeout(timeout);controller.abort()};
  },[filters,secret,refresh]);
  function filter(key,value) {
    setNotice("");
    setFilters(prev=>({...prev,[key]:value,page:key==="page"?value:1}));
  }
  async function save(change) {
    const res = await fetch(endpoint,{method:"PATCH",headers:{"x-admin-secret":secret,
      "Content-Type":"application/json"},body:JSON.stringify(change)});
    if(!res.ok)throw Error((await res.json()).error);
    setItem(null);setBusy(true);setRefresh(r=>r+1);
    setNotice(change.reset?"Classement automatique rétabli.":"Correction enregistrée.");
  }
  function select(key,label,values) {
    return <label>{label}<select value={filters[key]} onChange={e=>filter(key,e.target.value)}>
      <option value="">Tous</option>{options(values)}
      {filters[key] && !Object.hasOwn(values,filters[key]) && <option>{filters[key]}</option>}
    </select></label>
  }
  const pager = data && <div className={s.pager}>
    <button disabled={busy||data.page===1} onClick={()=>{filter("page",data.page-1);window.scrollTo(0,0)}} aria-label="Page précédente">←</button>
    <span>Page {data.page} / {data.pages}</span>
    <button disabled={busy||data.page===data.pages} onClick={()=>{filter("page",data.page+1);window.scrollTo(0,0)}} aria-label="Page suivante">→</button>
  </div>;
  return <main className={s.root} lang="fr">
    <Head><title>Catalogue Awin · Dealhuntify</title><meta name="robots" content="noindex,nofollow"/></Head>
    <header><div className={s.line}><button onClick={back}>← Admin</button><b>DEALHUNTIFY</b><div className={s.line}><span>Accès privé</span><button onClick={logout}>Déconnexion</button></div></div></header>
    <div className={s.wrap}>
      <div className={s.line}><div><h1>Catalogue Awin</h1>
        <p>Les corrections sont privées. Le catalogue public reste inchangé.</p></div>
        {data && <small>Import du {new Date(data.fetchedAt).toLocaleString("fr-FR")}</small>}
      </div>
      {error && <p role="alert">{error} <button onClick={()=>setRefresh(r=>r+1)}>Réessayer</button></p>}
      {!data && busy && <p>Chargement du catalogue…</p>}
      {data && <>
        <div className={s.tabs}>{[["","Tout",data.total],["review","À vérifier",data.inferred],["edited","Corrigés",data.corrected],["untagged","Sans franchise"]].map(([key,title,n])=>
          <button key={key} aria-pressed={filters.status===key} onClick={()=>filter("status",key)}>{title} {n!=null && fmt(n)}</button>)}</div>
        <div className={s.filters}>
          <label>Recherche<input type="search" value={filters.q} placeholder="Titre, marque, identifiant…" onChange={e=>filter("q",e.target.value)}/></label>
          {select("universe","Univers",categories)}
          {select("franchise","Franchise",Object.fromEntries(data.franchises.map(t=>[t,t])))}
          {select("merchant","Marchand",data.merchants)}
          <button onClick={()=>{setFilters(initial);setNotice("")}}>Réinitialiser</button>
        </div>
        {filters.status==="review" && <p>Ces produits ont été classés d’après le marchand ou sans indice suffisant.</p>}
        <div className={s.line}><strong aria-live="polite">{busy?"Recherche…":fmt(data.found)+(data.found===1?" résultat":" résultats")}</strong>
          <span role="status">{notice}</span>{pager}</div>
        <section className={s.grid} aria-busy={busy}>{data.items.map(p=>
          <article key={p.sourceId}>
            <Photo product={p}/>
            <div className={s.body}><small>{data.merchants[p.merchant]}</small>
              <h2>{p.title}</h2>
              <div><strong>{p.price?.toFixed(2)??"—"} {p.currency||""}</strong> {!p.currency&&<small>Devise à vérifier</small>}</div>
              <div className={s.tags}><b>{categories[p.universe]}</b>{p.franchises.map(t=><span key={t}>{t}</span>)}</div>
              <div className={s.line}><small>{p.revision?"Corrigé":p.review?"À vérifier":"Automatique"}</small>
                <button disabled={busy||!!error} onClick={()=>{setNotice("");setItem(p)}}>Modifier</button></div>
            </div>
          </article>)}</section>
        {!data.found && <p>Aucune référence ne correspond aux filtres.</p>}
        <footer>{pager}</footer>
        {item && <Editor product={item} tags={data.franchises} onClose={()=>setItem(null)} onSave={save}/>}
      </>}
    </div>
  </main>
}
