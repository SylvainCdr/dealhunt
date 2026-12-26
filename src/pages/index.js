import Head from "next/head";
import Link from "next/link";
import Header from "../components/header/header.jsx";
import Footer from "../components/footer/footer.jsx";
import { guideEntries } from "../data/buyingGuides.js";
import { shopEntries } from "../data/shop.js";
import { ProductCards } from "../components/ProductCards.jsx";
import s from "./home.module.css";

export async function getStaticProps() {
  const { browseCatalog, shopInventory } = await import("../utils/shopCatalog.js");
  const snapshot = await shopInventory();
  const sections = shopEntries.map(([slug, section]) => {
    const { items, total } = browseCatalog(snapshot, { universe: slug, stock: "1" });
    return { slug, title: section.title, total, image: items.find(p => p.image)?.image || null };
  });
  const featured = sections.flatMap(({ slug }) => {
    const { items } = browseCatalog(snapshot, { universe: slug, merchant: "ebay", stock: "1" });
    return items.slice(0, 1);
  }).slice(0, 4);
  return { props: { sections, featured, merchants: snapshot.merchants }, revalidate: 300 };
}

export default function Home({ sections, featured, merchants }) {
  return <>
    <Head>
      <title>Shop Trading Cards, LEGO & Collectibles Across US Stores | Dealhuntify</title>
      <meta name="description" content="Find Pokémon and One Piece cards, LEGO sets, anime figures, gaming gear and diecast cars from eBay and US specialty stores. Browse by series, store or price." />
      <link rel="canonical" href="https://www.dealhuntify.com/" />
      <meta property="og:title" content="Trading Cards, LEGO & Collectibles | Dealhuntify" />
      <meta property="og:description" content="Find the right set, series or model across eBay and US specialty stores." />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebSite", name: "Dealhuntify",
        url: "https://www.dealhuntify.com/", inLanguage: "en-US",
      }) }} />
    </Head>
    <Header />
    <main className={s.page}>
      <section className={s.shopHero}>
        <p>Trading cards · LEGO · Anime · Gaming · Diecast</p>
        <h1>Find the exact collectible you’re after.</h1>
        <p>Search eBay and US specialty stores by set, franchise or model. Compare listings before you buy.</p>
        <form action="/catalog">
          <input name="q" type="search" aria-label="Search products" placeholder="Try Pokémon, LEGO Star Wars or Hot Wheels" />
          <button>Search</button>
        </form>
      </section>
      <div className={s.heading}><h2>Shop by category</h2><Link href="/catalog">Browse all listings →</Link></div>
      <div className={s.groups}>{sections.map(section => <Link key={section.slug} href={"/shop/" + section.slug}>
        {section.image && <img src={section.image} alt="" loading="lazy" />}
        <strong>{section.title}</strong>
        <small>{section.total.toLocaleString("en-US")} listings</small>
      </Link>)}</div>
      {!!featured.length && <>
        <div className={s.heading}><h2>Explore eBay listings</h2><Link href="/catalog?merchant=ebay">All eBay listings →</Link></div>
        <p className={s.note}>As an eBay Partner Network Affiliate, we earn from qualifying purchases.</p>
        <ProductCards items={featured} merchants={merchants} />
      </>}
      <div className={s.heading}><h2>Buying guides</h2><Link href="/blog">All guides →</Link></div>
      <div className={s.guideLinks}>{guideEntries.map(([slug, guide]) => <Link href={"/guides/" + slug} key={slug}>
        <strong>{guide.title}</strong><span>{guide.description}</span>
      </Link>)}</div>
    </main>
    <Footer />
  </>;
}
