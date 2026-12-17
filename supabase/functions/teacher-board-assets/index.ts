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
    const {book,page,t,kind} = await req.json();
    if(typeof t!=='string'||!t||t.length>2048) return fail(401);
    const audio = kind==='audio';
    const books = ['4m','7m','8m','11','11y','12','8bk'];
    const limit=audio ? (book==='4'?67:book==='7'?47:book==='8bk'?54:0) : books.includes(book)?200:0;
    if(typeof book!=='string'||!Number.isInteger(page)||page<1||page>limit) return fail(400);
    // Delegate session expiry, smartboard scope and teacher role to the existing board gate.
    const gate = await fetch(base+'/functions/v1/diji-api',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({islem:'teacherBoardPage',book:'2',page:11,t}),
      signal:AbortSignal.timeout(9000)
    });
    if(!gate.ok) return fail(gate.status===429?429:403);
    const auth=await gate.json();
    if(auth.ok===false || typeof auth.url!=='string' || !auth.url) return fail(403);
    const table=audio?'teacher_board_edition_audio':'teacher_board_edition_pages';
    const field=audio?'mp3':'webp';
    const column=audio?'track':'page';
    const response=await fetch(base+'/rest/v1/'+table+'?select='+field+'&book=eq.'+book+'&'+column+'=eq.'+page,{
      headers:{apikey:service,Authorization:'Bearer '+service,Accept:'application/json'},
      signal:AbortSignal.timeout(9000)
    });
    if(!response.ok){
      console.error('Edition page database read failed', {book,page,status:response.status});
      return fail(502);
    }
    // The Data API serializes bytea as a PostgreSQL hex string in a JSON row.
    const rows=await response.json();
    if(!Array.isArray(rows))return fail(502);
    if(rows.length===0)return fail(404);
    const encoded=rows[0]?.[field];
    if(typeof encoded!=='string'||!encoded.startsWith('\\x'))return fail(502);
    const hex=encoded.slice(2);
    if(hex.length<128||hex.length%2||!(audio?/^(?:494433|ff[e-f])[0-9a-f]*$/i:/^52494646[0-9a-f]{8}57454250[0-9a-f]*$/i).test(hex))return fail(502);
    const bytes=new Uint8Array(hex.length/2);
    for(let index=0;index<bytes.length;index++) bytes[index]=Number.parseInt(hex.slice(index*2,index*2+2),16);
    return new Response(bytes,{headers:{...headers,'Content-Type':audio?'audio/mpeg':'image/webp'}});
  }catch{return fail(503);}
});
