import test from 'node:test';import assert from 'node:assert/strict';
import {renderRichDocument,validateAtlas,inspectRichSelection} from '../ingilizce/exam-rich-ui.mjs';
import {buildRichDocx} from '../ingilizce/exam-rich-word.mjs';
const distribution=Object.fromEntries(Array.from({length:5},(_,i)=>['ENG.5.1.R'+(i+1),1]));
const bank={term:1,exam:2,scenarios:{5:{1:distribution}},groups:Object.keys(distribution).map((code,i)=>({id:'fixture-'+i,grade:5,code,version:'A',level:'Orta',points:20,title:'Fixture title',kind:'read',source:{type:'text',text:'Fixture <script>alert(1)</script>'},items:Array.from({length:4},()=>({prompt:'Fixture question',answer:'KEY_SECRET',points:5}))}))};
const selection={grade:5,exam:2,scenario:1,version:'A',level:'Orta',distribution};
test('student renderer escapes text and never emits key answers',()=>{
 const h=renderRichDocument(bank,selection,{school:'<img onerror=alert(1)>'});
 assert.ok(!h.includes('KEY_SECRET'));assert.ok(!h.includes('<script>'));assert.ok(!h.includes('<img onerror'));assert.ok(h.includes('&lt;script&gt;'));
 assert.ok(renderRichDocument(bank,selection,{},true).includes('KEY_SECRET'));
});
test('student and teacher DOCX packages are distinct, private answer text excluded',async()=>{
 const student=new Uint8Array(await buildRichDocx(bank,selection).arrayBuffer()),key=new Uint8Array(await buildRichDocx(bank,selection,{},true).arrayBuffer());
 assert.deepEqual([...student.slice(0,4)],[80,75,3,4]);assert.ok(!new TextDecoder().decode(student).includes('KEY_SECRET'));assert.ok(new TextDecoder().decode(key).includes('KEY_SECRET'));
});
test('malformed atlas rejected',()=>assert.throws(()=>validateAtlas({imageSheet:{width:1,height:1,assets:{}},imageData:'data:image/png;base64,AAAA'})));
test('national and custom document labels never claim an official central scenario',async()=>{
 const groups=bank.groups.flatMap(g=>['A','B'].map(version=>({...g,program:'cyd',id:g.id+version,version})));
 const national={...bank,program:'cyd',profileType:'national',profileId:'neutral-test',groups,provincialProfiles:{p:{province:'Fixture Province',sourceUrl:'https://example.test',scenarios:{5:{1:distribution}}}}};
 const s={...selection,program:'cyd',profileId:'neutral-test'};
 const common=renderRichDocument(national,s);
 assert.ok(common.includes('Türkiye geneli'));assert.ok(common.includes('resmî merkezi senaryo değil'));assert.ok(!common.includes('Fixture Province'));
 const custom={...s,mode:'custom',scenario:'custom'};
 assert.ok(renderRichDocument(national,custom).includes('Öğretmen özel dağılımı'));
 const doc=await buildRichDocx(national,custom).arrayBuffer();
 assert.ok(new TextDecoder().decode(doc).includes('Öğretmen özel dağılımı'));
 const official=renderRichDocument(national,{...s,mode:'official',provinceProfileId:'p'});
 assert.ok(official.includes('Fixture Province'));assert.ok(official.includes('Resmî il senaryosu'));assert.ok(!official.includes('Türkiye geneli'));
});

test('output readiness requires both forms and actual 100 point scope',()=>{const both={...bank,groups:bank.groups.flatMap(g=>['A','B'].map(version=>({...g,id:g.id+version,version})))};assert.deepEqual(inspectRichSelection(both,selection),{groups:5,items:20,total:100,listening:false});assert.throws(()=>inspectRichSelection(bank,selection));});

test('HTML and Word use only a compact Papi footer and no top brand',async()=>{
 const h=renderRichDocument(bank,selection);
 assert(!h.match(/<header>[\s\S]*?DijiMedu[\s\S]*?<\/header>/));assert(h.includes('<footer><img alt="Papi" src="data:image/png;base64,'));
 assert(h.includes('dijimedu.com - AppStore/Playstore'));
 const d=new TextDecoder().decode(await buildRichDocx(bank,selection).arrayBuffer());
 assert(d.includes('word/footer1.xml'));assert(d.includes('word/media/papi.png'));assert(d.includes('dijimedu.com - AppStore/Playstore'));assert(!d.includes('DijiMedu •'));
});
