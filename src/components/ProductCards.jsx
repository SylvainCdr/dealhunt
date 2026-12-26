import styles from "../pages/home.module.css";

const formatUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function ProductCards({ items, merchants }) {
  return <div className={styles.picks}>{items.map(item => <article key={item.sourceId}>
    <a href={item.shop} rel="sponsored noopener noreferrer" target="_blank">
      {item.image && <img src={item.image} alt="" loading="lazy" />}
      <small>{merchants[item.merchant]}</small>
      <strong>{item.title}</strong>
      <b>{item.currency === "USD" && item.price > 0 ? formatUsd.format(item.price) : "Check price"} ↗</b>
    </a>
  </article>)}</div>;
}
