import {useEffect,useState} from "react";
import Head from "next/head";
import Header from "../components/header/header.jsx";
import Footer from "../components/footer/footer.jsx";
import s from "../components/AwinPreview.module.css";

const categories={"gaming-pc":"Gaming & PC","building-sets":"Building sets",tcg:"Trading cards",
  "anime-manga":"Anime & manga","toys-collectibles":"Toys & collectibles"};
const initial={q:"",merchant:"",franchise:"",universe:"",page:1};
export default function Catalog(){
  const [filters,set]=useState(initial);
  const [data,show]=useState(null);
  const [error,fail]=useState(false);
  const [loading,busy]=useState(true);
  useEffect(()=>{
    const c=new AbortController();
    busy(true);fail(false);
    const timer=setTimeout(async()=>{
      try{
        const r=await fetch("/api/catalog?"+new URLSearchParams(filters),{signal:c.signal});
        if(!r.ok)throw Error();
        const result=await r.json();
        if(!c.signal.aborted) show(result);
      }catch{if(!c.signal.aborted)fail(true)}
      finally{if(!c.signal.aborted)busy(false)}
    },160);
    return ()=>{clearTimeout(timer);c.abort()};
  },[filters]);
  function filter(key,value){set(f=>({...f,[key]:value,page:1}))}
  function select(key,label,values){
    return <label>{label}<select value={filters[key]} onChange={e=>filter(key,e.target.value)}>
      <option value="">All</option>{Object.entries(values).map(([v,n])=><option key={v} value={v}>{n}</option>)}
    </select></label>
  }
  function move(page){set({...filters,page});window.scrollTo(0,0)}
  const pager=data&&<div className={s.pager}>
    <button disabled={loading||data.page===1} onClick={()=>move(data.page-1)}>Previous</button>
    {data.page} / {data.pages}
    <button disabled={loading||data.page===data.pages} onClick={()=>move(data.page+1)}>Next</button>
  </div>;
  return <>
    <Head><title>Gaming, toys &amp; collectibles | Dealhuntify</title><link rel="canonical" href="https://www.dealhuntify.com/catalog"/></Head>
    <Header/>
    <main className={s.root}><div className={s.wrap}>
      <h1>Collector’s catalog</h1>
      <p>Explore gaming gear, building sets, trading cards, anime and collectibles.</p>
      {data&&<p>Prices checked {new Date(data.fetchedAt).toLocaleDateString("en-US",{timeZone:"UTC"})}. Confirm price and availability with the store.</p>}
      <div className={s.filters} style={{marginTop:22}}>
        <label>Search<input type="search" value={filters.q} placeholder="Product, brand or series" onChange={e=>filter("q",e.target.value)}/></label>
        {select("universe","Category",categories)}
        {select("franchise","Franchise",Object.fromEntries((data?.franchises||[]).map(t=>[t,t])))}
        {select("merchant","Store",data?.merchants||{})}
        <button onClick={()=>set({...initial})}>Reset</button>
      </div>
      {error?<p role="alert">Could not load products. <button onClick={()=>set({...filters})}>Retry</button></p>:
      <><div className={s.line}><strong aria-live="polite">{loading?"Loading…":data?.total.toLocaleString("en-US")+" products"}</strong>{pager}</div>
      {data?.total===0&&<p>No products match these filters.</p>}
      <section className={s.grid}>{data?.items.map((p,i)=><article key={p.shop+i}>
        <div className={s.photo}><img alt="" src={p.image} loading="lazy" referrerPolicy="no-referrer" onError={e=>e.target.hidden=true}/></div>
        <div className={s.body}><small>{data.merchants[p.merchant]}</small><h2>{p.title}</h2>
        <div className={s.tags}><b>{categories[p.universe]}</b>{p.franchises.map(t=><span key={t}>{t}</span>)}</div>
        <div className={s.line}><strong>{p.currency==="USD"&&p.price?"$"+p.price.toFixed(2):"Check price"}</strong>
          <a style={{color:"#304db5",fontWeight:700}} target="_blank" rel="noopener noreferrer" href={p.shop}>View at store ↗</a></div>
        </div></article>)}</section><footer>{pager}</footer></>}
    </div></main><Footer/></>
}
