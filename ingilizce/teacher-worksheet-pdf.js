/* A single paginated layout supplies both the on-screen proof and the vector PDF. */
(() => {
 'use strict';
 const width=210,height=297,left=15,right=195,footer=251,pt=72/25.4;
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
  const measure=createPDF(), size=grade<=3?4.6:4.15;
  const units=[...new Set(questions.map(question=>question.unit))];
  const titles=units.map(unitTitle).join(' / ');
  const subtitle=grade+'. sınıf · '+(titles.length<=170?titles:units.length+' ünite');
  function layout(key){
   const title=key?'Cevap Anahtarı':'İngilizce Çalışma Kâğıdı';
   const pages=[];
   let page,y;
   const text=(value,x,y,size=4.15,style='normal',color='#20222b')=>page.push({type:'text',value,x,y,size,style,color});
   const line=(x,y,x2,y2=y)=>page.push({type:'line',x,y,x2,y2});
   function wrap(value,space,em,style='normal'){
    measure.setFont('WorksheetNoto',style).setFontSize(em*pt);
    return measure.splitTextToSize(value,space);
   }
   function paragraph(value,x,y,space,em,style='normal'){
    const lines=wrap(value,space,em,style);
    for(const [index,value] of lines.entries())text(value,x,y+index*(em+1.2),em,style);
    return y+lines.length*(em+1.2);
   }
   function newPage(){
    page=[];pages.push(page);
    text('Diji-Medu',left,13,3.5,'bold','#c4313b');
    text(title,left,24,6.2,'bold','#224e57');
    y=paragraph(subtitle,left,32,right-left,3.7)+2;
    if(!key&&pages.length===1){
     text('Ad Soyad',left,y);line(40,y,112,y);
     text('Sınıf',119,y);line(131,y,146,y);
     text('Tarih',153,y);line(166,y,right,y);
     y+=7;
    }
    line(left,y,right);y+=9;
   }
   function place(draw){
    const start=y, limit=page.length;
    draw();
    if(y<=footer)return;
    page.length=limit;y=start;
    newPage();draw();
   }
   function image(question,x,y,w,h){
    const media=images.get(question.src);
    if(!media)throw Error('Bir soru görseli hazırlanamadı. Önizlemeyi yeniden oluştur.');
    const scale=Math.min(w/media.width,h/media.height);
    const width=media.width*scale,height=media.height*scale;
    page.push({type:'image',value:media.value,x:x+(w-width)/2,y:y+(h-height)/2,width,height});
   }
   newPage();
   if(key){
    for(const item of answers)place(()=>{
     y=paragraph(item.number+'.  '+item.letter+' · '+item.answer,left,y,right-left,size)+2;
    });
   }else for(const item of blocks)place(()=>{
    const step=size+1.2;
    if(item.kind==='match'){
     y=paragraph('Görselleri sözcüklerle eşleştir.',left,y,right-left,size,'bold');
     for(const [index,q] of item.questions.entries()){
      const x=left+index*60;
      image(q,x,y,48,29);
      text(q.number+'.',x,y+37,size,'bold');line(x+10,y+37,x+37,y+37);
     }
     y+=46;
     for(const [index,choice] of item.choices.entries())y=paragraph(labels[index]+') '+choice,left+2,y,right-left-2,size);
    }else{
     const heading=item.kind==='quiz'?'Türkçe karşılığını işaretle.':item.kind==='blank'?'Boşluğu tamamla.':item.prompt;
     y=paragraph(item.number+'.  '+heading,left,y,right-left,size,'bold')+1;
     if(item.kind!=='picture')y=paragraph(item.prompt,left+4,y,right-left-4,size)+1;
     if(item.hint)y=paragraph(item.hint,left+4,y,right-left-4,size-.45)+1;
     const pictured=item.kind==='picture';
     const x=pictured?left+46:left+4;
     if(pictured)image(item,left,y-3,37,30);
     const start=y;
     for(const [index,choice] of item.choices.entries()){
      y=paragraph(labels[index]+')  '+choice,x,y,right-x,size);
     }
     if(pictured)y=Math.max(y,start+32);
     y+=step-4;
    }
    line(left,y-1,right);y+=7;
   });
   const last=pages[pages.length-1];
   last.push({type:'line',x:left,y:258,x2:right,y2:258,color:'#c4313b'},
    {type:'text',value:'Diji-Medu',x:left,y:266,size:5.2,style:'bold',color:'#c4313b'},
    {type:'text',value:'Oyunlarla İngilizce öğren!',x:left,y:272,size:3.7,style:'normal',color:'#224e57'},
    {type:'text',value:'dijimedu.com',x:left,y:279,size:4,style:'bold',color:'#224e57'});
   if(brandImage){
    const scale=Math.min(27/brandImage.width,25/brandImage.height);
    const w=brandImage.width*scale,h=brandImage.height*scale;
    last.push({type:'image',value:brandImage.value,x:right-w,y:259+(25-h)/2,width:w,height:h});
   }
   for(const [index,items] of pages.entries()){
    items.push({type:'text',value:(index+1)+' / '+pages.length,x:181,y:287,size:3.5,style:'normal'});
   }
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
   else if(type==='line')svg.append(node('line',{x1:x,y1:y,x2:item.x2,y2:item.y2,stroke:item.color||'#848484','stroke-width':'.18'}));
   else{
    const text=node('text',{x,y,'font-size':item.size,'font-family':family,fill:item.color||'#20222b','font-weight':item.style==='bold'?700:400});
    text.textContent=value;svg.append(text);
   }
  }
  return svg;
 }

 window.DMTeacherWorksheetPDF={engine,compose,pageElement};
})();
