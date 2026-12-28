import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {teacherTurkeyPrices} from '../supabase/functions/billing/play.mjs';
const src=readFileSync(new URL('../ingilizce/dm-satis.js',import.meta.url),'utf8');
const helper=src.slice(src.indexOf('  function teacherWebPlanPrice('),src.indexOf('  const storeProductIds ='));
const web=runInNewContext(helper+';teacherWebPlanPrice',{TL:n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL'});
const regional=(units,nanos=0)=>({regionCode:'TR',newSubscriberAvailability:true,price:{currencyCode:'TRY',units:String(units),nanos}});
const plan=(basePlanId,config)=>({basePlanId,state:'ACTIVE',regionalConfigs:[{...regional(10),regionCode:'US'},config]});
const sample={productId:'teacher_premium_pro',basePlans:[plan('aylik',regional(199,990000000)),plan('yillik',regional(1699,990000000))]};
test('actual Turkish catalog prices retain cents and reach web screen',()=>{
 const catalog=teacherTurkeyPrices(sample);
 assert.deepEqual(catalog,{source:'google_play',region:'TR',currency:'TRY',prices:{aylik:199.99,yillik:1699.99}});
 assert.equal(web(catalog,'aylik').text,'199,99 TL');
 assert.equal(web(catalog,'yillik').text,'1.699,99 TL');
 assert.equal(web(catalog,'yillik').amount,1699.99);
 assert.equal(Math.round((1-catalog.prices.yillik/(12*catalog.prices.aylik))*100),29);
});
test('missing, inactive or unavailable regional prices never fall back to obsolete amounts',()=>{
 assert.equal(teacherTurkeyPrices({...sample,productId:'teacher_pro'}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[{...sample.basePlans[0],state:'DRAFT'}]}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[plan('aylik',{...regional(199),newSubscriberAvailability:false})]}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[plan('aylik',{...regional(199),price:{currencyCode:'USD',units:'199'}})]}),null);
 assert.equal(web(null,'aylik').amount,null);
 assert.equal(web({source:'google_play',region:'US',currency:'USD',prices:{aylik:5}},'aylik').text,'Güncel fiyat mağazada');
 assert.equal(web({source:'google_play',region:'TR',currency:'TRY',prices:{aylik:'199'}},'aylik').amount,null);
 assert.equal(web(teacherTurkeyPrices({...sample,basePlans:[sample.basePlans[0]]}),'yillik').text,'Güncel fiyat mağazada');
});
test('browser requests the price catalog and derives annual comparison from it',()=>{
 assert.match(src,/includeTeacherWebPrices: true/);
 assert.match(src,/teacherWebPlanPrice\(status\?\.teacherWebPrices, period\)/);
 assert.match(src,/annual \/ \(monthly \* 12\)/);
 assert.match(src,/annual \/ 12 \* 100/);
});
