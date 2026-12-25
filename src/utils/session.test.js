import test from "node:test";
import assert from "node:assert/strict";
import session from "../pages/api/admin/session.js";
test("reject empty credentials and tolerate deployment whitespace",()=>{
 const before=process.env.ADMIN_SECRET;
 try {
   const res={setHeader(){},status(code){return {end:()=>code}}};
   const login=key=>session({method:"POST",headers:{"x-admin-secret":key}},res);
   process.env.ADMIN_SECRET="  ";
   assert.equal(login(""),401);
   process.env.ADMIN_SECRET="sample\r\n";
   assert.equal(login("sample"),204);
   assert.equal(login("bad"),401);
 }finally{if(before===undefined)delete process.env.ADMIN_SECRET;else process.env.ADMIN_SECRET=before}
});
