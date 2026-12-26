import Link from "next/link";
import { listingPath } from "../utils/listingLinks.js";
import styles from "../pages/home.module.css";

const formatUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function ProductCards({ items, merchants }) {
  return <div className={styles.picks}>{items.map(item => <article key={item.sourceId}>
    <Link href={listingPath(item.sourceId)} prefetch={false} className={styles.cardDetails}>
      {item.image && <img src={item.image} alt="" loading="lazy" />}
      <small>{merchants[item.merchant]}</small>
      <strong>{item.title}</strong>
      <b>{item.currency === "USD" && item.price > 0 ? formatUsd.format(item.price) : "Check price"} ↗</b>
    </Link>
    <a className={styles.cardSeller} href={item.shop} rel="sponsored noopener noreferrer" target="_blank">View at seller ↗</a>
  </article>)}</div>;
}
