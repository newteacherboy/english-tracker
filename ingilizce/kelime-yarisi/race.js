'use strict';

const byId = id => document.getElementById(id);
let canvas = byId('scene');
const game = byId('game');
let gl = null;
if (new URLSearchParams(location.search).get('renderer') !== 'canvas') {
  try {
    gl = canvas.getContext('webgl', {alpha: true, antialias: true, powerPreference: 'high-performance'});
  } catch {}
}
const duration = 45;
const laneWidth = 4.1;
const laneAt = lane => (lane - 1) * laneWidth;
const lerp = (from, to, ratio) => from + (to - from) * ratio;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const hud = Object.fromEntries(['hud','clock','me','ai','score','botScore','prompt','target','feedback','bonus','speedBox','speed','touch','lobby','count','finish','resultTitle','yourResult','botResult','resultReason','again','sound','opponent','loadingMessage'].map(id => [id,byId(id)]));
const objects = [];
const dash = {phase:'lobby', elapsed:0, distance:0, speed:0, lane:1, steering:0, x:0, score:0, streak:0,
  botDistance:0, botScore:0, botEvent:0, boostUntil:0, slowUntil:0, shield:false, feedbackUntil:0};
let match;
let course = [];
let nextEvent = 0;
let nextDraw = 0;
let nextWord = 0;
let wordCourse;
let propCourse;
let lanes = [];
let nextProgress = 0;
const bot = {boostUntil:0,slowUntil:0,shield:false};
let previousFrame = 0;
function createAudio() {
  try {
    if (typeof RaceAudio === 'function') return new RaceAudio(hud.sound);
  } catch {}
  hud.sound.disabled = true;
  hud.sound.textContent = 'Ses kullanılamıyor';
  return {unlock(){},cue(){},crash(){},start(){},end(){}};
}
const audio = createAudio();
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sparks = [];
let impact = null;
let lastHud = 0;
let idleDistance = 0;

function goLane(by) {
  if (dash.phase !== 'race' && dash.phase !== 'count') return;
  dash.lane = clamp(dash.lane + by, 0, 2);
}
window.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight','a','d','A','D'].includes(event.key) || !['race','count'].includes(dash.phase)) return;
  event.preventDefault();
  if (!event.repeat) goLane(['ArrowLeft','a','A'].includes(event.key) ? -1 : 1);
});
byId('left').onclick = () => goLane(-1);
byId('right').onclick = () => goLane(1);
let swipeStart = null;
game.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('button')) return;
  swipeStart = {id:event.pointerId,x:event.clientX,y:event.clientY};
  game.setPointerCapture(event.pointerId);
});
game.addEventListener('pointerup', event => {
  if (event.pointerId !== swipeStart?.id) return;
  const travelX = event.clientX - swipeStart.x;
  const travelY = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(travelX) > 24 && Math.abs(travelX) > Math.abs(travelY)) goLane(Math.sign(travelX));
});
game.addEventListener('lostpointercapture', event => {
  if (event.pointerId === swipeStart?.id) swipeStart = null;
});
// Prevent page bounce in iOS WebViews that still pan with touch-action disabled.
document.addEventListener('touchmove', event => {
  if (event.cancelable) event.preventDefault();
}, {passive:false});

function send(type, payload = {}) {
  parent.postMessage({type:'dm-race:'+type,...payload},location.origin);
}
window.addEventListener('message', event => {
  if (event.source !== parent || event.origin !== location.origin) return;
  const data = event.data;
  if (data?.type === 'dm-race:start' && !match) newRace(data.match);
  if (data?.type === 'dm-race:opponent' && data.id === match?.id && match.mode === 'live') {
    dash.botScore = clamp(Number(data.correct)||0,0,18);
    dash.botDistance = clamp(Number(data.distance)||0,0,1750);
  }
  if (data?.type === 'dm-race:result' && data.result?.id === match?.id) showResult(data.result);
  if (data?.type === 'dm-race:notice' && dash.phase === 'finish') hud.resultReason.textContent = data.message;
});
document.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock());
byId('exit').onclick = hud.again.onclick = () => send('exit');

