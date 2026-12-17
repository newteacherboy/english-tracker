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
  return found;
}

export function matchBlanks(lines,rect,values) {
  const [l,t,w,h]=rect;
  const inside=lines.filter(p=>p.x>=l && p.x<l+w && p.y>t+.009 && p.y<t+h);
  const dots=inside.filter(p=>p.dotted);
  const matches=dots.length===values.length?dots:inside;
  if(!values.length || matches.length!==values.length)return [];
  matches.sort((a,b)=>a.y-b.y);
  const ordered=[];
  while(matches.length){
    const y=matches[0].y;
    const row=matches.filter(p=>p.y-y<.009);
    ordered.push(...matches.splice(0,row.length).sort((a,b)=>a.x-b.x));
  }
  return ordered.map((p,i)=>{
    const value=String(values[i]).replace(/^(?:\d+[a-z]?|[a-z])\s*·\s*/i,'');
    const size=Math.min(.021,p.width/(.68*value.length+1));
    return size<.009 ? null : {value,x:p.x,y:p.y-size*.39,size,style:'blank'};
  });
}
