import Head from "next/head";
import Link from "next/link";
import Header from "../components/header/header.jsx";
import Footer from "../components/footer/footer.jsx";
import { availabilityText, priceText, listingPath } from "../utils/listingLinks.js";
import s from "./home.module.css";

export async function getServerSideProps({ query, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  const ids = typeof query.ids === "string" && query.ids.length <= 603
    ? [...new Set(query.ids.split(",").filter(Boolean))].slice(0, 3) : [];
  if (!ids.length) return { props: { items: [], merchants: {}, missing: 0 } };
  const { browseCatalog, shopInventory } = await import("../utils/shopCatalog.js");
  const { items, merchants } = browseCatalog(await shopInventory(), { ids: ids.join(",") });
  const byId = new Map(items.map(item => [item.sourceId, item]));
  return { props: { items: ids.map(id => byId.get(id)).filter(Boolean), merchants, missing: ids.length - items.length } };
}

export default function Compare({ items, merchants, missing }) {
  return <>
    <Head>
      <title>Compare listings | Dealhuntify</title>
      <meta name="robots" content="noindex,follow" />
    </Head>
    <Header />
    <main className={s.page}>
      <div className={s.heading}><h1>Compare listings</h1><Link href="/catalog">Back to shop →</Link></div>
      <p className={s.note}>Confirm the edition, condition, delivery cost and price with each seller. We may earn a commission on qualifying purchases.</p>
      {missing > 0 && <p role="status">{missing} {missing === 1 ? "listing is" : "listings are"} no longer in the catalog.</p>}
      {items.length > 0 ? <div className={s.compareTable} tabIndex={0} role="region" aria-label="Listing comparison">
        <table>
          <thead><tr><th scope="col">Listing</th>{items.map(item => <th scope="col" key={item.sourceId}>
            {item.image && <img src={item.image} alt="" />}
            <Link href={listingPath(item.sourceId)}>{item.title}</Link>
          </th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Seller</th>{items.map(item => <td key={item.sourceId}>{merchants[item.merchant]}</td>)}</tr>
            <tr><th scope="row">Listed price</th>{items.map(item => <td key={item.sourceId}>{priceText(item)}</td>)}</tr>
            <tr><th scope="row">Availability</th>{items.map(item => <td key={item.sourceId}>{availabilityText(item)}</td>)}</tr>
            <tr><th scope="row">Brand</th>{items.map(item => <td key={item.sourceId}>{item.brand || "—"}</td>)}</tr>
            <tr><th scope="row">Series</th>{items.map(item => <td key={item.sourceId}>{item.franchises.join(", ") || "—"}</td>)}</tr>
            <tr><th scope="row">Store link</th>{items.map(item => <td key={item.sourceId}>
              <a href={item.shop} rel="sponsored noopener noreferrer" target="_blank">View at {merchants[item.merchant]} ↗</a>
            </td>)}</tr>
          </tbody>
        </table>
      </div> : <p>Select up to three products using the Compare buttons in the catalog.</p>}
    </main>
    <Footer />
  </>;
}

