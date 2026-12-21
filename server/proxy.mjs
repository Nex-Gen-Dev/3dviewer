const O=/^https:\/\/([a-z0-9-]*gendev[a-z0-9-]*\.jtechforums\.com|nex-gen-dev\.github\.io)$/;
export default{async fetch(r){
const o=r.headers.get('origin')||'',h={'access-control-allow-origin':o,'access-control-allow-headers':'content-type,authorization','cache-control':'no-store',vary:'origin'},no=s=>new Response(null,{status:s,headers:h});
if(!O.test(o))return new Response(null,{status:403});
if(r.method!='POST')return no(204);
const b=await r.text();
if(b.length>6000)return no(413);
const u=process.env.DATABASE_URL;
const x=await fetch('https://'+new URL(u).hostname.replace(/^[^.]+\./,'api.')+'/sql',{method:'POST',headers:{'Neon-Connection-String':u},body:JSON.stringify({query:'select api($1,$2,$3,$4) j',params:[new URL(r.url).pathname,b,r.headers.get('authorization')||'',r.headers.get('x-forwarded-for')||'']})});
if(!x.ok)return no(500);
let j=(await x.json()).rows[0].j;
if(typeof j=='string')j=JSON.parse(j);
return new Response(JSON.stringify(j.body),{status:j.status,headers:h})}}
