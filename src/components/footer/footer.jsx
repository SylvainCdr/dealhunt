import styles from "./footer.module.css";
import Link from "next/link";
import { shopEntries } from "../../data/shop.js";

export default function Footer() {
  return <footer className={styles.footer}>
    <div className={styles.inner}>
      <div className={styles.col}>
        <h4 className={styles.colTitle}>Dealhuntify</h4>
        <p className={styles.colText}>Find cards, collectibles and gaming gear across US stores.</p>
      </div>
      <div className={styles.col}>
        <h4 className={styles.colTitle}>Shop</h4>
        <ul className={styles.colList}>{shopEntries.map(([slug, section]) =>
          <li key={slug}><Link href={"/shop/" + slug}>{section.title}</Link></li>)}</ul>
      </div>
      <div className={styles.col}>
        <h4 className={styles.colTitle}>Explore</h4>
        <ul className={styles.colList}>
          <li><Link href="/catalog">All listings</Link></li>
          <li><Link href="/catalog?merchant=ebay">eBay listings</Link></li>
          <li><Link href="/blog">Buying guides</Link></li>
          <li><Link href="/catalog?saved=1">Saved products</Link></li>
        </ul>
      </div>
      <div className={styles.col}>
        <h4 className={styles.colTitle}>About</h4>
        <ul className={styles.colList}>
          <li><Link href="/privacy">Privacy policy</Link></li>
          <li><Link href="/disclaimer">Affiliate disclosure</Link></li>
        </ul>
      </div>
    </div>
    <div className={styles.bottom}>
      <p>© {new Date().getFullYear()} Dealhuntify</p>
      <p className={styles.disclaimer}>We may earn a commission on qualifying purchases.</p>
    </div>
  </footer>;
}
