'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('ingilizce/zirve-kampanya.js','utf8');
const end=src.indexOf('\ncaptureTeacherInvite();\ncaptureInvite();');
const campaign={key:'ogretmenimle-zirveye-2026',phase:'live',endsOn:'2026-12-10'};
const key=(role,name)=>'zk_announcement_v2:'+campaign.key+':'+role+':'+name;
const storage=(items=[])=>{
 const values=new Map(items);
 return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v))};
};
function fixture({durable=storage(),local=durable,viewers=new Map(),remote=new Set(),token='s1',name='Ada',teacher=false}={}){
 const calls=[],shown=[];
 const sessionStorage=storage(teacher?[['dm_tp_session',JSON.stringify({teacherToken:token,name})]]:[]);
 local.setItem('ing_token',token);
 local.setItem('ing_oturumAcik','true');
 const window={dmTeacherDevice:{storage:durable},dmTeacherPortalMode:teacher};
 const document={addEventListener(){}};
 const mockRpc=async(op,args)=>{
  calls.push([op,args]);
  const viewer=viewers.get(args.p_token)||args.p_token;
  if(remote.has(viewer))return {seen:true,show:false};
  remote.add(viewer);
  return {seen:true,show:!args.p_already_seen};
 };
 const scope={window,document,localStorage:local,sessionStorage,mockRpc,shown,aktifOgrenciAdi:name};
 vm.runInNewContext(src.slice(0,end)+`
 rpc=mockRpc;blocked=()=>false;teacherHost=()=>({});
 studentPopup=()=>shown.push('student');teacherPopup=()=>shown.push('teacher');
 window.testApi={presentAnnouncement,setBlocked:value=>{blocked=()=>value;},setRpc:fn=>{rpc=fn;}};
 })();`,scope);
 return {api:window.testApi,remote,calls,shown,durable,local};
}

test('first display is once across fresh sessions and the local receipt avoids a new request',async()=>{
 const remote=new Set(),viewers=new Map([['s1','student-ada'],['s3','student-ada']]);
 const first=fixture({remote,viewers});
 await first.api.presentAnnouncement({campaign},'student','s1');
 await first.api.presentAnnouncement({campaign},'student','s1');
 assert.deepEqual(first.shown,['student']);
 assert.equal(first.durable.getItem(key('student','Ada')+':once'),'1');
 const next=fixture({token:'s2',durable:first.durable});
 await next.api.presentAnnouncement({campaign},'student','s2');
 assert.deepEqual(next.shown,[]);
 assert.equal(next.calls.length,0);
 const anotherDevice=fixture({token:'s3',remote,viewers});
 await anotherDevice.api.presentAnnouncement({campaign},'student','s3');
 assert.deepEqual(anotherDevice.shown,[]);
});

test('old student or teacher display is imported silently and never resets on the final days',async()=>{
 const student=fixture({durable:storage([[key('student','Ada'),JSON.stringify({count:1,last:'2026-11-20'})]])});
 await student.api.presentAnnouncement({campaign},'student','s1');
 assert.equal(student.calls[0][1].p_already_seen,true);
 assert.deepEqual(student.shown,[]);
 const teacher=fixture({token:'t1',teacher:true,local:storage([[key('teacher','Ada'),JSON.stringify({count:2,last:'2026-11-21'})]])});
 await teacher.api.presentAnnouncement({campaign,teacher:{code:'T1'}},'teacher','t1');
 assert.equal(teacher.calls[0][1].p_already_seen,true);
 assert.equal(teacher.durable.getItem(key('teacher','T1')+':once'),'1');
 assert.deepEqual(teacher.shown,[]);
 const next=fixture({token:'t2',teacher:true,durable:teacher.durable,local:storage()});
 await next.api.presentAnnouncement({campaign,teacher:{code:'T1'}},'teacher','t2');
 assert.equal(next.calls.length,0);
});

test('a receipt arriving while another panel is open is shown once when the screen is free',async()=>{
 const f=fixture();
 let reply;
 f.api.setRpc(()=>new Promise(resolve=>{reply=resolve;}));
 const opening=f.api.presentAnnouncement({campaign},'student','s1');
 f.api.setBlocked(true);
 reply({seen:true,show:true});
 assert.equal(await opening,true);
 assert.deepEqual(f.shown,[]);
 f.api.setBlocked(false);
 await f.api.presentAnnouncement({campaign},'student','s1');
 assert.deepEqual(f.shown,['student']);
});

test('closed campaigns and guest sessions never open an announcement',async()=>{
 const f=fixture();
 await f.api.presentAnnouncement({campaign,guest:true},'student','s1');
 await f.api.presentAnnouncement({campaign:{...campaign,phase:'ended'}},'student','s1');
 assert.deepEqual(f.calls,[]);
 assert.deepEqual(f.shown,[]);
});
test('teacher shortcut is outside the tools grid and old banner is removed',()=>{
 assert.match(src,/querySelector\('\.tp-dash-menu'\)/);
 assert.match(src,/\[data-zk-teacher-host\],\[data-zk-tcard\]/);
 assert.doesNotMatch(src,/function teacherCardHtml/);
});
