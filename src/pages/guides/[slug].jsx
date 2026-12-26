import Head from "next/head";
import Link from "next/link";
import Header from "../../components/header/header.jsx";
import Footer from "../../components/footer/footer.jsx";
import { topicEntries } from "../../data/shop.js";
import { buyingGuides, guideEntries } from "../../data/buyingGuides.js";
import styles from "../blog/blog.module.css";

const origin = "https://www.dealhuntify.com";
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const normalize = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const nonPhysical = /\b(?:digital|online code|code card|empty box|box break|proxy|replica cards?)\b/i;

function matchesGuide(guide, title, franchises = []) {
  const name = normalize(title).replace(/\b1\/(?=\d)/g, "1:");
  return !nonPhysical.test(title) &&
    guide.terms.some(term => name.includes(term)) &&
    (!guide.topic || name.includes(normalize(guide.topic)) || franchises.includes(guide.topic));
}

export function getStaticPaths() {
  return { paths: guideEntries.map(([slug]) => ({ params: { slug } })), fallback: false };
}

export async function getStaticProps({ params: { slug } }) {
  const guide = buyingGuides[slug];
  if (!guide) return { notFound: true };

  const { inventory } = await import("../../utils/inventory.js");
  const { validTracking } = await import("../../utils/awinTracking.js");
  const { products, merchants, fetchedAt } = await inventory();
  const now = Date.now();
  const awin = now - Date.parse(fetchedAt) < 3 * 86400000
    ? products.filter(p => p.tracked && validTracking(p) &&
        ["in_stock", "1"].includes(p.availability) && (!guide.merchant || guide.merchant === p.merchant) &&
        matchesGuide(guide, p.title, p.franchises))
      .map(p => ({
        title: p.title,
        price: p.currency === "USD" && p.price > 0
          ? (p.savings && (!p.expires || now < p.expires) ? p.salePrice : p.price) : null,
        merchant: merchants[p.merchant],
        href: "/api/visit?id=" + encodeURIComponent(p.sourceId),
      }))
      .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)).slice(0, 5)
    : [];

  let ebay = [];
  if (guide.ebayQuery && process.env.MONGODB_URI && process.env.NODE_ENV !== "development") {
    try {
      const { connectDB } = await import("../../utils/database.js");
      const { default: Deal } = await import("../../models/Deal.js");
      await connectDB();
      const deals = await Deal.find({
        source: "ebay", active: true, currency: "USD",
        category: guide.merchant === "101221" ? "gaming" : "toys",
        updatedAt: { $gte: new Date(now - 3 * 86400000) },
      }).select("title price affiliateUrl").sort({ updatedAt: -1, _id: -1 }).lean();
      ebay = deals.filter(d => matchesGuide(guide, d.title) && Number.isFinite(d.price) && d.price > 0 &&
          /^https:\/\/www\.ebay\.com\//.test(d.affiliateUrl) &&
          new URL(d.affiliateUrl).searchParams.get("campid") === process.env.EBAY_CAMPAIGN_ID?.trim())
        .sort((a, b) => a.price - b.price).slice(0, 5)
        .map(d => ({ title: d.title, price: d.price, merchant: "eBay", href: "/api/go/" + d._id }));
    } catch {
      console.warn("Buying guide: eBay offers unavailable");
    }
  }

  return { props: { slug, offers: [...awin, ...ebay] }, revalidate: 3600 };
}

export default function BuyingGuide({ slug, offers }) {
  const guide = buyingGuides[slug];
  const url = origin + "/guides/" + slug;
  const structured = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    inLanguage: "en-US",
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Dealhuntify", url: origin },
  };

  return <>
    <Head>
      <title>{guide.title} | Dealhuntify</title>
      <meta name="description" content={guide.description} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="article" />
      <meta property="og:title" content={guide.title} />
      <meta property="og:description" content={guide.description} />
      <meta property="og:url" content={url} />
      <meta property="og:locale" content="en_US" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replaceAll("<", "\\u003c") }} />
    </Head>
    <Header />
    <main className={styles.main}>
      <article className={styles.article}>
        <Link href="/blog">All buying guides</Link>
        <div className={styles.articleHeader}>
          <h1 className={styles.articleTitle}>{guide.title}</h1>
          <p>{guide.intro}</p>
        </div>
        <div className={styles.articleBody}>
          <h2>What to check before you buy</h2>
          {guide.checks.map(([heading, detail]) => <section key={heading}>
            <h3>{heading}</h3>
            <p>{detail}</p>
          </section>)}
          <h2>Current US listings</h2>
          <p>As an eBay Partner Network Affiliate, we earn from qualifying purchases. We may also earn a commission through other affiliate links. Check the seller for the current price, shipping and availability.</p>
          {offers.length ? <ul>
            {offers.map(offer => <li key={offer.href}>
              <a href={offer.href} rel="sponsored noopener noreferrer" target="_blank">{offer.title}</a>
              {" · "}{offer.merchant}{" · "}{offer.price == null ? "Check price on site" : usd.format(offer.price)}
            </li>)}
          </ul> : <p>No matching listings are available right now.</p>}
          <p>
            {guide.collection && <Link href={"/collections/" + guide.collection}>Browse the collection</Link>}
            {guide.collection && guide.ebayQuery && " · "}
            {guide.ebayQuery && <Link href="/catalog?merchant=ebay&stock=1">Browse eBay offers</Link>}
          </p>
          {topicEntries.filter(([, topic]) => topic.guide === slug).map(([key, topic]) =>
            <p key={key}><Link href={"/shop/" + key}>Shop {topic.title} →</Link></p>)}
          <h2>Related buying guides</h2>
          <ul>{guideEntries.filter(([key]) => key !== slug).map(([key, related]) =>
            <li key={key}><Link href={"/guides/" + key}>{related.title}</Link></li>)}</ul>
        </div>
      </article>
    </main>
    <Footer />
  </>;
}