function newRace(data) {
  match = data;
  course = data.course;
  wordCourse = course.filter(e => e.k === 'word');
  propCourse = course.filter(e => e.k !== 'word');
  lanes = course.map(() => -1);
  hud.opponent.textContent = data.opponent || 'Rakip';
  const until = data.clientStartAt-Date.now();
  dash.raceFrom = performance.now()+until;
  dash.phase = 'count';
  dash.lastCount = -1;
  hud.lobby.hidden = hud.finish.hidden = true;
  hud.hud.hidden = hud.count.hidden = hud.speedBox.hidden = hud.touch.hidden = false;
  hud.prompt.hidden = true;
  hud.count.classList.remove('go');
  hud.count.textContent = '…';
  hud.feedback.textContent = '';
  audio.unlock();
  updateHud();
  window.focus();
}

function spawnObject(item) {
  const object = {kind:item.k,z:0,correct:item.right,lane:item.lane,ms:item.ms};
  const text = item.k === 'word' ? item.en : item.k === 'nitro' ? '⚡' : item.k === 'shield' ? '◈' : '';
  if (text) {
    object.label = document.createElement('div');
    object.label.className = 'pickup ' + item.k;
    object.label.textContent = text;
    object.label.hidden = true;
    byId('objects').append(object.label);
  }
  objects.push(object);
}

function feedback(text, bad = false) {
  hud.feedback.textContent = text;
  hud.feedback.dataset.bad = bad;
  dash.feedbackUntil = dash.elapsed + 1.05;
}

function resolveObject(item) {
  const collected = Math.abs(dash.x - laneAt(item.lane)) < 1.75;
  if (item.kind === 'word') {
    if (collected && item.correct) {
      dash.score++;
      dash.streak++;
      feedback(dash.streak > 1 ? '+1 doğru · ' + dash.streak + ' seri' : '+1 doğru');
      audio.cue(510,950);
    } else if (collected) {
      dash.streak = 0;
      feedback('Farklı kelime',true);
      audio.cue(280,140);
    } else if (item.correct) {
      dash.streak = 0;
      feedback('Kelime kaçtı',true);
    }
    return;
  }
  if (!collected) return;
  if (item.kind === 'nitro') {
    dash.boostUntil = dash.elapsed + 3;
    feedback('⚡ Nitro');
    audio.cue(310,700,.2);
  } else if (item.kind === 'shield') {
    dash.shield = true;
    feedback('◈ Kalkan hazır');
    audio.cue(380,760,.2);
  } else if (dash.shield) {
    dash.shield = false;
    feedback('Kalkan seni korudu');
    showImpact(true);
  } else {
    dash.slowUntil = dash.elapsed + 1.45;
    feedback('Engele çarptın',true);
    showImpact(false);
  }
}

function showImpact(protectedHit) {
  const direction = dash.x > 0 ? -1 : dash.x < 0 ? 1 : dash.steering >= 0 ? -1 : 1;
  impact = {at:dash.elapsed,direction,protectedHit};
  game.dataset.impact = protectedHit ? 'shield' : 'crash';
  game.style.setProperty('--impact-strength',1);
  audio.crash(protectedHit);
  if (prefersReducedMotion.matches) return;
  sparks.length = 0;
  for (let i=0;i<18;i++) {
    sparks.push({
      x: dash.x + Math.random()-.5, y:.25+Math.random()*.55,
      vx:(Math.random()-.5)*13, vy:2+Math.random()*4.3, vz:3+Math.random()*11,
      tint:protectedHit ? (i%2 ? 0x92f3ff : 0xe1fbff) : (i%2 ? 0xff6f34 : 0xffee9b),
      length:.10+Math.random()*.14
    });
  }
}

