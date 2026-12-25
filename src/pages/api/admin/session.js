export default function session(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  if(req.method!=="POST") return res.status(405).end();
  const key=process.env.ADMIN_SECRET?.trim();
  if(!key || req.headers["x-admin-secret"]!==key) return res.status(401).end();
  return res.status(204).end();
}
