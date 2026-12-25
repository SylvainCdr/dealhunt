import Head from "next/head";
import Link from "next/link";
import Header from "../components/header/header.jsx";
import Footer from "../components/footer/footer.jsx";
import Newsletter from "../components/newsletter/newsletter.jsx";
import s from "./home.module.css";

const categories = [
  ["gaming-pc","Gaming & PC","Gaming Chair"],
  ["tcg","Trading cards","Elite Trainer Box"],
  ["anime-manga","Anime & manga","One Piece"],
  ["building-sets","Building sets","Magnetic Creator"],
  ["toys-collectibles","Collectibles","Porsche Carrera GT Gray"],
];
export async function getStaticProps(){
  const {inventory}=await import("../utils/inventory.js");
  const {products,fetchedAt,merchants}=await inventory();
  const pick=p=>({id:p.sourceId,title:p.title,image:p.image,merchant:merchants[p.merchant],
    price:p.currency==="USD" && p.price?"$"+p.price.toFixed(2):"Check price"});
  const groups=categories.map(([id,label,needle])=>{
    const rows=products.filter(p=>p.universe===id);
    const choice=rows.find(p=>p.image && p.availability!=="out_of_stock" && p.title.includes(needle)) || rows.find(p=>p.image && p.availability!=="out_of_stock") || rows.find(p=>p.image);
    return choice?{id,label,total:rows.length,product:pick(choice)}:null;
  }).filter(Boolean);
  const series=["Hot Wheels","Star Wars","One Piece","Pokémon","Batman","Fast & Furious","Initial D","Transformers"];
  const picks=series.map(name=>{
    const rows=products.filter(p=>p.franchises.includes(name)&&p.image&&p.availability!=="out_of_stock");
    const chosen=rows[Math.floor(Date.now()/86400000)%rows.length];
    return chosen?{...pick(chosen),name}:null;
  }).filter(Boolean);
  const hero=products.find(p=>p.sourceId==="awin:87779:45084604513")||products.find(p=>p.image);
  return {props:{groups,picks,hero:pick(hero),count:products.length},revalidate:3600};
}
export default function Home({groups,picks,hero,count}){
  return <>
    <Head><title>Dealhuntify — Gaming gear, trading cards & collectibles</title>
      <meta name="description" content="Browse gaming gear, building sets, trading cards, anime figures and collectibles by franchise or store. Save your favorites on this device."/>
      <link rel="canonical" href="https://www.dealhuntify.com/"/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"WebSite",name:"Dealhuntify",url:"https://www.dealhuntify.com/"})}}/>
    </Head>
    <Header/>
    <main className={s.page}>
      <section className={s.hero}>
        <div className={s.copy}>
          <div className={s.eyebrow}>US CATALOG &nbsp; / &nbsp; {count.toLocaleString("en-US")} PRODUCTS</div>
          <h1>Hunt smarter.<br/><em>Collect more.</em></h1>
          <p>Find your next collectible, from the gaming desk to the display shelf.</p>
          <form action="/catalog"><input name="q" aria-label="Search catalog" placeholder="Search products or franchises…"/><button>Search ↗</button></form>
        </div>
        <Link href={"/catalog?q="+encodeURIComponent(hero.title.slice(0,27))} className={s.feature}>
          <b>IN THE SPOTLIGHT</b><img src={hero.image} alt={hero.title} fetchPriority="high"/>
          <span>{hero.title.split(" ").slice(0,7).join(" ")} ↗</span>
        </Link>
      </section>
      <div className={s.heading}><h2>Shop by category</h2><Link href="/catalog">See all →</Link></div>
      <div className={s.groups}>{groups.map(g=><Link key={g.id} href={"/catalog?universe="+g.id}>
        <img src={g.product.image} alt=""/><strong>{g.label}</strong><small>{g.total.toLocaleString("en-US")} items</small>
      </Link>)}</div>
      <div className={s.heading}><h2>Franchise picks</h2></div>
      <p className={s.note}>We may earn a commission on qualifying purchases. Check the store for current prices and stock.</p>
      <div className={s.picks}>{picks.map(p=><article key={p.name}>
        <Link href={"/catalog?franchise="+encodeURIComponent(p.name)}>{p.name} →</Link>
        <a href={"/api/visit?id="+encodeURIComponent(p.id)} rel="sponsored noreferrer" target="_blank">
          <img loading="lazy" src={p.image} alt=""/><small>{p.merchant}</small><strong>{p.title}</strong><b>{p.price} ↗</b>
        </a></article>)}</div>
      <Newsletter/>
    </main><Footer/>
  </>
}
