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

 function compose({grade,unitTitle,questions,images,brandImage},createPDF){
  const {labels,printable}=window.DMTeacherWorksheetQuestions;
  const {blocks,answers}=printable(questions);
  const measure=createPDF(), size=grade<=3?3.9:3.6;
  const units=[...new Set(questions.map(question=>question.unit))];
  const titles=units.map(unitTitle).join(' / ');
  const level=['A1','A2','B1','B2'].includes(grade);
  const subtitle=(level?grade+' seviyesi':grade+'. sınıf')+' · '+(titles.length<=170?titles:units.length+(level?' tema':' ünite'));
  function layout(key){
   const title=key?'Cevap Anahtarı':'İngilizce Çalışma Kâğıdı';
   const pages=[],items=key?answers:blocks;
   let page,y,top,col,x,edge;
   const text=(value,x,y,size=3.6,style='normal',color='#20222b')=>page.push({type:'text',value,x,y,size,style,color});
   const line=(x,y,x2,y2=y,color='#c9cbd0')=>page.push({type:'line',x,y,x2,y2,color});
   function wrap(value,space,em,style='normal'){
    measure.setFont('WorksheetNoto',style).setFontSize(em*pt);
    return measure.splitTextToSize(String(value),space);
   }
   function paragraph(value,x,y,space,em,style='normal'){
    const lines=wrap(value,space,em,style);
    for(const [index,value] of lines.entries())text(value,x,y+index*(em+.85),em,style);
    return y+lines.length*(em+.85);
   }
   function column(index){col=index;x=left+col*(columnWidth+gap);edge=x+columnWidth;y=top;}
   function newPage(first){
    page=[];
    text('Diji-Medu',left,10,3.4,'bold','#c4313b');
    text(title,left,18,5.2,'bold','#224e57');
    y=paragraph(subtitle,left,24,right-left,3.2)+1;
    if(!key&&first){
     text('Ad Soyad',left,y,3.4);line(35,y,106,y);
     text('Sınıf',113,y,3.4);line(125,y,146,y);
     text('Tarih',152,y,3.4);line(165,y,right,y);y+=6;
    }
    line(left,y,right);top=y+6;column(0);
   }
   function image(question,ix,iy,w,h){
    const media=images.get(question.src);
    if(!media)throw Error('Bir soru görseli hazırlanamadı. Önizlemeyi yeniden oluştur.');
    const scale=Math.min(w/media.width,h/media.height),iw=media.width*scale,ih=media.height*scale;
    page.push({type:'image',value:media.value,x:ix+(w-iw)/2,y:iy+(h-ih)/2,width:iw,height:ih});
   }
   function options(choices,startX,available,allowPairs){
    const values=choices.map((choice,i)=>labels[i]+') '+choice);
    const em=size-.15,half=(available-3)/2;
    if(allowPairs&&values.every(value=>wrap(value,half,em).length===1)){
     for(let i=0;i<values.length;i+=2){
      text(values[i],startX,y,em);
      if(i+1<values.length)text(values[i+1],startX+half+3,y,em);
      y+=em+1.2;
     }
    }else for(const value of values)y=paragraph(value,startX,y,available,em);
   }
   function draw(item){
    if(key){y=paragraph(item.number+'. '+item.letter+' · '+item.answer,x,y,columnWidth,size)+1.4;return;}
    if(item.kind==='match'&&item.type){
     const pictured=item.type==='matchImage',em=size-.2,side=(columnWidth-17)/2,rx=edge-side;
     y=paragraph(pictured?'Görselleri sözcüklerle eşleştir.':'Sözcükleri anlamlarıyla eşleştir.',x,y,columnWidth,size,'bold')+3;
     // Each pair bank is printed in two opposing lists, with free space for hand-drawn lines.
     const rowCount=Math.max(item.questions.length,item.choices.length);
     for(let i=0;i<rowCount;i++){
      const q=item.questions[i],choice=item.choices[i],ll=q&&!pictured?wrap(q.number+'. '+q.en,side-4,em):[],rr=choice?wrap(labels[i]+') '+choice,side-4,em):[];
      const rowH=Math.max(pictured&&q?22:0,ll.length*(em+1),rr.length*(em+1),8)+4;
      if(q){
       if(pictured){image(q,x+7,y-3,side-12,20);text(q.number+'.',x,y+8,em,'bold');}
       else ll.forEach((r,j)=>text(r,x,y+3+j*(em+1),em,'bold'));
       text('•',x+side,y+rowH/2-1,em,'bold','#224e57');
      }
      if(choice){
       text('•',rx-4,y+rowH/2-1,em,'bold','#224e57');
       rr.forEach((r,j)=>text(r,rx,y+3+j*(em+1),em));
      }
      y+=rowH;
     }
     y+=1;
    }else if(item.kind==='match'){
     y=paragraph('Görselleri sözcüklerle eşleştir.',x,y,columnWidth,size,'bold')+1;
     const tile=columnWidth/3;
     for(const [index,q] of item.questions.entries()){
      const ix=x+index*tile;
      image(q,ix+1,y,tile-3,22);
      text(q.number+'.',ix+1,y+27,size,'bold');line(ix+9,y+27,ix+tile-3,y+27);
     }
     y+=33;options(item.choices,x+1,columnWidth-1,true);
    }else{
     const typed=!!item.type;
     if(typed&&item.kind!=='picture'){
      const prominent=['missing','scramble','enTr','trEn'].includes(item.type)?size+1.15:size+.55;
      const prompt=item.type==='scramble'?item.prompt.toUpperCase():item.prompt;
      y=paragraph(item.number+'. '+prompt,x,y,columnWidth,prominent,'bold')+.8;
      if(item.instruction)y=paragraph(item.instruction,x+1,y,columnWidth-1,size-.5)+.6;
     }else{
      const heading=item.instruction?item.instruction+' '+item.prompt:item.kind==='quiz'?item.prompt+' – Türkçesini seç.':item.prompt;
      y=paragraph(item.number+'. '+heading,x,y,columnWidth,size,'bold')+1;
     }
     if(item.hint&&!['missing','scramble'].includes(item.type))y=paragraph(item.hint,x+1,y,columnWidth-1,size-.35)+.5;
     if(item.kind==='picture'){
      const imageW=25,start=y;image(item,x,y-2,imageW,24);
      options(item.choices,x+imageW+3,columnWidth-imageW-3,false);
      y=Math.max(y,start+25);
     }else options(item.choices,x+1,columnWidth-1,true);
    }
    line(x,y,edge);y+=4.5;
   }
   function fill(from,limit,stopBeforeLast=false){
    const target=items.length-(stopBeforeLast?1:0);let i=from;
    while(i<target){
     const savedLength=page.length,savedY=y;draw(items[i]);
     if(y<=limit){i++;continue;}
     page.length=savedLength;y=savedY;
     if(col===0){column(1);continue;}
     break;
    }
    return i;
   }
   let index=0;
   do{
    const first=pages.length===0;
    newPage(first);
    const next=fill(index,273);
    if(next===index&&index<items.length)throw Error('Bir soru iki sütunlu sayfaya sığmıyor. Soruyu değiştirip tekrar dene.');
    line(left+columnWidth+gap/2,top-3,left+columnWidth+gap/2,273,'#e0e1e5');
    pages.push(page);index=next;
   }while(index<items.length);
   for(const [index,items] of pages.entries())compactFooter(items,index,pages.length,brandImage);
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
     else if(type==='line')pdf.setDrawColor(item.color||'#848484').setLineWidth(.18).line(x,y,item.x2,item.y2);
     else pdf.setTextColor(item.color||'#20222b').setFont('WorksheetNoto',item.style).setFontSize(item.size*pt).text(value,x,y);
    }
   });
   return pdf.output('blob');
  }
  return {student:layout(false),key:layout(true),blob};
 }

 function compactFooter(items,index,total,brandImage){
  items.push({type:'line',x:12,y:279,x2:198,y2:279,color:'#e2b4b8'},
   {type:'text',value:'Diji-Medu',x:12,y:285,size:3.3,style:'bold',color:'#c4313b'},
   {type:'text',value:'dijimedu.com  ·  app.dijimedu.com',x:37,y:285,size:3,style:'normal',color:'#224e57'},
   {type:'text',value:(index+1)+' / '+total,x:178,y:285,size:3,style:'normal',color:'#546270'});
  if(brandImage){
   const scale=Math.min(12/brandImage.width,12/brandImage.height),w=brandImage.width*scale,h=brandImage.height*scale;
   items.push({type:'image',value:brandImage.value,x:165-w,y:280+(12-h)/2,width:w,height:h});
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
   else if(type==='rect')svg.append(node('rect',{x,y,width:item.width,height:item.height,fill:item.fill||'#fff',stroke:item.stroke||'none','stroke-width':'.22'}));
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
