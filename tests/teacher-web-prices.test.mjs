import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {teacherTurkeyPrices} from '../supabase/functions/billing/play.mjs';
const src=readFileSync(new URL('../ingilizce/dm-satis.js',import.meta.url),'utf8');
const plans=src.slice(src.indexOf('  const STUDENT ='),src.indexOf('  const TL ='));
const {teacher,student}=runInNewContext(plans+';({teacher:TEACHER.plans[0],student:STUDENT.plans})');
const helper=src.slice(src.indexOf('  function teacherWebPlanPrice('),src.indexOf('  const storeProductIds ='));
const web=runInNewContext(helper+';teacherWebPlanPrice',{TL:n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL'});
const regional=(units,nanos=0)=>({regionCode:'TR',newSubscriberAvailability:true,price:{currencyCode:'TRY',units:String(units),nanos}});
const plan=(basePlanId,config)=>({basePlanId,state:'ACTIVE',regionalConfigs:[{...regional(10),regionCode:'US'},config]});
const sample={productId:'teacher_premium_pro',basePlans:[plan('aylik',regional(199,990000000)),plan('yillik',regional(1699,990000000))]};
test('web teacher plan uses the configured mobile-aligned Turkish display price and cannot be purchased on web',()=>{
 assert.equal(web(teacher.webList,'aylik').text,'149 TL');
 assert.equal(web(teacher.webList,'yillik').text,'1.199 TL');
 assert.equal(web(teacher.webList,'aylik').amount,149);
 assert.equal(web(teacher.webList,'yillik').amount,1199);
 assert.equal(web(teacher.webList,'aylik').available,false);
 assert.equal(web(teacher.webList,'yillik').available,false);
 assert.equal(Math.round((1-teacher.webList.yillik/(12*teacher.webList.aylik))*100),33);
 assert.equal(Math.round(teacher.webList.yillik/12*100)/100,99.92);
});
test('the Play catalog parser still retains accurate regional prices for billing consumers',()=>{
 const catalog=teacherTurkeyPrices(sample);
 assert.deepEqual(catalog,{source:'google_play',region:'TR',currency:'TRY',prices:{aylik:199.99,yillik:1699.99}});
 assert.equal(teacherTurkeyPrices({...sample,productId:'teacher_pro'}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[{...sample.basePlans[0],state:'DRAFT'}]}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[plan('aylik',{...regional(199),newSubscriberAvailability:false})]}),null);
 assert.equal(teacherTurkeyPrices({...sample,basePlans:[plan('aylik',{...regional(199),price:{currencyCode:'USD',units:'199'}})]}),null);
});
test('invalid web display prices do not create a purchasable offer',()=>{
 assert.equal(web(null,'aylik').amount,null);
 assert.equal(web({aylik:'149'},'aylik').amount,null);
 assert.equal(web({aylik:0},'aylik').available,false);
 assert.equal(web({aylik:149},'yillik').text,'Güncel fiyat mağazada');
});
test('only browser teacher pricing uses the display list; native checkout and student list prices remain separate',()=>{
 assert.match(src,/if \(webTeacher\) return teacherWebPlanPrice\(pl\.webList, period\)/);
 assert.doesNotMatch(src,/includeTeacherWebPrices: true/);
 assert.match(src,/const pr = storePrice\(pl, resolveStoreProduct\(pl, byId\)\.sp, period\)/);
 assert.match(src,/annual \/ \(monthly \* 12\)/);
 assert.match(src,/annual \/ 12 \* 100/);
 assert.equal(student[0].list.aylik,45);
 assert.equal(student[0].list.yillik,380);
 assert.equal(student[1].list.aylik,79);
 assert.equal(student[1].list.yillik,700);
});
