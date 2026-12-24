/* A single paginated layout supplies both the on-screen proof and the vector PDF. */
(() => {
 'use strict';
 const width=210,height=297,left=12,right=198,gap=7,columnWidth=(right-left-gap)/2,pt=72/25.4;
 const family='Worksheet Noto';
 const weights={normal:'Regular',bold:'Bold'};
 const requested=(file)=>fetch(file,{signal:AbortSignal.timeout(12000)}).then(response=>{
  if(!response.ok)throw Error('PDF kaynakları yüklenemedi. Tekrar dene.');
  return response.arrayBuffer();
 });
 let enginePromise;
 function engine(){
  enginePromise??=Promise.all([
   new Promise((resolve,reject)=>{
    if(window.jspdf?.jsPDF){resolve(window.jspdf.jsPDF);return;}
    const script=document.createElement('script');
    script.src='vendor/jspdf-2.5.1.min.js';
    script.onload=()=>window.jspdf?.jsPDF?resolve(window.jspdf.jsPDF):reject(Error('PDF aracı açılamadı.'));
    script.onerror=()=>{script.remove();reject(Error('PDF aracı yüklenemedi.'));};
    document.head.append(script);
   }),
   ...Object.values(weights).map(name=>requested('worksheet-fonts/NotoSans-'+name+'.ttf'))
  ]).then(async ([PDF,...buffers])=>{
   const fonts=await Promise.all(buffers.map(async (buffer,index)=>{
    const style=Object.keys(weights)[index];
    const font=new FontFace(family,buffer,{weight:style==='bold'?'700':'400'});
    document.fonts.add(await font.load());
    const bytes=new Uint8Array(buffer);
    let binary='';
    for(let start=0;start<bytes.length;start+=8192)binary+=String.fromCharCode(...bytes.subarray(start,start+8192));
    return {style,base64:btoa(binary),name:'NotoSans-'+weights[style]+'.ttf'};
   }));
   return ()=>{
    const pdf=new PDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
    for(const {style,name,base64} of fonts){
     pdf.addFileToVFS(name,base64);
     pdf.addFont(name,'WorksheetNoto',style);
    }
    return pdf;
   };
  }).catch(error=>{enginePromise=null;throw error;});
  return enginePromise;
 }

 function compose({grade,unitTitle,questions,images,brandImage,selectedUnits,materialIdentity},createPDF){
  const {labels,printable}=window.DMTeacherWorksheetQuestions;
  const {blocks,answers}=printable(questions);
  const measure=createPDF(), span=right-left, bodySize=grade<=3?4.2:3.9;
  const units=selectedUnits||[...new Set(questions.map(q=>q.unit))];
  const topic=units.map(unitTitle).join(' / ');
  const gradeLabel=typeof grade==='number'?grade+'. sınıf':grade;
  const ink='#202c42',muted='#495d70',accent='#963a2c';
  const captions={
   picture:'Görsele uygun sözcüğü işaretle.',
   matchImage:'Her görselin altına doğru sözcüğün harfini yaz.',
   matchText:'Sözcüklerin yanına doğru anlamın harfini yaz.',
   enTr:'Türkçe karşılığını işaretle.',trEn:'İngilizce karşılığını işaretle.',
   missing:'Eksik harfi işaretle.',scramble:'Harfleri sırala ve sözcüğü çizgiye yaz.',
   sentence:'Cümlenin Türkçe karşılığını işaretle.',
   blank:'Cümleyi tamamlayan sözcüğü işaretle.',
   translation:'Verilen anlamın İngilizce karşılığını işaretle.'
  };
  function font(size,style){
   measure.setFont('WorksheetNoto',style).setFontSize(size*pt);
  }
  function length(value,size,style='normal'){
   font(size,style);
   return measure.getTextWidth(value);
  }
  function wrap(value,space,size,style='normal'){
   font(size,style);
   return measure.splitTextToSize(String(value),space);
  }
  function text(list,value,x,y,size=bodySize,style='normal',color=ink){
   list.push({type:'text',value,x,y,size,style,color});
  }
  function line(list,x,y,x2,y2=y){
   list.push({type:'line',x,y,x2,y2,color:'#aebdc9'});
  }
  function paragraph(list,value,x,y,space,size=bodySize,style='normal',center=false){
   for(const part of wrap(value,space,size,style)){
    text(list,part,center?x+(space-length(part,size,style))/2:x,y,size,style);
    y+=size+1.1;
   }
   return y;
  }
  function image(list,q,x,y,w,h){
   const media=images.get(q.src);
   if(!media)throw Error('Bir soru görseli hazırlanamadı. Önizlemeyi yeniden oluştur.');
   const scale=Math.min(w/media.width,h/media.height);
   const width=media.width*scale,height=media.height*scale;
   list.push({type:'image',value:media.value,x:x+(w-width)/2,y:y+(h-height)/2,width,height});
  }
  function options(list,choices,x,y,w,center=false){
   const size=bodySize-.12;
   const values=choices.map((choice,i)=>labels[i]+')  '+choice);
   const style=center?'bold':'normal';
   const widest=Math.max(...values.map(v=>length(v,size,style)))+3;
   const columns=widest<=w/values.length?values.length:widest<=w/2?2:1;
   for(let i=0;i<values.length;i+=columns){
    let bottom=y;
    values.slice(i,i+columns).forEach((value,j)=>{
     bottom=Math.max(bottom,paragraph(list,value,x+j*w/columns,y,w/columns-2,size,style,center));
    });
    y=bottom+1;
   }
   return y;
  }
  function matchingRow(item){
   const list=[],count=item.questions.length,tile=span/count;
   let y=options(list,item.choices,left+1,7,span,item.type==='matchImage');
   if(item.type==='matchText'){
    for(const q of item.questions){
     text(list,q.number+'.',left+2,y+4,bodySize,'bold',accent);
     line(list,left+11,y+5,left+23);
     y=paragraph(list,q.en,left+27,y+4,span-30,bodySize,'bold')+1;
    }
   }else{
    item.questions.forEach((q,i)=>{
     const x=left+i*tile;
     image(list,q,x+2,y,tile-4,25);
     text(list,q.number+'.',x+tile/2-10,y+31,4,'bold',accent);
     line(list,x+tile/2,y+32,x+tile/2+11);
    });
    y+=37;
   }
   return {list,height:y};
  }
  function cell(q,type,x,w){
   const list=[];
   text(list,q.number+'.',x+1,9,4,'bold',accent);
   if(type==='answer'){
    return {list,height:paragraph(list,(q.type==='scramble'?'':q.letter+' · ')+q.answer,x+10,9,w-12,3.75)+1};
   }
   if(type==='picture'){
    image(list,q,x+10,2,w-20,25);
    return {list,height:options(list,q.choices,x+2,34,w-3)};
   }
   const prompt=q.prompt.replace(/^___\s*=\s*/,'');
   if(type==='blank'||type==='sentence'){
    const end=paragraph(list,prompt,x+10,9,71,4.3,'bold');
    const bottom=q.hint?paragraph(list,q.hint,x+10,end,71,3.45):end;
    return {list,height:Math.max(bottom,options(list,q.choices,x+86,9,w-87))+1};
   }
   const value=type==='scramble'?prompt.replace(/\s+/g,' ').toUpperCase():type==='missing'?[...prompt].join(' '):prompt;
   const y=paragraph(list,value,x+10,10,w-13,5.1,'bold',true);
   if(type==='scramble'){
    line(list,x+9,y+5,x+w-5);
    return {list,height:y+11};
   }
   return {list,height:options(list,q.choices,x+2,y+4,w-3)};
  }
  function rowsFor(key){
   const rows=[],items=key?answers:blocks;
   const typeOf=q=>key?'answer':q.kind==='match'?q.type||'matchImage':
    /^___\s*=/.test(q.prompt)?'trEn':q.type||(q.kind==='quiz'?'enTr':q.kind);
   for(let i=0;i<items.length;){
    const item=items[i++],type=typeOf(item);
    if(!key&&item.kind==='match'){
     rows.push({...matchingRow(item),type,heading:true});
     continue;
    }
    const pairable=q=>q&&typeOf(q)===type&&!['sentence','blank'].includes(type)&&
     (key||q.choices.every(v=>length(v,bodySize)<columnWidth-12)&&
      (type==='picture'||length(q.prompt,5.1,'bold')<columnWidth-12));
    const pair=pairable(item)&&pairable(items[i]);
    const row=cell(item,type,left,pair?columnWidth:span);
    if(pair){
     const second=cell(items[i++],type,right-columnWidth,columnWidth);
     row.height=Math.max(row.height,second.height);
     row.list.push(...second.list);
     line(row.list,105,3,105,row.height-2);
    }
    rows.push({...row,type,heading:!key&&rows.at(-1)?.type!==type});
   }
   return rows;
  }
  let cost=0;
  function layout(key){
   const title=topic+' · '+(key?'Cevap Anahtarı':'Çalışma Kâğıdı');
   const header=[];
   text(header,'DİJİ-MEDU     /     ENGLISH',left,12,3.5,'bold',accent);
   const info=gradeLabel+'     •     '+questions.length+' SORU';
   text(header,info,right-length(info,3.5,'bold'),12,3.5,'bold',muted);
   const titleSize=length(title,7.4,'bold')<=span?7.4:title.length<95?5.6:4.2;
   const start=paragraph(header,title,left,23,span,titleSize,'bold')+2;
   const rows=rowsFor(key),pages=[];
   const heading=(row,first)=>!key&&(first||row.heading);
   const capacity=i=>277-start-(!key&&i===0?9:0);
   // Minimize page count first, then balance the unused space across whole rows.
   const plan=Array(rows.length+1);
   plan[rows.length]={pages:0,cost:0};
   for(let i=rows.length-1;i>=0;i--){
    let used=0;
    for(let j=i;j<rows.length;j++){
     used+=rows[j].height+(heading(rows[j],i===j)?10:0);
     if(used>capacity(i))break;
     const next=plan[j+1];
     if(!next)continue;
     const pages=next.pages+1,cost=next.cost+(capacity(i)-used)**2;
     if(!plan[i]||pages<plan[i].pages||pages===plan[i].pages&&cost<plan[i].cost)
      plan[i]={pages,cost,end:j+1,free:capacity(i)-used};
    }
   }
   if(!key&&plan[0])cost=plan[0].pages*1000000+plan[0].cost;
   let section=-1;
   for(let i=0;i<rows.length;){
    if(!plan[i])throw Error('Bu soru A4 sayfasına sığmıyor. Daha kısa bir soru seç.');
    const {end,free}=plan[i],page=[...header];
    let y=start;
    if(!key&&!i){
     for(const [label,x,a,b] of [['Ad Soyad',12,33,100],['Sınıf',106,119,143],['Tarih',148,162,198]]){
      text(page,label,x,y+1,3.6,'bold',muted);line(page,a,y+2,b);
     }
     y+=9;
    }
    const extra=Math.min(key?1:14,free/(end-i));
    for(let j=i;j<end;j++){
     const row=rows[j];
     if(row.heading)section++;
     if(heading(row,i===j)){
      page.push({type:'rect',x:left,y,width:span,height:10,fill:'#f2f5f8'});
      text(page,String.fromCharCode(65+section),left+4,y+6.8,4.2,'bold',accent);
      text(page,captions[row.type],left+13,y+6.8,4,'bold');
      y+=10;
     }else if(j>i)line(page,left+1,y,right-1);
     const offset=y+extra/2;
     for(const item of row.list){
      const placed={...item,y:item.y+offset};
      if(item.type==='line')placed.y2=item.y2+offset;
      page.push(placed);
     }
     y+=row.height+extra;
    }
    pages.push(page);i=end;
   }
   pages.forEach((page,index)=>{compactFooter(page,index,pages.length,brandImage);if(materialIdentity)window.DMMaterialIdentity?.footer(page,materialIdentity,measure);});
   return {title,pages};
  }
  function blob({title,pages}){
   const pdf=createPDF();
   pdf.setProperties({title,author:'Diji-Medu'});
   pages.forEach((page,index)=>{
    if(index)pdf.addPage();
    for(const item of page){
     const {type,value,x,y}=item;
     if(type==='image')pdf.addImage(value,'JPEG',x,y,item.width,item.height,undefined,'FAST');
     else if(type==='rect')pdf.setFillColor(item.fill).roundedRect(x,y,item.width,item.height,2,2,'F');
     else if(type==='line')pdf.setDrawColor(item.color||'#848484').setLineWidth(.18).line(x,y,item.x2,item.y2);
     else pdf.setTextColor(item.color||'#20222b').setFont('WorksheetNoto',item.style).setFontSize(item.size*pt).text(value,x,y);
    }
   });
   return pdf.output('blob');
  }
  return {student:layout(false),key:layout(true),blob,cost};
 }

 function compactFooter(items,index,total,brandImage){
  items.push({type:'line',x:12,y:279,x2:198,y2:279,color:'#e2b4b8'},
   {type:'text',value:'Diji-Medu',x:26,y:287,size:3.3,style:'bold',color:'#c4313b'},
   {type:'text',value:'dijimedu.com',x:49,y:287,size:3,style:'normal',color:'#224e57'},
   {type:'text',value:(index+1)+' / '+total,x:184,y:287,size:3,style:'normal',color:'#546270'});
  if(brandImage){
   const scale=Math.min(12/brandImage.width,12/brandImage.height),w=brandImage.width*scale,h=brandImage.height*scale;
   items.push({type:'image',value:brandImage.value,x:18-w/2,y:280+(12-h)/2,width:w,height:h});
  }
 }
 function pageElement(items,label){
  const ns='http://www.w3.org/2000/svg';
  const node=(tag,attrs)=>{
   const el=document.createElementNS(ns,tag);
   for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
   return el;
  };
  const svg=node('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':label,class:'dm-ws-paper'});
  svg.append(node('rect',{width,height,fill:'#fff'}));
  for(const item of items){
   const {type,value,x,y}=item;
   if(type==='image')svg.append(node('image',{href:value,x,y,width:item.width,height:item.height}));
   else if(type==='rect')svg.append(node('rect',{x,y,rx:2,width:item.width,height:item.height,fill:item.fill||'#fff',stroke:item.stroke||'none','stroke-width':'.22'}));
   else if(type==='line')svg.append(node('line',{x1:x,y1:y,x2:item.x2,y2:item.y2,stroke:item.color||'#848484','stroke-width':'.18'}));
   else{
    const text=node('text',{x,y,'font-size':item.size,'font-family':family,fill:item.color||'#20222b','font-weight':item.style==='bold'?700:400});
    text.textContent=value;svg.append(text);
   }
  }
  return svg;
 }

 window.DMTeacherWorksheetPDF={engine,compose,pageElement,compactFooter};
})();
