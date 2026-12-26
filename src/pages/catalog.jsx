import {useEffect,useState} from "react";
import {useRouter} from "next/router";
import Link from "next/link";
import { comparePath, listingPath } from "../utils/listingLinks.js";
import Head from "next/head";
import Header from "../components/header/header.jsx";
import Footer from "../components/footer/footer.jsx";
import s from "../components/AwinPreview.module.css";
import c from "./catalog.module.css";

const categories={"gaming-pc":"Gaming & PC","building-sets":"Building sets",tcg:"Trading cards",
  "anime-manga":"Anime & manga","toys-collectibles":"Toys & collectibles"};
const initial={q:"",merchant:"",franchise:"",universe:"",page:"1",sort:"",stock:"",saved:""};
const listKey="dealhuntify.saved";
export default function Catalog(){
  const router=useRouter();
  const [filters,set]=useState(null);
  const [saved,save]=useState([]);
  const [comparison,setComparison]=useState([]);
  const [data,show]=useState(null);
  const [error,fail]=useState(false);
  const [loading,busy]=useState(true);
  useEffect(()=>{
    try{const items=JSON.parse(localStorage.getItem(listKey));if(Array.isArray(items))save(items.filter(i=>typeof i==="string").slice(0,100))}catch{}
  },[]);
  useEffect(()=>{
    if(!router.isReady)return;
    const params=new URLSearchParams(location.search);
    set(Object.fromEntries(Object.keys(initial).map(k=>[k,params.get(k)||initial[k]])));
  },[router.isReady,router.asPath]);
  useEffect(()=>{
    if(!filters)return;
    const c=new AbortController();
    busy(true);fail(false);
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams(filters);
        if(filters.saved) params.set("ids",saved.join(",")||"none");
        const r=await fetch("/api/catalog?"+params,{signal:c.signal});
        if(!r.ok)throw Error();
        const result=await r.json();
        if(!c.signal.aborted) show(result);
      }catch{if(!c.signal.aborted)fail(true)}
      finally{if(!c.signal.aborted)busy(false)}
    },160);
    return ()=>{clearTimeout(timer);c.abort()};
  },[filters,saved]);
  function toggle(id) {
    const next=saved.includes(id)?saved.filter(v=>v!==id):[id,...saved].slice(0,100);
    save(next);
    try{localStorage.setItem(listKey,JSON.stringify(next))}catch{}
  }
  function toggleComparison(id) {
    setComparison(items=>items.includes(id)?items.filter(item=>item!==id):items.length<3?[...items,id]:items);
  }
  function filter(key,value){set(f=>({...f,[key]:value,page:"1"}))}
  function select(key,label,values){
    return <label>{label}<select value={filters[key]} onChange={e=>filter(key,e.target.value)}>
      <option value="">All</option>{Object.entries(values).map(([v,n])=><option key={v} value={v}>{n}</option>)}
    </select></label>
  }
  function move(page){set({...filters,page:String(page)});window.scrollTo(0,0)}
  const pager=data&&<div className={s.pager}>
    <button disabled={loading||data.page===1} onClick={()=>move(data.page-1)}>Previous</button>
    {data.page} / {data.pages}
    <button disabled={loading||data.page===data.pages} onClick={()=>move(data.page+1)}>Next</button>
  </div>;
  return <>
    <Head><title>Gaming, trading cards &amp; collectibles catalog | Dealhuntify</title><meta name="description" content="Search US listings for trading cards, gaming accessories, LEGO, anime figures and diecast cars across eBay and specialty stores."/><link rel="canonical" href="https://www.dealhuntify.com/catalog"/></Head>
    <Header/>
    <main className={s.root+" "+c.dark}><div className={s.wrap}>
      <h1>Shop gaming, cards &amp; collectibles</h1>
      <p>We may earn commissions from qualifying purchases. Confirm current prices and stock at the store.</p>
      {data?.fetchedAt&&<small>Merchant catalog updated {new Date(data.fetchedAt).toLocaleDateString("en-US",{timeZone:"UTC"})}</small>}
      {filters&&<>
      <div className={s.filters} style={{marginTop:22}}>
        <label>Search<input type="search" value={filters.q} placeholder="Product, brand or series" onChange={e=>filter("q",e.target.value)}/></label>
        {select("universe","Category",categories)}
        {select("franchise","Franchise",Object.fromEntries((data?.franchises||[]).map(t=>[t,t])))}
        {select("merchant","Store",data?.merchants||{})}
        <button onClick={()=>{set({...initial});router.replace("/catalog",undefined,{shallow:true})}}>Reset</button>
      </div>
      <div className={s.tabs}>
        <button aria-pressed={!!filters.saved} onClick={()=>filter("saved",filters.saved?"":"1")}>♥ Saved ({saved.length})</button>
        <button aria-pressed={!!filters.stock} onClick={()=>filter("stock",filters.stock?"":"1")}>In stock</button>
        <select style={{width:"auto"}} aria-label="Sort" value={filters.sort} onChange={e=>filter("sort",e.target.value)}>
          <option value="">Catalog order</option><option value="price">Lowest price (USD)</option><option value="discount">Largest discount</option>
        </select>
      </div>
      {comparison.length>0&&<div className={c.compareBar}>
        <span aria-live="polite">{comparison.length} / 3 selected</span>
        {comparison.length>=2&&<Link href={comparePath(comparison)}>Compare listings →</Link>}
        <button onClick={()=>setComparison([])}>Clear</button>
      </div>}
      {filters.saved&&<p>Your last 100 favorites are kept on this device.</p>}
      {error?<p role="alert">Could not load products. <button onClick={()=>set({...filters})}>Retry</button></p>:
      <><div className={s.line}><strong aria-live="polite">{loading?"Loading…":data?.total.toLocaleString("en-US")+(data?.total===1?" product":" products")}</strong>{pager}</div>
      {data?.total===0&&<p>No products match these filters.</p>}
      <section className={s.grid}>{data?.items.map(p=><article key={p.sourceId}>
        <div className={s.photo}>{p.image&&<img alt="" src={p.image} loading="lazy" referrerPolicy="no-referrer" onError={e=>e.target.hidden=true}/> }
          <button className={c.heart} aria-label={"Save "+p.title} aria-pressed={saved.includes(p.sourceId)} onClick={()=>toggle(p.sourceId)}>{saved.includes(p.sourceId)?"♥":"♡"}</button>
        </div>
        <div className={s.body}><small>{data.merchants[p.merchant]}</small><h2><Link href={listingPath(p.sourceId)}>{p.title}</Link></h2>
        <div className={s.tags}><b>{categories[p.universe]}</b>{p.franchises.map(t=><span key={t}>{t}</span>)}{p.savings>0&&<b>−{p.savings}%</b>}</div>
        <div className={s.line}><strong>{p.currency==="USD"&&p.price?"$"+p.price.toFixed(2):"Check price"}</strong>
          <a target="_blank" rel="sponsored noopener noreferrer" href={p.shop}>{p.availability==="out_of_stock"?"Out of stock":"View at store"} ↗</a></div>
        <button aria-pressed={comparison.includes(p.sourceId)} disabled={comparison.length===3&&!comparison.includes(p.sourceId)} onClick={()=>toggleComparison(p.sourceId)}>{comparison.includes(p.sourceId)?"Selected for comparison":"Compare"}</button>
        </div></article>)}</section><footer>{pager}</footer></>}
      </>}
    </div></main><Footer/></>
}
