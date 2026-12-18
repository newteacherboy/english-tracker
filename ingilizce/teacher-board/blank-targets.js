// Scan the decoded page once, independently of the board zoom and pen canvas.
export function blankTargets(image) {
  if (!image?.naturalWidth) return [];
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.min(1350,image.naturalWidth);
  const h=canvas.height=Math.round(w*image.naturalHeight/image.naturalWidth);
  const ctx=canvas.getContext('2d');
  if (!ctx) return [];
  let pixels;
  try {
    ctx.drawImage(image,0,0,w,h);
    pixels=ctx.getImageData(0,0,w,h).data;
  } catch { return []; }
  finally { canvas.width=canvas.height=0; }
  const ink=new Uint8Array(w*h);
  for(let i=0;i<ink.length;i++){
    const p=i*4;
    ink[i]=pixels[p]+pixels[p+1]+pixels[p+2]<585 && pixels[p+3]>120;
  }
  const clearance=Math.max(3,Math.round(w*.004));
  const gap=Math.max(4,Math.round(w*.006));
  const found=[];
  for(let y=clearance;y<h-clearance;y++){
    const row=y*w;
    let start=-1,end=-1,runs=0,count=0;
    for(let x=0;x<=w;x++){
      if(x<w && ink[row+x] && !ink[row+x-clearance*w] && !ink[row+x+clearance*w]){
        if(start<0)start=x;
        if(x>end+1 || !count)runs++;
        end=x;count++;
        continue;
      }
      if(start<0 || (x-end<=gap && x<w))continue;
      const length=end-start+1;
      const dotted=runs>=6 && count>=length*.13 && count<=length*.84;
      if(length>=w*.041 && length<=w*.88 && (dotted || count>=length*.96)){
        // Exclude text strokes, photograph edges and shaded blocks.
        let noise=0;
        for(let j=start;j<=end;j++){
          noise+=ink[row+j-clearance*w]+ink[row+j+clearance*w];
        }
        if(noise<length*.09){
          const cx=(start+end)/2;
          let old;
          for(let k=found.length-1;k>=0 && y-found[k].row<=clearance;k--){
            if(Math.abs(found[k].cx-cx)<length*.2){old=found[k];break;}
          }
          if(!old || old.length<length){
            const line={cx,row:y,length,x:cx/w,y:y/h,width:length/w,dotted};
            if(old)Object.assign(old,line);else found.push(line);
          }
        }
      }
      start=end=-1;runs=count=0;
    }
  }
  return found.concat(emptyBoxes(ink,w,h));
}

// Detect a box by its four edges. Ignore lettering, table cells and filled icons.
function emptyBoxes(ink,w,h){
  const boxes=[];
  const min=Math.max(8,Math.round(w*.015)),max=Math.round(w*.05);
  function edge(x,y,dx,dy,length){
    let hits=0;
    for(let i=0;i<length;i++){
      const p=(y+dy*i)*w+x+dx*i,delta=dx?w:1;
      hits+=ink[p]||ink[p-delta]||ink[p+delta];
    }
    return hits>=length*.78;
  }
  for(let y=2;y<h-min-2;y++){
    for(let x=2;x<w-min-2;x++){
      const p=y*w+x;
      if(!ink[p]||ink[p-1]||ink[p-w])continue;
      let width=1;
      while(width<=max && ink[p+width])width++;
      if(width<min || width>max || x+width>=w-2)continue;
      const cx=x+(width>>1);
      for(let height=Math.max(min,Math.floor(width*.52));height<Math.min(h-y-2,max,width*1.65);height++){
        if(!ink[(y+height)*w+cx] || !edge(x,y+height,1,0,width) ||
          !edge(x,y,0,1,height) || !edge(x+width-1,y,0,1,height))continue;
        let filled=0;
        for(let a=2;a<7;a++)for(let b=2;b<7;b++)
          filled+=ink[(y+Math.floor(height*a/8))*w+x+Math.floor(width*b/8)];
        if(filled<2 && !boxes.some(r=>Math.abs(r.x*w-cx)<width*.5 && Math.abs(r.y*h-y-height/2)<height*.5))
          boxes.push({x:cx/w,y:(y+height/2)/h,width:width/w,box:true});
        break;
      }
    }
  }
  return boxes;
}

function ordered(points){
  const pending=[...points].sort((a,b)=>a.y-b.y),result=[];
  while(pending.length){
    const first=pending[0];
    const count=pending.filter(p=>p.y-first.y<.007).length;
    result.push(...pending.splice(0,count).sort((a,b)=>a.x-b.x));
  }
  return result;
}

// Only select a repeated shape when there is one unambiguous set of targets.
function repeated(points,n){
  if(points.length===n)return points;
  if(n<2 || points.length<n)return [];
  const groups=new Map();
  for(const p of points){
    const candidates=points.filter(q=>Math.abs(q.width-p.width)<Math.max(.004,p.width*.075));
    if(candidates.length===n)groups.set(candidates.map(q=>points.indexOf(q)).join(','),candidates);
  }
  return groups.size===1?[...groups.values()][0]:[];
}

let metrics;
export function fitBlank(value,x,y,width,limit=.021){
  if(!value || !(width>0))return null;
  metrics??=globalThis.document?.createElement('canvas').getContext?.('2d');
  if(metrics)metrics.font='800 100px system-ui';
  const em=metrics?metrics.measureText(value).width/100:value.length*.68;
  const room=Math.min(width,2*x,2*(1-x));
  const size=Math.min(limit,room/(em+.32));
  if(size<.008)return null;
  return {value,x,y,width:room,size,style:'blank',verified:true};
}

export function matchBlanks(lines,rect,values) {
  const [l,t,w,h]=rect;
  const inside=lines.filter(p=>p.x>=l && p.x<l+w && p.y>t+.006 && p.y<t+h);
  const items=values.map((v,i)=>({i,value:String(v).replace(/^(?:\d+[a-z]?|[a-z])\s*·\s*/i,'').split(' → ').at(-1)}))
    .filter(({value})=>!/^\(?extra(?: one)?\)?[.!]?$/i.test(value));
  const count=items.length;
  if(!count)return [];
  const small=items.every(({value})=>/^(?:[a-z0-9✓√×✗]{1,2}|true|false)$/i.test(value));
  const boxes=inside.filter(p=>p.box);
  const rules=inside.filter(p=>!p.box && !boxes.some(b=>Math.abs(p.x-b.x)<.01 && Math.abs(p.y-b.y)<.021));
  let chosen=small?repeated(boxes,count):[];
  if(!chosen.length)chosen=repeated(rules.filter(p=>p.dotted),count);
  if(!chosen.length)chosen=repeated(rules,count);
  if(!chosen.length)return [];
  const points=[];
  ordered(chosen).forEach((p,index)=>{
    const {i,value}=items[index];
    const answer=p.box && /^(true|false)$/i.test(value)?value[0].toUpperCase():value;
    const result=fitBlank(answer,p.x,p.y,p.width,p.box ? .018 : .021);
    if(result && !p.box)result.y-=result.size*.36;
    points[i]=result;
  });
  return points;
}
