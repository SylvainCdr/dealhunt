import Head from "next/head";
import Link from "next/link";
import Header from "../../components/header/header.jsx";
import Footer from "../../components/footer/footer.jsx";
import { ProductCards } from "../../components/ProductCards.jsx";
import { shopSections } from "../../data/shop.js";
import { availabilityText, listingPath, priceText } from "../../utils/listingLinks.js";
import s from "../home.module.css";

export async function getServerSideProps({ params, res }) {
  const id = params.id;
  if (typeof id !== "string" || id.length > 200) return { notFound: true };
  const { browseCatalog, shopInventory } = await import("../../utils/shopCatalog.js");
  const snapshot = await shopInventory();
  const { items, merchants } = browseCatalog(snapshot, { ids: id });
  const item = items.find(row => row.sourceId === id);
  if (!item) return { notFound: true };
  const related = browseCatalog({
    ...snapshot,
    products: snapshot.products.filter(row => row.sourceId !== id &&
      row.universe === item.universe && (item.franchises.length
        ? row.franchises.some(name => item.franchises.includes(name))
        : row.brand && row.brand === item.brand)),
  }, { stock: "1" }).items.slice(0, 4);
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=300");
  return { props: { item, related, merchants } };
}

export default function Listing({ item, related, merchants }) {
  const section = shopSections[item.universe];
  const seller = merchants[item.merchant];
  const catalog = "/catalog?" + new URLSearchParams({ universe: item.universe,
    ...(item.franchises[0] ? { franchise: item.franchises[0] } : {}) });
  const url = "https://www.dealhuntify.com" + listingPath(item.sourceId);
  return <>
    <Head>
      <title>{item.title} | Dealhuntify</title>
      <meta name="robots" content="noindex,follow" />
      <link rel="canonical" href={url} />
    </Head>
    <Header />
    <main className={s.page}>
      <p className={s.crumb}><Link href="/catalog">Shop</Link>{section && <> / <Link href={"/shop/" + item.universe}>{section.title}</Link></>}</p>
      <section className={s.listing}>
        {item.image && <img src={item.image} alt={item.title} />}
        <div>
          <p className={s.note}>{seller}</p>
          <h1>{item.title}</h1>
          <p className={s.listPrice}>{priceText(item)}</p>
          <p>{availabilityText(item)}</p>
          {item.brand && <p>Brand {item.brand}</p>}
          {item.franchises.length > 0 && <p>Series {item.franchises.join(", ")}</p>}
          <div className={s.sectionLinks}>
            <a href={item.shop} rel="sponsored noopener noreferrer" target="_blank">View at {seller} ↗</a>
            <Link href={catalog}>Find similar listings</Link>
          </div>
          <p className={s.note}>We may earn a commission on qualifying purchases. Confirm the price, delivery cost and availability with the seller.</p>
        </div>
      </section>
      {related.length > 0 && <>
        <div className={s.heading}><h2>More from this brand or series</h2><Link href={catalog}>Browse related listings →</Link></div>
        <ProductCards items={related} merchants={merchants} />
      </>}
    </main>
    <Footer />
  </>;
}