function updateHud() {
  const remaining = Math.ceil(duration - dash.elapsed);
  hud.clock.textContent = '00:' + String(remaining).padStart(2,'0');
  hud.score.textContent = dash.score;
  hud.botScore.textContent = dash.botScore;
  hud.me.style.left = 97 * clamp(dash.distance / 1340,0,1) + '%';
  hud.ai.style.left = 97 * clamp(dash.botDistance / 1340,0,1) + '%';
  hud.speed.textContent = Math.round(dash.speed * 5.25);
  hud.bonus.textContent = [dash.shield ? '◈ Kalkan' : '', dash.elapsed < dash.boostUntil ? '⚡ Nitro' : ''].filter(Boolean).join(' · ');
  if (dash.elapsed > dash.feedbackUntil) hud.feedback.textContent = '';
}

function endRace() {
  dash.phase = 'finish';
  audio.end();
  game.dataset.impact = '';
  hud.resultTitle.textContent = 'Yarış bitti';
  hud.resultReason.textContent = 'Sonuç doğrulanıyor…';
  hud.yourResult.textContent = 'Sen · '+dash.score+' doğru';
  hud.botResult.textContent = (match.opponent || 'Rakip')+' · '+dash.botScore+' doğru';
  hud.prompt.hidden = hud.touch.hidden = hud.speedBox.hidden = hud.count.hidden = true;
  hud.feedback.textContent = '';
  hud.finish.hidden = false;
  send('finish',{id:match.id,lanes});
}

function showResult(result) {
  if (dash.phase !== 'finish') return;
  hud.resultTitle.textContent = result.outcome === 'draw' ? 'Berabere!' : result.outcome === 'win' ? 'Kazandın!' : 'Rakibin kazandı';
  hud.yourResult.textContent = 'Sen · '+result.me.correct+' doğru';
  hud.botResult.textContent = (match.opponent || 'Rakip')+' · '+result.them.correct+' doğru';
  hud.resultReason.textContent = result.xp ? '+'+result.xp+' XP ve +'+result.gold+' altın kazandın!' :
    result.me.correct === result.them.correct ? 'Doğru sayıları eşit. Pistteki mesafeler karşılaştırıldı.' : 'En çok doğru kelimeyi toplayan kazandı.';
  if (result.teamPoints) hud.resultReason.textContent += ' Takımına +'+result.teamPoints+' puan!';
  hud.again.hidden = false;
  hud.again.focus({preventScroll:true});
  audio.cue(result.outcome === 'win' ? 510 : 300,result.outcome === 'win' ? 990 : 200,.3);
}

function botPass(item,index) {
  if (item.lane !== match.papiLanes[index]) return;
  if (item.k === 'word' && item.right) dash.botScore++;
  if (item.k === 'nitro') bot.boostUntil = dash.elapsed+3;
  if (item.k === 'shield') bot.shield = true;
  if (item.k === 'barrier') {
    if (bot.shield) bot.shield = false;
    else bot.slowUntil = dash.elapsed+1.45;
  }
}

function updateRace(dt) {
  dash.elapsed = Math.min(duration,dash.elapsed+dt);
  const base = lerp(17,40,dash.elapsed/duration);
  const speed = (base + (dash.elapsed < dash.boostUntil ? 11 : 0)) * (dash.elapsed < dash.slowUntil ? .58 : 1);
  dash.speed = lerp(dash.speed,speed,1-Math.exp(-dt*4));
  dash.distance += dash.speed*dt;
  if (match.mode === 'papi') {
    const rivalSpeed = (base+(dash.elapsed<bot.boostUntil ? 11 : 0)) * (dash.elapsed<bot.slowUntil ? .58 : 1);
    dash.botDistance += rivalSpeed*dt;
  }
  const now = dash.elapsed*1000;
  while (nextDraw<propCourse.length && propCourse[nextDraw].ms-now<3500) spawnObject(propCourse[nextDraw++]);
  if (nextWord<wordCourse.length && wordCourse[nextWord].ms-now<3500 && !objects.some(o => o.kind === 'word')) {
    const item = wordCourse[nextWord++];
    if (item.ms>now) {
      spawnObject(item);
      hud.target.textContent = item.tr;
    }
  }
  while (nextEvent<course.length && course[nextEvent].ms<=now) {
    const item = course[nextEvent];
    const lane = Math.round(dash.x/laneWidth)+1;
    lanes[nextEvent] = Math.abs(dash.x-laneAt(lane))<1.75 ? lane : -1;
    resolveObject({kind:item.k,lane:item.lane,correct:item.right});
    if (match.mode === 'papi') botPass(item,nextEvent);
    nextEvent++;
  }
  for (let i=objects.length-1;i>=0;i--) {
    const item = objects[i];
    if (item.ms<=now) {
      item.label?.remove();
      objects.splice(i,1);
    } else {
      item.z = dash.distance+(item.ms-now)*base*.001;
    }
  }
  if (match.mode === 'live' && dash.elapsed>=nextProgress) {
    nextProgress = dash.elapsed+.75;
    send('progress',{id:match.id,correct:dash.score,distance:Math.round(dash.distance)});
  }
  if (dash.elapsed>=duration-.000001) {
    dash.elapsed = duration;
    updateHud();
    endRace();
  }
}

