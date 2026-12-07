'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync('ingilizce/teacher-classroom.js','utf8');

function fixture(test) {
  const dom = new JSDOM('<!doctype html><body></body>', {
    url:'https://app.dijimedu.com/ingilizce/?ogretmen=1', runScripts:'outside-only',
    beforeParse(window) { window.matchMedia=()=>({matches:false,addEventListener(){}}); }
  });
  test.after(()=>dom.window.close());
  const { window } = dom;
  const selectAccount = teacherToken => {
    window.sessionStorage.setItem('dm_tp_session',JSON.stringify({teacherToken}));
    window.document.dispatchEvent(new window.Event('dm:login'));
  };
  selectAccount('teacher-one');
  const pending = [];
  window.fetch = (_, {body,signal,headers}) => new Promise(resolve=>{
    pending.push({body:JSON.parse(body), signal, owner:headers['x-diji-token'], reply(data, status=200){
      resolve({ok:status===200,status,json:async()=>data});
    }});
  });
  window.eval(source);
  const view = window.dmTeacherClassroom;
  const read = selector=>window.document.querySelector(selector);
  const flush = () => new Promise(resolve=>setImmediate(resolve));
  const group = {id:'class-5a',classNo:5,branch:'A'};
  async function list() {
    assert.equal(pending[0].body.action,'list');
    pending.shift().reply({ok:true,plan:'free',classes:[group]});
    await flush();
  }
  async function counts(active) {
    assert.deepEqual(pending[0].body,{action:'workspace',classId:group.id,days:7});
    pending.shift().reply({ok:true,days:7,studentCount:5,summary:{active},students:[],weakTopics:[]});
    await flush();
  }
  const metric = () => read('[data-tcw="active"] strong')?.textContent;
  return { window, view, selectAccount, pending, read, list, counts, metric, flush };
}

test('reopening the same classroom is immediate and refreshes the visible report',async t=>{
  const f=fixture(t);
  f.view.open();
  assert.match(f.read('[data-tcw-body]').textContent,/yükleniyor/);
  await f.list();
  await f.counts(2);
  assert.equal(f.metric(),'2/5');
  f.view.close();
  f.view.open();
  assert.equal(f.metric(),'2/5');
  await f.list();
  await f.counts(3);
  assert.equal(f.metric(),'3/5');
});

test('successful teacher writes and changes of teacher invalidate the saved view',async t=>{
  const f=fixture(t);
  f.view.open();
  await f.list();
  await f.counts(4);
  f.view.close();
  f.window.document.dispatchEvent(new f.window.Event('dm:teacher-classroom-changed'));
  f.view.open();
  assert.equal(f.metric(),undefined);
  await f.list();
  await f.counts(1);
  f.view.close();
  f.view.open();
  assert.equal(f.metric(),'1/5');
  const old = f.pending.shift();
  f.selectAccount('teacher-two');
  assert.equal(old.signal.aborted,true);
  assert.equal(f.read('#dmTeacherClassroom'),null);
  f.view.open();
  assert.equal(f.pending[0].owner,'teacher-two');
  assert.equal(f.metric(),undefined);
  old.reply({ok:true,plan:'free',classes:[]});
  await f.flush();
  assert.match(f.read('[data-tcw-body]').textContent,/yükleniyor/);
  await f.list();
  await f.counts(0);
});

test('access denial clears the remembered report',async t=>{
  const f=fixture(t);
  f.view.open();
  await f.list();
  await f.counts(2);
  f.view.close();
  f.view.open();
  f.pending.shift().reply({ok:false,mesaj:'Oturum geçersiz'},403);
  await f.flush();
  assert.equal(f.metric(),undefined);
  assert.match(f.read('[role=alert]').textContent,/Oturum geçersiz/);
});
