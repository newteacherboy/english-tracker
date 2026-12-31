import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {normalizeKeyword,validKeyword,validUrl,digest,verifySignature,comments,messageFor} from '../supabase/functions/instagram-material-dm/core.mjs';
test('Turkish keyword matching is exact and normalizes punctuation',()=>{
 assert.equal(normalizeKeyword(' YAZILI! '),'yazili');
 assert.equal(normalizeKeyword('yazılı'),'yazili');
 assert.notEqual(normalizeKeyword('yazılı istemiyorum'),'yazili');
 assert(!validKeyword('https://example.com'));
});
test('Only signed original request is accepted',async()=>{
 const raw=new TextEncoder().encode('{"object":"instagram"}');
 const sig='sha256='+createHmac('sha256','test').update(raw).digest('hex');
 assert(await verifySignature('test',raw,sig));
 assert(!await verifySignature('wrong',raw,sig));
 assert(!await verifySignature('test',new TextEncoder().encode('{}'),sig));
 assert.equal(await digest('test','abc'),createHmac('sha256','test').update('abc').digest('hex'));
});
test('Events from unrelated accounts, old events, and own comments ignored',()=>{
 const now=Date.now(),body={object:'instagram',entry:[{id:'100',time:Math.floor(now/1000),changes:[{field:'comments',value:{id:'200',from:{id:'300'},media:{id:'400'},text:'YAZILI'}}]}]};
 assert.deepEqual(comments(body,'100',now),[{comment:'200',media:'400',sender:'300',keyword:'yazili'}]);
 assert.equal(comments(body,'999',now).length,0);
 assert.equal(comments(body,'100',now+8*86400000).length,0);
 body.entry[0].changes[0].value.from.id='100';assert.equal(comments(body,'100',now).length,0);
});
test('Messages link only to DijiMedu material pages',()=>{
 assert(validUrl('https://dijimedu.com/blog/example/'));
 assert(!validUrl('https://dijimedu.com.evil.com/blog/example/'));
 assert(!validUrl('https://dijimedu.com/@other'));
 assert.equal(messageFor({message:'Merhaba!',url:'https://dijimedu.com/blog/example/'}),'Merhaba!\n\nhttps://dijimedu.com/blog/example/');
});