const colors = new Map();
const geometry = new Float32Array(100000);
let cursor = 0;
const camera = {x:0,y:4.9,z:-12.8,slope:0};
let focalX = 1;
let focalY = 1.55;
const pitchSin = .197;
const pitchCos = Math.sqrt(1 - pitchSin * pitchSin);

function rgb(hex) {
  if (!colors.has(hex)) colors.set(hex,[16,8,0].map(shift => ((hex >> shift) & 255) / 255));
  return colors.get(hex);
}
function vertex(point, color) {
  geometry[cursor++] = point[0];
  geometry[cursor++] = point[1];
  geometry[cursor++] = point[2];
  geometry[cursor++] = color[0];
  geometry[cursor++] = color[1];
  geometry[cursor++] = color[2];
}
function triangle(a,b,c,tint) {
  const color = rgb(tint);
  vertex(a,color);
  vertex(b,color);
  vertex(c,color);
}
function quad(a,b,c,d,tint) {
  triangle(a,b,c,tint);
  triangle(a,c,d,tint);
}

function hull(x,y,z, bottomW,bottomL,topW,topL,height,palette, shift = 0, cant = 0) {
  const point = (dx,dy,dz) => [x+dx + cant*dz, y+dy, z+dz];
  const a = point(-bottomW,0,-bottomL), b = point(bottomW,0,-bottomL);
  const c = point(bottomW,0,bottomL), d = point(-bottomW,0,bottomL);
  const e = point(-topW,height,-topL+shift), f = point(topW,height,-topL+shift);
  const g = point(topW,height,topL+shift), h = point(-topW,height,topL+shift);
  quad(e,f,g,h,palette[0]);
  quad(a,e,f,b,palette[1]);
  quad(a,d,h,e,palette[2]);
  quad(b,f,g,c,palette[3] ?? palette[2]);
  quad(d,c,g,h,palette[2]);
}

