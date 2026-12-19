// The frozen route order is the only shared position scale. Never interpret
// a legacy school completion ID (1000–1999) as a thematic completion.
export function unifiedFrontier(order,path,schoolDone=[],thematicDone=[],startChapter=null){
 const positions=new Map(order.map((id,i)=>[Number(id),i+1]));
 const cefrStart={A1:1000,A2:1120,B1:1312,B2:1348};
 const grade=Number(path?.startGrade)||1;
 const schoolStart=order.find(id=>id>=210000&&Math.floor((id-200000)/10000)===grade);
 const schoolEntry=path?.mode==='grade'||(path?.legacy&&path?.startCefr==='A1'&&grade>1);
 const start=positions.get(Number(startChapter))||(schoolEntry?positions.get(schoolStart):positions.get(cefrStart[path?.startCefr]))||1;
 let highest=0;
 for(const id of schoolDone||[])if(Number(id)>=210000)highest=Math.max(highest,positions.get(Number(id))||0);
 for(const id of thematicDone||[])highest=Math.max(highest,positions.get(Number(id))||0);
 return Math.min(order.length,Math.max(start,highest+1));
}
export function unifiedStopAllowed(order,frontier,id){
 const index=order.indexOf(Number(id));
 return index>=0&&index+1<=frontier;
}
