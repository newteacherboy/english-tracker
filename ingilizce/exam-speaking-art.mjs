// Original print-friendly pictograms. Canvas paths keep the PDF independent of network and emoji fonts.
const categories=[
 ['station',/^space station/i],
 ['planet',/^(?:earth|mars|saturn|planet|moon)(?:$|[: ])/i],
 ['bird',/^(?:bird|duck|parrot|eagle)/i],
 ['deer',/^(?:deer|reindeer)/i],
 ['turtle',/^(?:sea turtle|turtle)/i],
 ['clinic',/^(?:pharmacy|hospital|clinic|nurse)/i],
 ['post',/^(?:post office|letter|mail)/i],
 ['transit',/^(?:metro|tram)/i],
 ['weather',/^(?:heavy rain|rain|dry summer|weather)/i],
 ['solar',/^(?:solar|wind|energy)/i],
 ['flag',/^(?:flag|national day|national celebration)/i],
 ['person',/^(?:student [ab]|person [ab]|friend [ab]|character [ab]|[ab](?:$|:)|teen|grandparent|classmate|visitor|worker|role model|counsellor)/i],
 ['basket',/basket/i],
 ['plate',/plate|serve/i],
 ['book',/e-book/i],
 ['tablet',/tablet|e-book|quiz app|digital flashcard|smartphone|phone|messaging|app:/i],
 ['board',/smart board|interactive board|whiteboard|board:|classroom projector/i],
 ['computer',/computer|laptop|online dictionary|website|digital|online|virtual|screen|catalogue/i],
 ['music',/music|concert|orchestra|guitar|band|jazz|rock|folk|pop:/i],
 ['sport',/sport|basketball|football|team games|chess|climbing|rafting|canoe/i],
 ['book',/library|book|reading|notes|dictionary|study|school subject|homework|quiz/i],
 ['art',/art|drawing|poster|project|exhibition|design/i],
 ['clock',/\d\d:\d\d|morning|noon|afternoon|evening|routine|deadline|schedule|saturday|sunday|monday|friday/i],
 ['bag',/bag|scarf|coat|shirt|clothes|outfit/i],
 ['food',/sandwich|soup|pasta|sushi|noodles|rice|bread|cheese|yoghurt|food|meal|cooking|gözleme/i],
 ['fruit',/apple|banana|fruit|tomato|cucumber|vegetable/i],
 ['drink',/juice|drink|bottle/i],
 ['bike',/bike|cycling|cycle lane/i],
 ['bus',/bus|tram|metro|transport|station|commute/i],
 ['home',/house|flat|room|home|furniture|street|garden|neighbourhood/i],
 ['city',/city|town|market|museum|bakery|post office|centre|landmark|capital|ankara|istanbul|i̇stanbul|paris|london|tokyo|cappadocia|antalya/i],
 ['school',/school|class|desk|shelf|teacher|lesson/i],
 ['robot',/robot|rover|invention/i],
 ['space',/space|mars|saturn|moon|planet|orbiter/i],
 ['camera',/camera|film|cinema|photo|video/i],
 ['animal',/elephant|dolphin|deer|turtle|animal|wildlife|bird|duck|fish|mammal/i],
 ['nature',/forest|park|lake|river|wetland|water|green|beach|rain|tree|environment|sea|outdoor|walk/i],
 ['energy',/solar|wind|energy|electricity|light/i],
 ['heart',/health|rest|well-being|feeling|nervous|apolog|help|support|friend|family/i],
 ['recycle',/waste|rubbish|plastic|recycl|clean|repair|reuse/i],
 ['message',/message|letter|invite|call|conversation|feedback|talk|information|sign|question/i],
 ['person',/mina|leo|arda|lina|ege|ece|ali|ada|emir|deniz|alex|mert|seda|mum|dad|grandpa|parent|aunt|uncle|teen|student|person|teacher|selin|maya|luca|james|zeynep|guest|visitor/i]
];
const ink='#244652',green='#3b847a',light='#c9e5df',gold='#f2cc8c',blue='#c8dfec',pink='#edc2b8',paper='#fffdfa';
export function speakingIcon(ctx,content,x,y,w,h){
 if(typeof ctx.arc!=='function'||typeof ctx.save!=='function')return;
 // Prioritise the label, which describes the actual pictured subject.
 const [label,...detail]=String(content).split(/:\s/);
 const choose=t=>categories.find(([,pattern])=>pattern.test(t))?.[0];
 const kind=choose(label)||choose(detail.join(':'))||'message';
 ctx.save();ctx.translate(x+w/2,y+h/2);const k=Math.min(w,h)/100;ctx.scale(k,k);ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';
 const fill=(color)=>{ctx.fillStyle=color;ctx.fill()};const stroke=()=>{ctx.strokeStyle=ink;ctx.stroke()};
 function box(a,b,c,d,color=paper,r=5){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(a,b,c,d,r);else ctx.rect(a,b,c,d);fill(color);stroke()}
 function circle(a,b,r,col=paper){ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);fill(col);stroke()}
 function path(points,col=null,closed=false){ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));if(closed)ctx.closePath();if(col)fill(col);stroke()}
 function line(a,b,c,d){path([[a,b],[c,d]])}
 function note(a,b){circle(a,b,6,ink);line(a+6,b,a+6,b-26);line(a+6,b-26,a+20,b-22)}
 function person(a,b,color=blue,hair=ink){
  const curly=/curly|wavy/i.test(content),long=/long hair/i.test(content),glasses=/glasses/i.test(content);
  if(long)box(a-13,b-34,26,34,hair,8);
  circle(a,b-20,12,gold);
  if(curly)for(let j=0;j<5;j++)circle(a-10+j*5,b-31+(j%2)*2,5,hair);
  else{ctx.fillStyle=hair;ctx.fillRect(a-11,b-32,22,7);}
  if(glasses){circle(a-5,b-20,4,paper);circle(a+5,b-20,4,paper);line(a-1,b-20,a+1,b-20)}
  else{circle(a-4,b-20,1.2,ink);circle(a+4,b-20,1.2,ink)}
  line(a-3,b-14,a+3,b-14);box(a-14,b-7,28,29,color,7);line(a-7,b+22,a-8,b+36);line(a+7,b+22,a+8,b+36);
 }
 function leaf(a,b){path([[a,b+8],[a-12,b-6],[a,b-21],[a+12,b-6]],light,true);line(a,b+8,a,b-13)}
 function windowRow(a,b){for(let j=0;j<3;j++)box(a+j*16,b,10,13,blue,1)}
 function roof(a,b){path([[a-38,b],[a,b-25],[a+38,b]],pink,true)}
 // Small neutral background plate, consistent across pictograms.
 ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);fill('#eaf4f2');
 switch(kind){
 case 'station':box(-10,-27,20,54,paper,3);box(-40,-19,25,38,blue,2);box(15,-19,25,38,blue,2);line(-15,0,15,0);for(const a of [-32,-24,24,32])line(a,-18,a,18);circle(0,-11,5,green);circle(0,11,5,green);break;
 case 'planet':{
  const saturn=/saturn/i.test(content),mars=/mars/i.test(content),moon=/moon/i.test(content);
  if(saturn){ctx.beginPath();ctx.ellipse(0,0,45,16,-.35,0,2*Math.PI);fill(gold);stroke()}
  circle(0,0,saturn?26:35,mars?pink:moon?'#ddd9d0':saturn?gold:blue);
  if(!mars&&!moon&&!saturn){path([[-25,-10],[-10,-28],[5,-20],[8,-8],[-1,1],[-20,10]],green,true);path([[10,4],[25,0],[23,22],[9,31],[4,15]],green,true)}
  else if(moon||mars){circle(-12,-9,7,paper);circle(12,14,5,gold);}
  if(saturn){ctx.beginPath();ctx.ellipse(0,0,45,16,-.35,0,Math.PI);stroke()}break;}
 case 'bird':ctx.beginPath();ctx.ellipse(-1,5,29,19,-.2,0,Math.PI*2);fill(blue);stroke();circle(24,-13,13,gold);path([[34,-14],[46,-10],[34,-5]],pink,true);circle(27,-17,2,ink);path([[-23,1],[-42,-10],[-31,11]],blue,true);path([[-13,-4],[10,2],[-9,15]],light,true);line(0,22,0,36);line(13,22,13,36);break;
 case 'deer':box(-30,-4,57,29,gold,10);circle(29,-21,13,gold);line(20,-29,12,-43);line(32,-32,39,-45);line(13,-39,5,-37);line(39,-43,45,-37);circle(33,-24,2,ink);for(const a of [-25,-10,11,24])line(a,25,a,42);break;
 case 'turtle':ctx.beginPath();ctx.ellipse(-2,0,31,23,0,0,Math.PI*2);fill(green);stroke();circle(34,-1,10,light);circle(38,-3,2,ink);for(const [a,b] of [[-24,-21],[-24,22],[17,-23],[17,24]])circle(a,b,8,light);path([[-14,-12],[5,-16],[16,0],[5,15],[-14,12],[-22,0],[-14,-12]]);break;
 case 'clinic':box(-38,-27,76,60,paper,3);box(-10,6,20,27,blue,2);box(-10,-22,20,27,pink,3);box(-19,-13,38,9,pink,2);box(-30,9,13,15,blue,2);box(17,9,13,15,blue,2);break;
 case 'post':box(-38,-25,76,52,gold,4);path([[-37,-24],[0,4],[37,-24]]);path([[-37,26],[-10,0]]);path([[37,26],[10,0]]);break;
 case 'transit':box(-32,-34,64,65,blue,10);box(-23,-26,46,31,paper,4);circle(-19,16,5,gold);circle(19,16,5,gold);line(-20,31,-34,43);line(20,31,34,43);line(-28,37,28,37);break;
 case 'weather':circle(-20,-9,17,blue);circle(0,-19,21,blue);circle(24,-8,18,blue);box(-37,-10,73,18,blue,7);for(let j=0;j<5;j++)line(-29+15*j,16,-35+15*j,31);break;
 case 'solar':if(/wind/i.test(content)){line(0,32,0,-12);circle(0,-12,4,ink);path([[0,-12],[-29,-23],[-5,-20]],blue,true);path([[0,-12],[26,-31],[7,-15]],blue,true);path([[0,-12],[6,18],[-4,0]],blue,true)}else{circle(-22,-20,15,gold);path([[-31,6],[26,6],[41,32],[-42,32]],blue,true);line(-14,6,-18,32);line(9,6,13,32);line(-36,19,33,19)}break;
 case 'flag':line(-24,-38,-24,38);path([[-23,-34],[35,-34],[35,0],[-23,0]],pink,true);circle(0,-17,9,paper);circle(4,-17,7,pink);break;
 case 'tablet':box(-31,-38,62,76,ink,8);box(-25,-29,50,55,blue,3);box(-16,-19,32,24,paper,3);path([[-7,-15],[7,-7],[-7,1]],green,true);line(-14,14,14,14);circle(0,32,2,paper);break;
 case 'board':box(-42,-30,84,54,green,3);box(-36,-24,72,42,light,2);box(-30,-17,23,19,paper,2);line(1,-15,27,-15);line(1,-5,22,-5);line(-2,5,20,5);line(-25,24,-35,39);line(25,24,35,39);break;
 case 'computer':box(-36,-33,72,49,ink,5);box(-30,-27,60,36,blue,2);box(-22,-20,18,21,paper,2);line(3,-18,22,-18);line(3,-9,20,-9);path([[-44,22],[44,22],[36,33],[-36,33]],light,true);break;
 case 'music':note(-19,18);note(14,5);circle(-25,-21,8,gold);line(-25,-29,-25,-40);break;
 case 'sport':circle(-10,1,29,paper);path([[-10,-28],[-18,-12],[-3,0],[13,-12],[-10,-28]],ink,true);line(-18,-12,-36,0);line(-3,0,-5,30);line(13,-12,19,8);circle(31,23,11,gold);line(20,23,42,23);break;
 case 'book':path([[-39,-23],[-8,-29],[0,-20],[8,-29],[39,-23],[39,25],[8,19],[0,28],[-8,19],[-39,25]],paper,true);line(0,-20,0,27);for(let j=0;j<3;j++){line(-31,-12+j*9,-9,-14+j*9);line(9,-14+j*9,31,-12+j*9)}break;
 case 'art':circle(-6,1,31,gold);circle(-18,-16,7,pink);circle(5,-16,7,green);circle(17,3,7,blue);circle(-13,12,7,paper);path([[14,33],[21,13],[38,-28],[43,-26],[28,17],[14,33]],ink,true);break;
 case 'clock':{circle(0,0,36,paper);const m=content.match(/(\d{1,2}):(\d{2})/),hours=m?Number(m[1]):/evening/i.test(content)?19:/afternoon/i.test(content)?15:/noon/i.test(content)?12:8,mins=m?Number(m[2]):0;const ha=(hours%12+mins/60)*Math.PI/6,ma=mins*Math.PI/30;line(0,0,Math.sin(ha)*21,-Math.cos(ha)*21);line(0,0,Math.sin(ma)*29,-Math.cos(ma)*29);for(let j=0;j<4;j++){const a=j*Math.PI/2;line(28*Math.cos(a),28*Math.sin(a),34*Math.cos(a),34*Math.sin(a))}circle(0,0,3,green);break;}
 case 'bag':box(-32,-18,64,52,blue,9);box(-17,-34,34,17,paper,8);box(-20,5,40,19,pink,5);line(-23,-9,23,-9);break;
 case 'food':if(/soup|pasta|noodles|rice|yoghurt|sushi/i.test(content)){ctx.beginPath();ctx.ellipse(0,-3,35,16,0,0,2*Math.PI);fill(gold);stroke();path([[-35,-3],[-24,25],[24,25],[35,-3]],blue,true);for(let j=0;j<3;j++)line(-16+j*15,-7,-10+j*15,1);line(18,5,40,-22)}else{circle(0,1,39,paper);path([[-25,5],[0,-21],[25,5],[0,25]],gold,true);path([[-19,5],[0,-9],[19,5],[0,17]],light,true);line(-15,8,15,8)}break;
 case 'fruit':if(/banana/i.test(content)){ctx.beginPath();ctx.moveTo(-34,-21);ctx.quadraticCurveTo(-19,20,28,8);ctx.quadraticCurveTo(43,5,38,-14);ctx.lineTo(30,-19);ctx.quadraticCurveTo(23,12,-12,-8);ctx.closePath();fill(gold);stroke();line(-34,-21,-37,-26);line(30,-19,32,-24)}else if(/tomato|cucumber/i.test(content)){circle(-12,8,20,pink);path([[-23,-10],[-12,-3],[-2,-10],[-12,-16]],green,true);ctx.save();ctx.translate(20,0);ctx.rotate(-.5);box(-9,-31,18,63,light,8);for(let j=0;j<4;j++)line(-4,-22+j*12,3,-19+j*12);ctx.restore()}else{circle(-15,6,19,pink);line(-15,-13,-12,-24);leaf(-3,-16);circle(20,12,15,pink);line(20,-3,24,-13)}break;
 case 'basket':ctx.beginPath();ctx.arc(0,-7,28,Math.PI,0);stroke();if(/basket a/i.test(content)){circle(-17,-3,11,pink);line(-17,-14,-15,-21);box(-1,-30,15,38,gold,6);box(19,-21,12,30,blue,3)}else{path([[-25,3],[-20,-19],[-1,-8],[-8,10]],gold,true);circle(8,-7,13,pink);box(20,-25,13,32,gold,3)}path([[-39,0],[39,0],[30,30],[-30,30]],gold,true);for(let j=0;j<5;j++)line(-25+j*12,7,-23+j*11,27);line(-35,16,35,16);break;
 case 'plate':circle(0,0,37,paper);circle(0,0,27,light);line(-42,-22,-42,30);line(42,-25,42,30);break;
 case 'drink':path([[-24,-29],[24,-29],[17,34],[-17,34]],blue,true);path([[-18,-2],[18,-2],[14,29],[-14,29]],gold,true);line(4,-3,15,-38);line(15,-38,29,-38);break;
 case 'bike':circle(-29,20,17,paper);circle(29,20,17,paper);path([[-29,20],[-9,-12],[8,20],[29,20],[15,-15],[-9,-12],[8,20]]);line(-17,-16,-2,-16);line(15,-15,27,-15);break;
 case 'bus':box(-42,-24,84,48,gold,7);for(let j=0;j<4;j++)box(-35+j*17,-17,13,20,blue,2);circle(-26,25,8,ink);circle(25,25,8,ink);break;
 case 'home':box(-30,-4,60,39,paper,1);roof(0,-4);box(-8,12,16,23,gold,2);box(-23,2,11,12,blue,1);box(13,2,11,12,blue,1);break;
 case 'city':box(-40,-8,26,44,paper,1);box(-10,-34,28,70,blue,1);box(22,-16,20,52,pink,1);for(let a of [-34,-4,28])for(let b=(a===-4?-26:a===28?-8:0);b<25;b+=13)box(a,b,9,9,paper,1);break;
 case 'school':box(-35,-6,70,41,paper,1);roof(0,-6);windowRow(-26,2);box(-8,18,16,17,gold,1);line(0,-31,0,-42);path([[0,-42],[20,-37],[0,-32]],green,true);break;
 case 'robot':box(-30,-31,60,38,blue,7);circle(-13,-15,6,paper);circle(13,-15,6,paper);line(-11,0,11,0);line(0,-31,0,-42);circle(0,-43,4,pink);box(-24,12,48,24,light,5);line(-24,18,-38,12);line(24,18,38,12);line(-12,36,-16,43);line(12,36,16,43);break;
 case 'space':path([[-8,31],[-17,5],[-17,-8],[0,-41],[17,-8],[17,5],[8,31]],paper,true);circle(0,-8,8,blue);path([[-17,8],[-32,29],[-7,25]],pink,true);path([[17,8],[32,29],[7,25]],pink,true);path([[-5,32],[0,43],[5,32]],gold,true);break;
 case 'camera':box(-38,-23,76,49,blue,6);box(-24,-32,22,10,ink,3);circle(4,2,18,paper);circle(4,2,10,green);circle(-24,-9,4,gold);break;
 case 'animal':if(/dolphin|fish|sea turtle/i.test(content)){path([[-31,4],[-13,-19],[19,-13],[34,3],[18,15],[-17,15],[-31,4]],blue,true);path([[-31,4],[-45,-10],[-45,18]],blue,true);circle(23,-2,2,ink);path([[-7,-13],[6,-29],[12,-10]],light,true)}else if(/elephant/i.test(content)){box(-30,-5,52,27,blue,12);circle(-23,-13,16,blue);circle(-10,-14,10,light);path([[-37,-10],[-40,12],[-32,23],[-26,12]],blue,true);for(let j=0;j<3;j++)box(-17+17*j,14,10,21,blue,2);circle(-34,-17,2,ink)}else{circle(0,-3,22,gold);circle(-22,-21,10,gold);circle(22,-21,10,gold);circle(-8,-5,2,ink);circle(8,-5,2,ink);circle(0,9,5,pink)}break;
 case 'nature':path([[-44,28],[-20,-2],[3,20],[26,-11],[45,28]],light,true);leaf(-26,0);leaf(19,-3);circle(30,-28,11,gold);break;
 case 'energy':circle(-20,-12,14,gold);for(let j=0;j<8;j++){const a=j*Math.PI/4;line(-20+18*Math.cos(a),-12+18*Math.sin(a),-20+23*Math.cos(a),-12+23*Math.sin(a))}path([[-25,17],[30,17],[39,36],[-34,36]],blue,true);line(-5,17,-9,36);line(14,17,16,36);line(-31,26,35,26);break;
 case 'heart':path([[-37,-5],[-30,-22],[-13,-26],[0,-13],[13,-26],[30,-22],[37,-5],[25,13],[0,34],[-25,13]],pink,true);path([[-29,1],[-13,1],[-6,-10],[3,12],[10,1],[29,1]]);break;
 case 'recycle':path([[-22,-16],[-2,-33],[13,-8],[4,-9],[9,2],[26,-2],[30,-22]],green,true);path([[30,7],[19,32],[-4,32],[3,22],[-10,22],[-20,36],[-9,42]],light,true);path([[-31,6],[-20,-9],[-13,1],[-5,-16],[-22,-23],[-43,-6]],gold,true);break;
 case 'person':ctx.save();if(/(?:^|[/ :])short(?:[ /]|$)(?!hair)/i.test(content)&&!/short hair/i.test(content))ctx.scale(.83,.83);person(0,0,/mina|lina|seda|sister|ana|ece|ada/i.test(content)?pink:blue);ctx.restore();break;
 default:box(-38,-24,76,49,blue,9);path([[-19,25],[-28,36],[-7,25]],blue,true);for(let j=0;j<3;j++)circle(-15+j*15,0,3,ink);break;
 }
 ctx.restore();
}


// Two meaningful visual clues for younger learners; older learners receive a
// simpler, information-rich diagram. Unknown clues retain their printed label.
export function speakingScene(ctx,content,x,y,w,h,grade){
 if(typeof ctx.arc!=='function'||typeof ctx.save!=='function')return;
 const [label,...rest]=String(content).split(/:\s/),detail=rest.join(': ');
 const pieces=detail.split(/\s*[/+]\s*/).filter(Boolean);
 const cat=t=>categories.find(([,pattern])=>pattern.test(t))?.[0];
 const main=cat(label)||cat(detail);
 const options=pieces.filter(v=>cat(v)&&cat(v)!==main);
 const second=options.find(v=>!['bag','clock','person'].includes(cat(v)))||options[0];
 ctx.save();ctx.fillStyle='#f5f8f7';ctx.fillRect(x,y,w,h);
 if(second&&w>=100&&grade<=8){
  speakingIcon(ctx,content,x+2,y+2,w*.64,h-5);
  speakingIcon(ctx,second,x+w*.55,y+h*.38,w*.44,h*.57);
 }else speakingIcon(ctx,content,x+3,y+1,w-6,h-3);
 ctx.restore();
}