const road = {x:0,tangent:0,distance:0};
function roadBend(z) {return 9*Math.sin(z*.0105) + 5*Math.sin(z*.024);}
function roadPoint(x,y,z) {
  const bend = roadBend(road.distance+z) - road.x - road.tangent*z;
  return [x+bend,y,z];
}
function strip(x1,x2,z1,z2,y,tint) {
  quad(roadPoint(x1,y,z1),roadPoint(x2,y,z1),roadPoint(x2,y,z2),roadPoint(x1,y,z2),tint);
}
function noise(n) {
  const value = Math.sin(n*863.73+20.5)*4739.19;
  return value-Math.floor(value);
}
function canyon(side, index, z) {
  const rand = noise(index*13 + side*43);
  const width = 5 + noise(index*.61)*9;
  const x = side * (width + 12 + rand*12);
  const height = 2 + Math.pow(noise(index*3 - side*3.1),1.35)*10;
  const origin = roadPoint(x,-.25,z);
  const toneSet = [[0x955675,0x492c51,0x664161,0xbb6b7c],[0x805077,0x443052,0x583657,0xa8647b]];
  const tones = toneSet[(index+(side>0 ? 1 : 0))&1];
  hull(...origin,width,13,width*.78,10,height*.7,tones);
  hull(origin[0]+side*.9,height*.7-.28,z+.3,width*.77,9.7,width*.51,7,height*.3,tones);
}
function background(distance) {
  for (const side of [-1,1]) {
    for (let i=0; i<11; i++) {
      const x = side*(12+i*11);
      const z = 135+i*4;
      const h = 7+noise(i*1.07+side*2)*17;
      triangle([x-20,-1,z+15],[x+20,-1,z+15],[x-7,h,z+18],0x634663);
      triangle([x-7,h,z+18],[x+20,-1,z+15],[x+5,h*.2,z+14],0x78516b);
    }
  }
  const first = Math.floor(distance/23)-1;
  for (let index=first; index<first+10; index++) {
    const z = index*23-distance;
    canyon(-1,index,z);
    canyon(1,index+31,z+9);
  }
}
const gray = [0x70819c,0x263047,0x394760];
const teal = [0x72f5ef,0x219fa4,0x175d71];
function track(distance) {
  const size = 5.5;
  const first = Math.floor(distance/size)-4;
  for (let index = first; index < first+37; index++) {
    const z = index*size-distance;
    const alt = index&1;
    const end = z+size;
    strip(-145,-7.9,z,end,-.17,alt?0x744764:0x754866);
    strip(7.9,145,z,end,-.17,alt?0x754761:0x774a65);
    strip(-7.9,-7.64,z,end,0,0x20293b);
    strip(7.64,7.9,z,end,0,0x20293b);
    strip(-6.62,6.62,z,end,0,alt?0x323a50:0x343c53);
    for (const side of [-1,1]) {
      const shoulder = side*6.55;
      strip(Math.min(shoulder,side*7.65),Math.max(shoulder,side*7.65),z,end,.025,alt?0xab5d82:0xe4b0b6);
      strip(side*6.38-.07,side*6.38+.07,z,end,.037,0xa7c3df);
      strip(side*7.75-.035,side*7.75+.035,z,end,.022,0x4ea9bd);
      if (alt) {
        strip(side*2.05-.045,side*2.05+.045,z,z+3.25,.018,0x98a6c5);
      }
      if (index%4===0) {
        const lamp = roadPoint(side*8.35,0,z);
        hull(...lamp,.11,.15,.08,.09,1.58,gray);
        hull(lamp[0],1.47,z,.19,.16,.16,.14,.20,teal);
        strip(side*7.45-.09,side*7.45+.09,z-.28,z+.32,.06,0xa6fff2);
      }
    }
  }
}

const dark = [0x263043,0x121828,0x191c2b,0x1c2537];
const carBody = [0xe9ff70,0x9fbe32,0x839d31,0xb6d23b];
const carHood = [0xd5f358,0x8fa932,0x7b9430,0xafc83b];
const carGlass = [0x49618b,0x202941,0x334261,0x3f506e];
const red = [0xffc3bb,0xff5c65,0xcc3a55];
const chrome = [0xb2cad6,0x617183,0x465469];
function playerCar(pulse = 0) {
  const crashPulse = impact?.protectedHit ? 0 : pulse;
  const steer = dash.steering * .055 + (impact?.direction ?? 0)*crashPulse*.31;
  const bob = Math.sin(road.distance*1.5)*.014 + Math.abs(crashPulse)*.15;
  const x = dash.x + (impact?.direction ?? 0)*crashPulse*.25;
  quad([x-1.43,.07,-1.8],[x+1.43,.07,-1.8],[x+1.38,.07,1.75],[x-1.38,.07,1.75],0x1d2234);
  for (const side of [-1,1]) {
    for (const axle of [-1.1,1.09]) hull(x+side*1.12,bob+.08,axle,.24,.41,.24,.37,.63,dark,0,steer);
  }
  hull(x,bob+.36,0,1.22,1.91,1.15,1.75,.57,carBody,0,steer);
  hull(x,bob+.54,-1.63,1.13,.33,1.09,.24,.23,carHood,0,steer);
  hull(x,bob+.87,-.18,.98,1.03,.74,.62,.63,carGlass,.08,steer);
  hull(x,bob+1.48,-.1,.74,.62,.70,.58,.055,carBody,0,steer);
  hull(x,bob+.32,-1.60,1.12,.32,1.06,.29,.15,dark,0,steer);
  hull(x,bob+.73,-1.94,.39,.03,.37,.03,.13,dark,0,steer);
  hull(x,bob+.52,-1.948,.24,.024,.24,.024,.08,chrome);
  for (const side of [-1,1]) {
    hull(x+side*.76,bob+.69,-1.94,.27,.043,.26,.04,.14,red,0,steer);
    hull(x+side*.64,bob+.89,-1.51,.053,.095,.05,.08,.18,dark);
    if (dash.elapsed < dash.boostUntil && dash.phase === 'race') {
      triangle([x+side*.64,.35,-2],[x+side*.81,.48,-2],[x+side*.72,.39,-4.4-Math.sin(road.distance*2)*.55],0x94edff);
    }
  }
  hull(x,bob+1.08,-1.58,1.03,.22,1.00,.19,.09,carHood);
}

