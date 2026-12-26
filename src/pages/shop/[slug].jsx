import Head from "next/head";
import Link from "next/link";
import Header from "../../components/header/header.jsx";
import Footer from "../../components/footer/footer.jsx";
import { ProductCards } from "../../components/ProductCards.jsx";
import { shopEntries, shopSections, shopTopics, topicEntries } from "../../data/shop.js";
import { buyingGuides } from "../../data/buyingGuides.js";
import { collections } from "../../data/collections.js";
import s from "../home.module.css";

export function getStaticPaths() {
  return { paths: [...shopEntries, ...topicEntries].map(([slug]) => ({ params: { slug } })), fallback: false };
}

export async function getStaticProps({ params: { slug } }) {
  const { browseCatalog, shopInventory } = await import("../../utils/shopCatalog.js");
  const snapshot = await shopInventory();
  const topic = shopTopics[slug];
  const filters = { universe: topic?.parent ?? slug, q: topic?.q ?? "", stock: "1" };
  const all = browseCatalog(snapshot, filters);
  const ebay = browseCatalog(snapshot, { ...filters, merchant: "ebay" });
  const sample = new Map([...all.items.slice(0, 9), ...ebay.items.slice(0, 6)].map(item => [item.sourceId, item]));
  return { props: { slug, items: [...sample.values()].slice(0, 12), merchants: all.merchants, total: all.total }, revalidate: 300 };
}

export default function ShopSection({ slug, items, merchants, total }) {
  const topic = shopTopics[slug];
  const section = topic ? { ...topic, guides: topic.guide ? [topic.guide] : [], collections: [] } : shopSections[slug];
  const category = topic?.parent ?? slug;
  const params = new URLSearchParams({ stock: "1", universe: category });
  if (topic) params.set("q", topic.q);
  const catalog = "/catalog?" + params;
  const url = "https://www.dealhuntify.com/shop/" + slug;
  const structured = { "@context": "https://schema.org", "@type": "CollectionPage", name: section.title,
    url, description: section.description, inLanguage: "en-US" };
  return <>
    <Head>
      <title>{section.title} listings from US stores | Dealhuntify</title>
      <meta name="description" content={section.description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={section.title + " | Dealhuntify"} />
      <meta property="og:description" content={section.description} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }} />
    </Head>
    <Header />
    <main className={s.page}>
      <section className={s.shopHero}>
        <p><Link href="/">Home</Link> / {topic && <><Link href={"/shop/" + category}>{shopSections[category].title}</Link> / </>}{section.title}</p>
        <h1>{section.title}</h1>
        <p>{section.description}</p>
        <div className={s.sectionLinks}>
          <Link href={catalog}>Browse {total.toLocaleString("en-US")} listings →</Link>
          <Link href={catalog + "&merchant=ebay"}>Browse eBay listings →</Link>
        </div>
      </section>
      {!topic && <div className={s.sectionLinks} style={{ marginTop: 16 }}>
        {topicEntries.filter(([, entry]) => entry.parent === slug).map(([key, entry]) =>
          <Link href={"/shop/" + key} key={key}>{entry.title} →</Link>)}
      </div>}
      <div className={s.heading}><h2>In-stock listings</h2></div>
      <p className={s.note}>We earn from qualifying affiliate purchases. Check the seller for the current price, shipping and availability.</p>
      {items.length ? <ProductCards items={items} merchants={merchants} /> : <p>No matching products are currently available.</p>}
      {(section.guides.length > 0 || section.collections.length > 0) && <div className={s.heading}><h2>Buying advice and collections</h2></div>}
      <div className={s.guideLinks}>
        {section.guides.map(key => <Link key={key} href={"/guides/" + key}>{buyingGuides[key].title} →</Link>)}
        {section.collections.map(key => <Link key={key} href={"/collections/" + key}>{collections[key][0]} collection →</Link>)}
      </div>
    </main>
    <Footer />
  </>;
}
