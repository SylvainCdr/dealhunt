import Link from "next/link";
import s from "./header.module.css";
export default function Header(){
  return <header className={s.header}><div className={s.inner}>
    <Link className={s.logo} href="/"><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path fill="#c5f96a" d="M5 3h13a12 12 0 0 1 0 26H2l3-10h8l-1 3h5a6 6 0 0 0 0-12H3Z"/><circle fill="#c5f96a" cx="15" cy="15" r="3"/></svg>Dealhuntify</Link>
    <nav><Link href="/catalog">Shop</Link><Link href="/catalog?merchant=ebay">eBay</Link><Link href="/blog">Guides</Link><Link href="/catalog?saved=1">♡ Saved</Link></nav>
  </div></header>
}
