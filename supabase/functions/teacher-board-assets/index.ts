const base = Deno.env.get('SUPABASE_URL')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const headers = {
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'content-type',
  'Cache-Control':'private, no-store'
};
const fail = (status:number)=>Response.json({ok:false},{status,headers});
Deno.serve(async req=>{
  if (req.method==='OPTIONS') return new Response(null,{headers});
  if (req.method!=='POST') return fail(405);
  try {
    const {book,page,t} = await req.json();
    if(typeof t!=='string'||!t||t.length>2048) return fail(401);
    if(typeof book!=='string'||!['4m','7m','8m','11','11y','12'].includes(book)||!Number.isInteger(page)||page<1||page>200) return fail(400);
    // Delegate session expiry, smartboard scope and teacher role to the existing board gate.
    const gate = await fetch(base+'/functions/v1/diji-api',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({islem:'teacherBoardPage',book:'2',page:11,t}),
      signal:AbortSignal.timeout(9000)
    });
    if(!gate.ok) return fail(gate.status===429?429:403);
    const auth=await gate.json();
    if(auth.ok===false || typeof auth.url!=='string' || !auth.url) return fail(403);
    const response=await fetch(base+'/rest/v1/teacher_board_edition_pages?select=webp&book=eq.'+book+'&page=eq.'+page,{
      headers:{apikey:service,Authorization:'Bearer '+service,Accept:'application/octet-stream'},
      signal:AbortSignal.timeout(9000)
    });
    if(!response.ok)return fail(502);
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length<64||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')return fail(404);
    return new Response(bytes,{headers:{...headers,'Content-Type':'image/webp'}});
  }catch{return fail(503);}
});

