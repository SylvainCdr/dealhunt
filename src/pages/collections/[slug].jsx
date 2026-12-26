import Head from "next/head";
import Link from "next/link";
import { guideEntries } from "../../data/buyingGuides.js";
import {collections} from "../../data/collections.js";
import Header from "../../components/header/header.jsx";
import Footer from "../../components/footer/footer.jsx";
import s from "../home.module.css";

export function getStaticPaths(){
  return {paths:Object.keys(collections).map(slug=>({params:{slug}})),fallback:false};
}
export async function getStaticProps({params:{slug}}){
  const [name,guide]=collections[slug];
  const {inventory}=await import("../../utils/inventory.js");
  const {products,merchants,fetchedAt}=await inventory();
  const matches=products.filter(p=>p.franchises.includes(name));
  const rows=matches.filter(p=>p.availability!=="out_of_stock").slice(0,12)
    .map(p=>({title:p.title,image:p.image,merchant:merchants[p.merchant],id:p.sourceId,
      price:p.currency==="USD"&&p.price?"$"+p.price.toFixed(2):"Check price"}));
  return {props:{slug,name,guide,rows,fetchedAt,total:matches.length},revalidate:3600};
}
export default function Series({slug,name,guide,rows,total,fetchedAt}){
  const url="https://www.dealhuntify.com/collections/"+slug;
  const meta={"@context":"https://schema.org","@type":"CollectionPage",name,url,
    mainEntity:{"@type":"ItemList",itemListElement:rows.map((p,i)=>({"@type":"ListItem",position:i+1,name:p.title}))}};
  return <>
    <Head><title>{name} collectibles & buying tips | Dealhuntify</title><link rel="canonical" href={url}/>
      <meta name="description" content={guide}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(meta).replaceAll("<","\\u003c")}}/></Head>
    <Header/><main className={s.page}>
      <Link href="/catalog">← All products</Link>
      <div className={s.heading}><h1>{name} collectibles</h1></div>
      <p className={s.note} style={{fontSize:17,maxWidth:760}}>{guide}</p>
      {guideEntries.filter(([,entry])=>entry.collection===slug).map(([key,entry])=>
        <p key={key}><Link href={"/guides/"+key}>{entry.title} →</Link></p>)}
      <div className={s.heading}><h2>Selected products</h2><Link href={"/catalog?franchise="+encodeURIComponent(name)}>Browse all {total} →</Link></div>
      <p className={s.note}>Updated {fetchedAt.slice(0,10)}. Check the store for prices and stock. We may earn a commission on qualifying purchases.</p>
      {!rows.length&&<p>No current listings. Please check back after the next update.</p>}
      <div className={s.picks}>{rows.map(p=><article key={p.id}><a href={"/api/visit?id="+encodeURIComponent(p.id)} rel="sponsored noreferrer" target="_blank">
        <img src={p.image} alt="" loading="lazy"/><small>{p.merchant}</small><strong>{p.title}</strong><b>{p.price} ↗</b>
      </a></article>)}</div>
    </main><Footer/>
  </>
}