const orange = [0xffbf8e,0xfb896b,0xb44c56];
const blue = [0x95f9f2,0x2284a1,0x2c5d78];
const yellow = [0xffffa0,0xc6a649,0x8c612d];
function drawObjects(distance) {
  for (const item of objects) {
    const z = item.z-distance;
    const [x] = roadPoint(laneAt(item.lane),0,z);
    if (item.kind === 'barrier') {
      hull(x,.05,z,1.35,.43,1.22,.35,.62,orange);
      for(const side of [-1,1]) {
        hull(x+side*.85,.10,z-.11,.14,.44,.13,.38,.48,dark);
      }
      const front=z-.425;
      for(let i=-2;i<=2;i++) {
        const s=x+i*.48;
        quad([s-.1,.14,front],[s+.10,.14,front],[s+.30,.58,front+.055],[s+.08,.58,front+.055],0xffe6b3);
      }
    } else {
      const color = item.kind === 'nitro' ? yellow : blue;
      hull(x,.035,z,1.25,.68,1.28,.67,.035,color);
      hull(x,.074,z,1.09,.52,1.10,.53,.021,dark);
      const position = project(x, item.kind === 'word' ? 1.36 : 1.04,z);
      item.label.hidden = !position || position.depth > 85;
      if (item.label.hidden) continue;
      const font = clamp((game.clientHeight * focalY * .84) / position.depth,10,38);
      item.label.style.left = position.x + 'px';
      item.label.style.top = position.y + 'px';
      item.label.style.fontSize = font + 'px';
      item.label.style.opacity = clamp((89-position.depth)/29,.16,1);
    }
  }
}
function drawImpact() {
  if (!impact) return 0;
  const age = dash.elapsed-impact.at;
  if (age >= .65 || dash.phase !== 'race') {
    game.dataset.impact = '';
    sparks.length = 0;
    impact = null;
    return 0;
  }
  game.style.setProperty('--impact-strength', Math.pow(1-age/.65,2));
  for (const particle of sparks) {
    const x = particle.x + particle.vx*age;
    const z = 1.2 - particle.vz*age;
    const y = Math.max(.05,particle.y+particle.vy*age-8*age*age);
    triangle([x,y,z],[x+particle.length,y+.06,z-.04],
      [x-particle.vx*.035,y-particle.vy*.035,z+.22],particle.tint);
  }
  return prefersReducedMotion.matches ? 0 : Math.exp(-age*6)*Math.sin(age*43);
}
function project(x,y,z) {
  const dz = z-camera.z;
  const dy = y-camera.y;
  const depth = dz*pitchCos - dy*pitchSin;
  if (depth <= .5) return null;
  return {x:(.5+(x-camera.x-camera.slope*dz)*focalX/depth*.5)*game.clientWidth,
    y:(.5-(dy*pitchCos+dz*pitchSin)*focalY/depth*.5)*game.clientHeight,depth};
}

