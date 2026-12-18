export const levels=[['Runik Orman','Orman Muhafızı','♣',180,14,0x43e3b5],['Kristal Mağara','Kristal Golem','◆',250,18,0x52b9ff],['Kızıl Geçit','Lav Titanı','♨',320,22,0xff8143],['Buz Kalesi','Buz Ejderi','❄',400,26,0x93e6ff],['Karanlık Taht','Runik Kral','♛',500,31,0xc797ff]];
// id, name, motif, mana, damage, shield, healing, freeze, effect, hue, rarity color
const defs=[
['fire','Alev Topu','☄',2,30,0,0,0,'fire',310,'#ff9254'],
['shield','Kristal Kalkan','⛨',1,0,23,0,0,'shield',25,'#66baff'],
['heal','Yaşam İksiri','✚',1,0,0,25,0,'heal',310,'#7be6a3'],
['storm','Yıldırım','ϟ',3,51,0,0,0,'lightning',70,'#dab6ff'],
['ice','Buz Mızrağı','❄',2,25,0,0,12,'ice',20,'#a2f5ff'],
['sun','Güneş Işını','☀',2,34,0,8,0,'beam',220,'#ffdc80'],
['meteor','Meteor Yağmuru','☄',3,59,0,0,0,'meteor',285,'#ff7656'],
['water','Gelgit Dalgası','≋',2,30,8,0,0,'water',30,'#70caff'],
['thorn','Diken Fırtınası','✿',2,36,0,0,0,'thorn',340,'#9ee77f'],
['shadow','Gölge Küresi','◉',2,40,0,0,0,'shadow',90,'#bb93ff'],
['earth','Kaya Darbesi','◇',2,37,5,0,0,'rock',200,'#dfb98b'],
['wind','Kasırga','↻',2,28,0,0,10,'wind',15,'#a1efdf'],
['nova','Yıldız Patlaması','✦',3,58,0,5,0,'nova',210,'#ffe99a'],
['frost','Don Dalgası','❅',3,40,0,0,25,'ice',45,'#bbedff'],
['thornwall','Dikenli Zırh','⛨',2,16,32,0,0,'thorn',345,'#9be996'],
['phoenix','Anka Alevi','♨',3,52,0,18,0,'fire',280,'#ffae6d'],
['moon','Ay Hilali','☾',2,35,9,0,0,'shadow',120,'#d1c3ff'],
['rain','Şifa Yağmuru','✚',2,0,12,46,0,'heal',330,'#a6f4b7'],
['prism','Prizma Lazer','✧',3,63,0,0,0,'beam',60,'#ffa9ed'],
['avalanche','Çığ','❆',3,48,0,0,24,'ice',15,'#e1faff'],
['quake','Deprem','▧',3,55,12,0,0,'rock',190,'#e5b58d'],
['dragon','Ejder Alevi','♨',3,66,0,0,0,'fire',290,'#ff6f76'],
['volt','Gök Gürültüsü','ϟ',2,39,0,0,0,'lightning',65,'#dfbfff'],
['cosmos','Kozmik Çarpışma','✷',3,68,0,0,0,'nova',115,'#ecaaff']
];
export const cards=defs.map(([id,name,symbol,cost,hit,guard,heal,freeze,fx,hue,color])=>({id,name,symbol,cost,hit,guard,heal,freeze,fx,hue,color,glow:color+'88',event:name+' büyüsünü etkinleştir',desc:[hit&&hit+' hasar',guard&&guard+' kalkan',heal&&'+'+heal+' can',freeze&&freeze+' don'].filter(Boolean).join(' · ')}));
const byId=Object.fromEntries(cards.map(c=>[c.id,c]));
export const decks=[
['Başlangıç','fire shield heal storm',0],['Buz Muhafızları','ice shield heal frost',100],['Alev Ocağı','fire shield heal meteor',150],['Okyanus','water shield heal ice',175],['Orman Ruhu','thorn thornwall heal fire',200],['Gece Nöbeti','shadow shield heal moon',225],['Taş Kalesi','earth shield heal quake',250],['Rüzgâr Süvarileri','wind shield heal volt',275],['Güneş Mabedi','sun shield heal nova',300],['Buz Krallığı','ice frost rain shield',325],['Anka Efsanesi','phoenix fire heal shield',350],['Ay Tapınağı','moon shadow rain shield',375],['Prizma Birliği','prism water heal shield',400],['Çığ Fırtınası','avalanche ice rain shield',425],['Titan Muhafızları','quake earth heal thornwall',450],['Ejder Yuvası','dragon fire rain shield',475],['Gök Muhafızları','volt storm heal thornwall',500],['Yıldız Ordusu','nova sun rain shield',550],['Kozmik Nöbet','cosmos moon rain shield',600],['Efsane Ustaları','dragon frost rain thornwall',700]
].map(([name,ids,price],id)=>({id,name,ids:ids.split(' '),price}));
export const cardById=id=>byId[id];
export const bonusIndex=(seed,correct)=>((seed+Math.imul(correct,2654435761))>>>0)%3;
export const initial=stage=>({hp:100,max:levels[stage-1][3],enemy:levels[stage-1][3],mana:4,shield:0,freeze:0,turn:1,correct:0,wrong:0});
export const enemyDamage=(stage,s)=>Math.max(0,levels[stage-1][4]+(s.turn%3===0?12:0)+Math.floor(s.turn/5)*3-s.freeze);
export function enemyAttack(stage,s){let d=enemyDamage(stage,s),blocked=Math.min(s.shield,d);s.freeze=0;s.shield-=blocked;s.hp=Math.max(0,s.hp-(d-blocked));return {d,blocked}}
export function nextTurn(s){s.turn++;s.mana=4}
export function applyCard(s,c){s.correct++;s.mana-=c.cost;s.enemy=Math.max(0,s.enemy-c.hit);s.shield=Math.min(75,s.shield+c.guard);s.hp=Math.min(100,s.hp+c.heal);s.freeze=Math.min(35,s.freeze+c.freeze)}
export function applyBonus(s,n){if(n===0)s.mana=Math.min(4,s.mana+2);if(n===1)s.hp=Math.min(100,s.hp+20);if(n===2)s.shield=Math.min(75,s.shield+15)}
export function verifyV3(stage,seed,controls,deck){
 if(!Number.isInteger(stage)||stage<1||stage>5||!Number.isInteger(seed)||seed<1||seed>2147483646||!Number.isInteger(deck)||!decks[deck]||!Array.isArray(controls)||!controls.length||controls.length>200)return null;
 let s=initial(stage);
 const attack=()=>{enemyAttack(stage,s);if(s.hp>0)nextTurn(s)};
 for(const a of controls){
  if(!Array.isArray(a)||s.hp<=0||s.enemy<=0)return null;
  if(a.length===1&&a[0]==='pass'){attack();continue}
  if(a.length!==2||!decks[deck].ids.includes(a[0])||!Number.isInteger(a[1])||a[1]<0||a[1]>3)return null;
  const c=byId[a[0]];if(c.cost>s.mana)return null;
  if(a[1]!==0){s.wrong++;attack();continue}
  applyCard(s,c);
  if(s.enemy<=0)continue;
  if(s.correct%3===0)applyBonus(s,bonusIndex(seed,s.correct));
  if(s.mana===0)attack();
 }
 if(s.enemy>0&&s.hp>0)return null;
 return {seed,hp:s.hp,wrong:s.wrong,won:s.enemy<=0,ticks:Math.max(120,controls.length*40),deck,version:3};
}
