import mongoose from "mongoose";
import {connectDB} from "../../../utils/database.js";
import {inventory} from "../../../utils/inventory.js";
import fs from "node:fs";
import path from "node:path";
import { universes } from "../../../utils/awinClassify.js";

const dir = path.join(process.cwd(), ".awin-preview");
const overrides = path.join(dir, "corrections.json");
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
let cache;

function catalog() {
  const file = path.join(dir, "products.json");
  const stamp = fs.statSync(file).mtimeMs;
  if (cache?.stamp !== stamp) {
    const products = read(file);
    const { feeds, fetchedAt } = read(path.join(dir, "summary.json"));
    cache = { stamp, products, fetchedAt, merchants: Object.fromEntries(feeds.map(f=>[f.merchant,f.name])) };
  }
  return cache;
}

const fold = s => s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const validTag = s => typeof s === "string" && s.trim().length > 0 && s.length <= 60 && !/[\p{C},]/u.test(s);

export default async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("X-Robots-Tag","noindex, nofollow");
  const local = process.env.NODE_ENV === "development";
  if (!process.env.ADMIN_SECRET?.trim() || req.headers["x-admin-secret"] !== process.env.ADMIN_SECRET?.trim())
    return res.status(401).json({error:"Secret administrateur incorrect."});
  if (!["GET","PATCH"].includes(req.method)) return res.status(405).end();
  try {
    const { products, merchants, fetchedAt } = local ? catalog() : await inventory();
    const collection = local ? null : (await connectDB(), mongoose.connection.collection("catalogReviews"));
    const edits = local ? (fs.existsSync(overrides) ? read(overrides) : {}) :
      Object.fromEntries((await collection.find({}).toArray()).map(({_id,...edit})=>[_id,edit]));
    if (req.method === "PATCH") {
      const { sourceId, universe, franchises, reset, revision } = req.body || {};
      if (!products.some(p=>p.sourceId === sourceId)) return res.status(404).json({error:"Référence inconnue."});
      if (revision !== (edits[sourceId]?.revision ?? null))
        return res.status(409).json({error:"Cette fiche a changé. Fermez-la puis actualisez la liste."});
      if (reset === true) delete edits[sourceId];
      else {
        if (!universes.includes(universe) || !Array.isArray(franchises) ||
            franchises.length > 12 || !franchises.every(validTag))
          return res.status(400).json({error:"Univers ou franchises invalides (12 maximum, 60 caractères chacune)."});
        const tags = new Map(franchises.map(t=>[fold(t.trim()),t.trim()]));
        edits[sourceId] = { universe, franchises:[...tags.values()], revision:Date.now() };
      }
      if (!local) {
        try {
          const key = {_id:sourceId,revision};
          if (reset && revision === null) return res.json({saved:true});
          const result = reset === true ? await collection.deleteOne(key) :
            await collection.replaceOne(key, edits[sourceId], {upsert:revision===null});
          if (result.deletedCount || result.matchedCount || result.upsertedCount) return res.json({saved:true});
        } catch(e) { if(e.code !== 11000) throw e; }
        return res.status(409).json({error:"Cette fiche a changé. Actualisez le catalogue."});
      }
      // Synchronous read/modify/rename keeps writes serialized in the local dev process.
      const tmp = overrides + ".tmp";
      fs.writeFileSync(tmp,JSON.stringify(edits,null,2),{mode:0o600});
      fs.renameSync(tmp,overrides);
      return res.json({saved:true});
    }
    const { q="", universe="", franchise="", merchant="", status="", page="1" } = req.query;
    if (![q,universe,franchise,merchant,status,page].every(x=>typeof x==="string"))
      return res.status(400).json({error:"Filtre invalide."});
    const search = fold(q.trim());
    const tags = new Set();
    let corrected = 0, inferred = 0;
    const matches = [];
    for (const p of products) {
      const edit = edits[p.sourceId];
      const u = edit?.universe ?? p.universe;
      const labels = edit?.franchises ?? p.franchises;
      [...labels,...p.franchises].forEach(t=>tags.add(t));
      if (edit) corrected++;
      const review = !edit && ["merchant","unknown"].includes(p.evidence);
      if (review) inferred++;
      if ((merchant && p.merchant !== merchant) || (universe && universe !== u) ||
          (franchise && !labels.includes(franchise)) ||
          (status==="untagged" && labels.length) || (status==="edited" && !edit) ||
          (status==="review" && !review) ||
          (search && !fold([p.title,p.brand,p.sourceId,...labels].join(" ")).includes(search))) continue;
      matches.push({sourceId:p.sourceId,title:p.title,merchant:p.merchant,brand:p.brand,
        price:p.price,currency:p.currency,image:p.image,universe:u,franchises:labels,
        review,revision:edit?.revision ?? null,automatic:{universe:p.universe,franchises:p.franchises}});
    }
    const size = 36;
    const pages = Math.max(1,Math.ceil(matches.length/size));
    const current = Math.min(pages,Math.max(1,parseInt(page,10)||1));
    return res.json({items:matches.slice((current-1)*size,current*size),page:current,pages,
      total:products.length,found:matches.length,corrected,inferred,merchants,fetchedAt,
      franchises:[...tags].sort((a,b)=>a.localeCompare(b))});
  } catch {
    return res.status(500).json({error:"Catalogue privé indisponible. Vérifiez le stockage des corrections."});
  }
}
