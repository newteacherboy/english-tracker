'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '../ingilizce/shared-audio-pool.js'), 'utf8');

function setup() {
  let created = 0, closed = 0, suspended = 0, resumed = 0;
  const winListeners = new Map();
  const docListeners = new Map();

  class FakeAudioContext {
    constructor(opts) {
      this.id = ++created;
      this.opts = opts || null;
      this.state = 'running';
      this.destination = { node: 'dest-' + this.id };
      this._listeners = [];
    }
    createOscillator() { return { fromContext: this.id }; }
    addEventListener(ev, fn) { if (ev === 'statechange') this._listeners.push(fn); }
    resume() { resumed++; this.state = 'running'; return Promise.resolve(); }
    suspend() { suspended++; this.state = 'suspended'; return Promise.resolve(); }
    close() { closed++; this.state = 'closed'; return Promise.resolve(); }
  }

  const document = {
    hidden: false,
    addEventListener(ev, fn) {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    }
  };
  const window = {
    AudioContext: FakeAudioContext,
    webkitAudioContext: FakeAudioContext,
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    }
  };

  vm.runInNewContext(script, { window, document, setTimeout, clearTimeout, Proxy, Object, Promise, Symbol });
  return {
    window,
    document,
    emitWin: ev => (winListeners.get(ev) || []).forEach(fn => fn()),
    emitDoc: ev => (docListeners.get(ev) || []).forEach(fn => fn()),
    counts: () => ({ created, closed, suspended, resumed })
  };
}

test('multiple new AudioContext() calls share one hardware context and ignore close/suspend', async () => {
  const env = setup();
  const handles = [];
  for (let i = 0; i < 25; i++) handles.push(new env.window.AudioContext());
  assert.equal(env.counts().created, 1);
  assert.equal(handles[0] instanceof env.window.AudioContext, true);
  assert.equal(handles[0].createOscillator().fromContext, 1);
  assert.equal(handles[24].destination.node, 'dest-1');

  await handles[0].close();
  await handles[1].suspend();
  assert.equal(env.counts().closed, 0);
  assert.equal(env.counts().suspended, 0);
  assert.equal(handles[2].state, 'running');
});

test('auto-recovers from iOS interrupted/suspended state on visibilitychange and user gesture', () => {
  const env = setup();
  const h = new env.window.AudioContext();
  const native = env.window.__dmSharedAudioPool.get();

  native.state = 'interrupted';
  env.emitDoc('visibilitychange');
  assert.equal(native.state, 'running');
  assert.equal(env.counts().resumed, 1);

  native.state = 'suspended';
  env.emitWin('pointerdown');
  assert.equal(native.state, 'running');
  assert.equal(env.counts().resumed, 2);

  // If OS forcefully closed the underlying context, handle transparently heals to a new one
  native.state = 'closed';
  assert.equal(h.createOscillator().fromContext, 2);
  assert.equal(env.counts().created, 2);
});