function shader(type, text) {
  const s = gl.createShader(type);
  gl.shaderSource(s,text);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function createRenderer() {
  const program = gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`
    attribute vec3 point;
    attribute vec3 tint;
    uniform vec4 camera;
    uniform vec2 focal;
    varying vec3 shade;
    void main() {
      float dy = point.y-camera.y;
      float dz = point.z-camera.z;
      float depth = dz*${pitchCos.toFixed(9)}-dy*${pitchSin};
      float yy = dy*${pitchCos.toFixed(9)}+dz*${pitchSin};
      gl_Position = vec4((point.x-camera.x-camera.w*dz)*focal.x,yy*focal.y,1.0028*depth-0.7009,depth);
      shade = mix(tint,vec3(.64,.39,.52),smoothstep(28.,200.,depth)*.70);
    }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 shade;
    void main() { gl_FragColor=vec4(shade,1.); }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const cameraUniform = gl.getUniformLocation(program,'camera');
  const focalUniform = gl.getUniformLocation(program,'focal');
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,geometry.byteLength,gl.DYNAMIC_DRAW);
  for (const [name,offset] of [['point',0],['tint',12]]) {
    const attribute = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,24,offset);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  return () => {
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(cameraUniform,camera.x,camera.y,camera.z,camera.slope);
    gl.uniform2f(focalUniform,focalX,focalY);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,geometry.subarray(0,cursor));
    gl.drawArrays(gl.TRIANGLES,0,cursor/6);
  };
}
function createCanvasRenderer() {
  if (gl) {
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    canvas = replacement;
    gl = null;
  }
  let ctx;
  try { ctx = canvas.getContext('2d',{alpha:true}); } catch {}
  if (!ctx) return null;
  const projected = new Float32Array(geometry.length);
  const triangles = new Int32Array(geometry.length/18);
  const depthAt = i => (projected[i+2]+projected[i+8]+projected[i+14])/3;
  return foreground => {
    const width = canvas.width;
    const height = canvas.height;
    const halfWidth = width*.5;
    const halfHeight = height*.5;
    const near = .48;
    ctx.clearRect(0,0,width,height);
    let count = 0;
    for (let i=0; i<cursor; i+=6) {
      const dz = geometry[i+2]-camera.z;
      const dy = geometry[i+1]-camera.y;
      projected[i] = (geometry[i]-camera.x-camera.slope*dz)*focalX;
      projected[i+1] = (dy*pitchCos+dz*pitchSin)*focalY;
      projected[i+2] = dz*pitchCos-dy*pitchSin;
    }
    for (let i=0; i<cursor; i+=18) {
      if (Math.max(projected[i+2],projected[i+8],projected[i+14]) > near) triangles[count++] = i;
    }
    triangles.subarray(0,count).sort((a,b) => Number(a>=foreground)-Number(b>=foreground) || depthAt(b)-depthAt(a));
    for (let n=0; n<count; n++) {
      const i = triangles[n];
      const fog = clamp((depthAt(i)-28)/172,0,1)*.70;
      const r = Math.round(lerp(geometry[i+3],.64,fog)*255);
      const g = Math.round(lerp(geometry[i+4],.39,fog)*255);
      const b = Math.round(lerp(geometry[i+5],.52,fog)*255);
      ctx.fillStyle = ctx.strokeStyle = 'rgb('+r+','+g+','+b+')';
      ctx.beginPath();
      for (let j=0; j<3; j++) {
        const offset = i+j*6;
        const previous = i+((j+2)%3)*6;
        const depth = projected[offset+2];
        const pastDepth = projected[previous+2];
        if ((depth >= near) !== (pastDepth >= near)) {
          const blend = (near-pastDepth)/(depth-pastDepth);
          ctx.lineTo(halfWidth*(1+lerp(projected[previous],projected[offset],blend)/near),
            halfHeight*(1-lerp(projected[previous+1],projected[offset+1],blend)/near));
        }
        if (depth >= near) ctx.lineTo(halfWidth*(1+projected[offset]/depth),halfHeight*(1-projected[offset+1]/depth));
      }
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = .6;
      ctx.stroke();
    }
  };
}
function drawScene(distance, renderer, hardware) {
  const width = game.clientWidth;
  const height = game.clientHeight;
  const resolution = Math.min(window.devicePixelRatio || 1,1.65,(hardware ? 1400 : 970)/width,(hardware ? 1050 : 720)/height);
  const pixelWidth = Math.round(width*resolution);
  const pixelHeight = Math.round(height*resolution);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    if (hardware) gl.viewport(0,0,pixelWidth,pixelHeight);
  }
  const aspect = width/height;
  const lobby = dash.phase === 'lobby';
  focalX = Math.min(1.76,1.68/aspect);
  focalY = focalX*aspect;
  camera.x = lobby && aspect > 1 ? -4.7 : 0;
  camera.y = aspect < .86 ? 5.3 : 5.0;
  camera.z = aspect < .86 ? -10.8 : -12.8;
  road.distance = distance;
  road.x = roadBend(distance);
  road.tangent = (roadBend(distance+1)-roadBend(distance-1))*.5;
  camera.slope = lobby ? -.018 : 0;
  cursor = 0;
  background(distance);
  track(distance);
  drawObjects(distance);
  const foreground = cursor;
  playerCar(drawImpact());
  renderer(foreground);
}

function run() {
  let renderer;
  try {
    if (gl) renderer = createRenderer();
  } catch (error) {
    console.error(error);
  }
  let useHardware = Boolean(renderer);
  function unavailable() {
    hud.loadingMessage.textContent = 'Pist açılamadı. Oyunu güncel bir tarayıcıda açmayı dene.';
    send('unavailable');
  }
  function useCanvas() {
    useHardware = false;
    renderer = createCanvasRenderer();
  }
  if (!renderer) useCanvas();
  if (!renderer) return unavailable();

  let lastDraw = 0;
  let announced = false;
  if (useHardware) canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault();
    useCanvas();
  });
  function frame(now) {
    if (!renderer) return unavailable();
    const dt = previousFrame ? Math.max(0,(now-previousFrame)/1000) : 0;
    previousFrame = now;
    if (dash.phase === 'count') {
      const remaining = (dash.raceFrom-now)/1000;
      const digit = Math.ceil(remaining);
      if (digit !== dash.lastCount && digit > 0) {
        hud.count.textContent = digit>3 ? '…' : digit;
        dash.lastCount = digit;
        audio.cue(310,380);
      }
      if (remaining <= 0) {
        dash.phase = 'race';
        dash.speed = 17;
        hud.count.hidden = false;
        hud.count.textContent = 'BAŞLA!';
        hud.count.classList.add('go');
        hud.prompt.hidden = false;
        audio.cue(500,850,.17);
        audio.start();
      }
    } else if (dash.phase === 'race') {
      const targetTime = clamp((now-dash.raceFrom)/1000,0,duration);
      if (!hud.count.hidden && targetTime >= .47) hud.count.hidden = true;
      while (targetTime > dash.elapsed && dash.phase === 'race') {
        const step = Math.min(.045,targetTime-dash.elapsed);
        dash.x = lerp(dash.x,laneAt(dash.lane),1-Math.exp(-step*12));
        updateRace(step);
      }
      if (now-lastHud >= 78) {
        updateHud();
        lastHud = now;
      }
    }
    if (dash.phase === 'lobby') idleDistance += Math.min(dt,.07)*7;
    const delta = laneAt(dash.lane)-dash.x;
    if (dash.phase === 'count') dash.x += delta*(1-Math.exp(-dt*12));
    dash.steering = lerp(dash.steering,delta,1-Math.exp(-dt*9));
    if (game.clientWidth && game.clientHeight && (!announced || useHardware || now-lastDraw >= (dash.phase === 'race' ? 24 : 34))) {
      try {
        drawScene(dash.phase === 'lobby' ? idleDistance : dash.distance,renderer,useHardware);
      } catch (error) {
        console.error(error);
        if (!useHardware) return unavailable();
        useCanvas();
        requestAnimationFrame(frame);
        return;
      }
      lastDraw = now;
      if (!announced) {
        announced = true;
        send('ready');
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
run();
