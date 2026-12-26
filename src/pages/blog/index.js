// pages/blog/index.js — Blog listing page (SEO hub)
import Head from "next/head";
import Link from "next/link";
import Header from "../../components/header/header.jsx";
import Footer from "../../components/footer/footer.jsx";
import { getAllArticles } from "../../data/articles.js";
import { guideEntries } from "../../data/buyingGuides.js";
import styles from "./blog.module.css";

export async function getStaticProps() {
  const articles = getAllArticles();
  return { props: { articles } };
}

export default function BlogIndex({ articles }) {
  return (
    <>
      <Head>
        <title>US Buying Guides for Gaming, Toys & Collectibles | Dealhuntify</title>
        <meta
          name="description"
          content="US buying guides for Pokémon, LEGO, One Piece, diecast cars and gaming gear, with details to check before you shop."
        />
        <link rel="canonical" href="https://www.dealhuntify.com/blog" />
      </Head>

      <Header />

      <main className={styles.main}>
        <section className={styles.hero}>
          <h1>Buying Guides & Deal Tips</h1>
          <p>What to compare before buying gaming gear, trading cards and collectibles.</p>
        </section>

        <section className={styles.grid} aria-label="US buying guides">
          {guideEntries.map(([slug, guide]) => (
            <Link key={slug} href={`/guides/${slug}`} className={styles.card}>
              <div className={styles.cardContent}>
                <h2 className={styles.cardTitle}>{guide.title}</h2>
                <p className={styles.cardDesc}>{guide.description}</p>
              </div>
            </Link>
          ))}
        </section>
        <section className={styles.grid} aria-label="More articles">
          {articles.map((article) => (
            <Link
              key={article.slug}
              href={`/blog/${article.slug}`}
              className={styles.card}
            >
              <div className={styles.cardImage}>
                <img src={article.image} alt={article.title} loading="lazy" />
              </div>
              <div className={styles.cardContent}>
                <span className={styles.cardCategory}>{article.category}</span>
                <h2 className={styles.cardTitle}>{article.title}</h2>
                <p className={styles.cardDesc}>{article.description}</p>
                <span className={styles.cardDate}>{article.date}</span>
              </div>
            </Link>
          ))}
        </section>
      </main>

      <Footer />
    </>
  );
}
