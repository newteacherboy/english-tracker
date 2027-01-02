export function replay(stage,trace,ticks,askedAt,inspect=false){
const po=[],noop=()=>{},mn=noop,gn=noop,fr=noop,Wg=noop,_e=noop,ke=Math.PI,zg=1.76;
const jt=(p,x=0,y=0)=>({position:{x,y},visible:true,rotation:{},scale:{},children:[{},{},{},{}]}),bt=jt,Ue=jt,te=jt,Li=jt,fn={},i={},Xt=()=>({classList:{remove:noop}}),document={querySelector:Xt}
let ee=0,ie=0,He=0,me=0,nc=1,Oi=3,pr=0,yo=0,oi=.11,hr=0,en=0,hi={},$l=0,du=0,ur=[],Zl=[],Yl=[],xo=[],Ui=[],uu,Ni,required,gateHint=-10,ui=false,ai=false,ys=false,Fi=null,vs=0,ci=0,jl=0,vo=0,Jl=0,su=0,Ql=0,over=false,win=false
const mu=w=>{over=true;win=w},dr=x=>Ui.find(([a,b])=>x>=a-.19&&x<=b+.19)?.[2]??-20
function o(x,h,type){xo.push({x,h,type,g:jt(null,x,h),body:jt()})}
function course(stage){
 const zone=Math.floor((stage-1)/5),chapter=(stage-1)%5
 let seed=stage*13291,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let pattern=Array.from({length:7+Math.floor(zone/2)+chapter},(_,j)=>!j&&stage<4?0:Math.floor(rand()*4))
 pattern[pattern.length-2]=3
 return {zone,chapter,style:[0,1,0,2,1,2,2,1,2,2][zone],pattern}
}

let {style:Pt,zone,chapter}=course(stage),t=[],e=[],n=0
let r=course(stage).pattern;
    for (let [c, l] of r.entries()) {
      let h = [[0, 0.55, 0.12, 0.86], [0, 1.22, 0.35, 1.56], [0, 1.4, 0.25, 1.82]][Pt][c % 4], u = n + [[16, 19, 15, 18], [19, 16, 21, 17], [17, 22, 18, 20]][Pt][(c+chapter) % 4]+(stage%3)*.45;
      if (Ui.push([c ? n : -5, u, h]), c && c % 2 === 0) {
        Yl.push(n + 1);
        let x = jt(i, n + 1, h, -0.93);
        Ue(x, 16773053, 0, 1.3, 0, 0.046, 0.066, 2.6), bt(x, 16764210, 0, 2.65, 0, 0.12), te(x, 16721487, 0.48, 2.18, 0, 0.99, 0.65, 0.1, 0.05);
      }
      let f = n + (c === 0 ? 3.6 : 3.4 + c % 3 * 0.8), p = [5, 4, 3][Pt];
      for (let x = 0; x < p; x++) t.push(f + 1.34 * x);
      if (Pt === 1 && t.push(Math.min(u - 5.6, f + 7.8), Math.min(u - 5.6, f + 7.8) + 1.34), Pt === 2 && (t.push(f + 6, f + 7.34), u - f > 15 && t.push(f + 11)), e.push(n+1.45,n+4.75,n+7.1,n+12.4,u-1.15), o(n + 9.55, h, (Pt+(c%3===2?chapter:0))%3), u - n >= 19 && o(u - 5.5, h, Pt), l === 0) {
        n = u + 3.45 + Pt * 0.28;
        continue;
      }
      if (l === 3) {
        let x = u + 3.1 + Pt * 0.35;
        Ui.push([x, x + 8.4, h]);
        let m = jt(fn, x + 4.2, h, 0);
        if (!Pt) for (let b = -2; b <= 2; b++) Ue(m, 16724042, b * 0.4, 0.42, 0, 0.018, 0.24, 0.88, 8);
        te(m, 5251394, 0, 0.065, 0, 2.26, 0.16, 1, 0.06);
        let d = jt(m);
        if (Pt === 1) for (let b = -2; b <= 2; b++) Ue(d, _e(16730131, -1), b * 0.39, 1, 0, 0.025, 0.39, 2.3 - 0.28 * Math.abs(b)), bt(d, _e(16771904, -1), b * 0.39, 0.48, 0.21, 0.24, 0.61, 0.22);
        if (Pt === 2) {
          for (let b = -1; b <= 1; b += 2) {
            let T = jt(d, b * 1.52, 0, 0);
            bt(T, 13436521, 0, 0, 0, 0.43);
            for (let S = 0; S < 8; S++) Ue(T, 16762436, 0.46 * Math.sin(S * ke / 4), 0.46 * Math.cos(S * ke / 4), 0, 0, 0.14, 0.36, 7).rotation.z = -S * ke / 4;
          }
          te(d, 5453199, 0, 0, -0.12, 3, 0.14, 0.19), d.position.y = 1.48, Li(m, 16745983, 0, 1.48, -0.42, 1.52, 0.024);
        }
        Zl.push([x + 4.2, h, d]), n = x + 11.7 + Pt * 0.26;
        continue;
      }
      let g = Pt === 2 ? 2 + c % 2 : Pt === 1 || c % 3 === 2 ? 2 : 1;
      for (let x = 0; x < g; x++) {
        let m = u + 5.25 + x * 6.25, d = jt(fn, m, h, 0), b = l === 2 && x === 0, T = 3.42 - 0.055*zone - .065*chapter;
        te(d, 5318986, 0, -0.38, 0, T, 0.66, 2, 0.18), te(d, b ? 16736816 : 50669, 0, -0.12, 0, T + 0.09, 0.26, 2.08, 0.1);
        for (let S = -1; S <= 1; S++) te(d, 16773821, S * 0.59, -0.41, 1, 0.21, 0.21, 0.07, 0.03).rotation.z = 0.78;
        ur.push({ g: d, mid: m, h, width: T, fall: b, age: -1, axis: Pt === 1 ? 0 : (c + x) % 2 });
      }
      n = u + 10.5 + (g - 1) * 6.25;
    }
    Ui.push([n, n + 13, 0]), Ni = n + 7, uu = t[5 + Math.floor(Math.random() * (t.length - 5))], Xt("name").textContent = "\u3000" + po[Pt], document.querySelector("header b").textContent = "1\u2013" + (Pt + 1);

 if(chapter===4)o(n+3.2,0,Pt)
 required=Math.ceil(e.length*(.32+.024*zone+.02*chapter))
 uu=t[5+(stage*17)%(t.length-5)]

let _o=t.map(x=>({x,y:dr(x)+3.24,g:jt()})),xs=e.map((x,j)=>jt(null,x,dr(x)+(j%5===1?4.81:j%5===4?1.94:1.02)))
  function vr() {
    hi = {}, hr = 0;
    for (let i of ["up", "left", "right"]) Xt(i).classList.remove("down");
  }
  function Gg(i) {
    $l++, fr(i.x, i.y);
    let t = ($l - 1) % 5;
    (t === 0 || t === 4) && (ui ? (ci = 13, gn("\xC7ift z\u0131plama  \xB7  13 sn")) : (ui = true, gn("Kalkan  \xB7  Bir darbeyi engeller"))), t === 1 && (ci = 13, gn("\xC7ift z\u0131plama  \xB7  13 sn")), t === 2 && (vs = 18, gn("Kristal m\u0131knat\u0131s\u0131  \xB7  18 sn")), t === 3 && (Oi < 3 ? (Oi++, gn("+1 can")) : (en = 9, gn("Yenilmezlik  \xB7  9 sn"))), Wg(i, t === 2 ? 2 : t === 3 ? en > 2 ? 3 : 4 : t === 1 || ci === 13 ? 1 : 0), i.x === uu && Jl >= su && (ys = true, su = Jl + 120);
  }
  function Xl(i = false) {
    if (!(!i && en > 0)) {
      if (!i && ui) {
        ui = false, en = 2, mn(205), fr(ee, ie + 1), gn("Kalkan darbeyi emdi!");
        return;
      }
      if (Oi--, jl++, mn(120), !Oi) return mu(false);
      ee = yo, ie = dr(ee), He = 0, en = 2, oi = 0.12, ai = false, Fi = null, vr(), gn("Kontrol noktas\u0131na d\xF6nd\xFCn"), ur.forEach((t) => t.age = -1);
    }
  }
  function Zg(i) {
    me += i, Jl += i, Ql += i, en -= i, hr -= i, oi -= i, vs -= i, ci -= i;
    for (let s of ur) {
      let r = s.g.position, a = r.x, o = r.y;
      s.age >= 0 && (s.age += i), s.age > 3.4 && (s.age = -1), r.x = s.mid + (s.fall ? s.age >= 0 && s.age < 0.72 ? 0.06 * Math.sin(52 * me) : 0 : s.axis ? 0.94 * Math.sin(2 * me + s.mid) : 0), r.y = s.h + (s.fall ? -14 * Math.max(0, s.age - 0.72) ** 2 : s.axis ? 0 : 0.79 * Math.sin(2 * me + s.mid)), Fi === s && (ee += r.x - a, ie += r.y - o);
    }
    hr > 0 && (oi > 0 || ci > 0 && !ai) && (ai = oi <= 0, He = ai ? 10.8 : 16.25, oi = hr = 0, Fi = null, mn(ai ? 510 : 340));
    let t = +!!hi.right - +!!hi.left;
    t && (nc = t), ee = Math.max(-2, ee + t * 6.4 * i);
    let e = dr(ee), n = ie;
    He -= 32 * i, ie += He * i;
    for (let s of _o) if (Math.abs(ee - s.x) < 0.85) {
      let r = s.y + 0.665;
      if (He <= 0 && n >= r - 0.035 && ie <= r && (e = Math.max(e, r)), s.spent) continue;
      let a = s.y - 0.62 - zg;
      if (He > 0 && n <= a && ie >= a) {
        ie = a, He = -1, s.spent = true, s.bump = me, s.g.children[2].material = _e(4415899), s.g.children[1].material = _e(2377074), s.g.children[3].material = _e(1385800), mn(590), Gg(s);
        break;
      }
    }
    Fi = null;
    for (let s of ur) {
      let r = s.g.position;
      Math.abs(r.x - ee) < s.width / 2 + 0.16 && n >= r.y - 0.043 && ie <= r.y && He <= 0 && r.y > e && (Fi = s, e = r.y, s.fall && s.age < 0 && (s.age = 0, mn(155)));
    }
    if (He <= 0 && n >= e - 0.05 && ie <= e && (ie = e, He = 0, oi = 0.11, ai = false), ie < -2.9) return Xl(true);
    for (let s of Yl) ee >= s && yo < s && (yo = s, gn("\u2691  Kontrol noktas\u0131"), mn(560));
    for (let s of xs) s.visible && Math.hypot(ee - s.position.x, ie + 0.88 - s.position.y) < (vs > 0 ? 4.7 : 1.44) && (s.visible = false, pr++, fr(s.position.x, s.position.y), mn(830));
    for (let [s, r, a] of Zl) {
      let o = Math.abs(ee - s) < 1.2 && ie < r + 0.78;
      if (Pt === 1 && (a.scale.y = 0.04 + Math.max(0, Math.sin(2.2 * me + s)) * 1.25, o = Math.abs(ee - s) < 1.16 && ie < r + a.scale.y * 2.02 && a.scale.y > 0.1), Pt === 2) {
        let c = a.rotation.z = me * 2.55 + s;
        o = [1, -1].some((l) => Math.hypot(ee - s - l * 1.52 * Math.cos(c), ie + 0.75 - r - 1.48 - l * 1.52 * Math.sin(c)) < 1.15);
      }
      if (o && en <= 0) return Xl();
    }
    for (let s of xo) if (s.g.visible) {
      let r = me * 2.44 + s.x, a = s.type, o = s.g.position;
      o.x = s.x + (a === 0 ? 1.48 * Math.tanh(Math.sin(r * 0.78) * 2.6) : a === 1 ? 1.02 * Math.sin(r) : 1.55 * Math.cos(r));
      let c = a === 1 ? 1.43 * Math.max(0, Math.sin(r)) ** 2 : a === 2 ? 0.53 + 0.52 * Math.sin(r * 1.6) : 0;
      s.body.position.y = c, s.body.rotation.z = 0.095 * Math.sin(r * 3);
      let l = s.h + c + 0.99;
      if (Math.abs(o.x - ee) < 0.97 && ie <= l + 0.09 && ie > s.h + c - 1.38) {
        if (He < 0 && n > l - 0.47) s.g.visible = false, ie = l, He = hi.up ? 14 : 10.4, oi = 0, vo++, ai = false, fr(o.x, l), mn(480), gn("\u2726  Yarat\u0131k yenildi!  \xD7 " + vo);
        else if (en <= 0 && Math.abs(o.x - ee) < 0.78 && ie < l - 0.12) return Xl();
      }
    }
    if(ee>=Ni-.28){
 if(pr>=required&&(chapter!==4||!xo.at(-1).g.visible))mu(true)
 else{ee=Ni-.29;if(me-gateHint>1){gateHint=me;gn(pr<required?'Eksik elmas  ◆ '+(required-pr)+' · Geri dön':'Taçlı muhafızın üstüne atla!')}}}

  }

if(inspect)return {Ui,ur,xo,Ni,required,xs,chapter,Zl,_o,step(mask){input(mask);return {ee,ie,He,Oi,pr,win,over,Fi,oi,me,yo}}}
function input(mask){hi={left:mask&1,right:mask&2,up:mask&4};if(mask&8)hr=.16;Zg(.008)}
let cursor=0,mask=0
for(let k=0;k<ticks;k++){
 if(over)return null
 if(k===askedAt){if(!ys)return null;ui=true;ys=false}
 if(Math.floor(trace[cursor]/16)===k)mask=trace[cursor++]%16
 input(mask)
}
return win&&cursor===trace.length?{diamonds:pr,ticks}:null
}
