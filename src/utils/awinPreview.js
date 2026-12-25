import fs from "node:fs";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { collect } from "./awinCatalog.js";
import { classify, universes } from "./awinClassify.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
process.chdir(root);
const dir = ".awin-preview";
const path = name => dir + "/" + name + ".json";
const read = name => JSON.parse(fs.readFileSync(path(name), "utf8"));
const save = (name, value) => fs.writeFileSync(path(name), JSON.stringify(value, null, 2), {mode:0o600});
const counts = labels => {
  const map = new Map();
  for (const label of labels) map.set(label, (map.get(label) || 0) + 1);
  return Object.fromEntries([...map].sort((a,b) => b[1]-a[1]));
};

async function run() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--offline"))
    throw Error("Seule option acceptée : --offline");
  const offline = args.includes("--offline");
  const data = offline ? read("snapshot") : await collect(
    dotenv.config({path:[".env.local",".env"],quiet:true}).parsed || {});
  const products = data.products.map(p => ({...p, ...classify(p)}));
  const distinct = new Set(products.map(p=>p.sourceId)).size;
  if (distinct !== products.length) throw Error("Identifiants dupliqués");
  if (data.feeds.some(f=>f.count !== f.expected)) throw Error("Volume différent du manifeste Awin");
  const summary = {
    mode:"local-only", fetchedAt:data.fetchedAt, rows:products.length, distinct,
    feeds:data.feeds.map(f=>({...f, universes:counts(products.filter(p=>p.merchant===f.merchant).map(p=>p.universe))})),
    universes:{...Object.fromEntries(universes.map(u=>[u,0])),...counts(products.map(p=>p.universe))},
    evidence:counts(products.map(p=>p.evidence)),
    currencies:counts(products.map(p=>p.currency || "unknown")),
    missingPrice:products.filter(p=>!p.price).length,
    missingTrackingLink:products.filter(p=>!p.hasTrackingLink).length,
    withFranchise:products.filter(p=>p.franchises.length).length,
    franchises:counts(products.flatMap(p=>p.franchises)),
  };
  fs.mkdirSync(dir,{recursive:true});
  if (!offline) save("snapshot",data);
  save("products",products);
  save("summary",summary);
  console.log(JSON.stringify({...summary,feeds:undefined},null,2));
}
run().catch(e=>{
  console.error("Simulation Awin interrompue :", e.message);
  process.exitCode = 1;
});
