// English Year 2, 136-page edition. Positions use the full page, never the viewport.
// Each target is [centreX, centreY, answer, width, height, font size].
// A short, mellow upward interval. One cue per reveal, even on multi-touch boards.
let answerAudio, quietUntil = 0;
export function playAnswerCue(){
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || document.hidden) return;
    if (!answerAudio || answerAudio.state === 'closed') {
      answerAudio = new Audio();
      quietUntil = 0;
    }
    const ctx = answerAudio;
    if (ctx.state !== 'running') ctx.resume().catch(()=>{});
    const start = ctx.currentTime;
    if (start < quietUntil) return;
    quietUntil = start + .26;
    for (const [hz,delay,peak] of [[392,0,.052],[523.25,.077,.044]]) {
      const t = start + delay;
      const voice = ctx.createOscillator();
      const gain = ctx.createGain();
      voice.type = 'sine';
      voice.frequency.value = hz;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(peak,t+.015);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.166);
      gain.gain.linearRampToValueAtTime(0,t+.175);
      voice.connect(gain).connect(ctx.destination);
      voice.onended = () => { voice.disconnect(); gain.disconnect(); };
      voice.start(t);
      voice.stop(t+.175);
    }
  } catch { /* The answer must still appear if audio is unavailable. */ }
}

const sets = {};
function add(page, index, title, hint, targets=[], mode='fill', examples=[]) {
  sets[page+'/'+index]={title,hint,targets,mode,examples};
}
const row=(x,y,list,dx,w,h=17,size=9)=>list.map((v,i)=>[x+dx*i,y,v,w,h,size]);
const column=(x,y,list,dy,w,h=17,size=9)=>list.map((v,i)=>[x,y+i*dy,v,w,h,size]);
const mark='✓';
add(14,1,'Okulda ne var?','Kaydırağı ve büfeyi bul. Açık sahayla kapalı salonu ayırt et.',[
 [24.5,162,'',23,23],[212,162,mark,23,23],[24.5,189,mark,23,23],[119.5,189,'',23,23],[212,189,mark,23,23],
 [24.5,216,'',23,23],[119.5,216,mark,23,23],[212,216,'',23,23]
],'tick');
add(14,2,'Yerleri bul','Raflardaki kitapları ve öğrencilerin oturduğu sıraları incele.',[[159,385,'library',65],[243,385,'classroom',65]]);
add(15,0,'Aklımdaki yer','Bir yer tut. Arkadaşın soru sorarak bulsun. Sonra rolleri değiştirin.',[
 [55,197,'library',41],[110,197,'classroom',59],[169,197,'canteen',48],[238,197,'teacher’s room',82],
 [58,218,'garden',46],[119,218,'playground',67],[189,218,'lunch hall',59],[254,218,'sports hall',58]
],'talk');
const match=(xs,ys,values)=>values.map((v,i)=>[xs[i%3],ys[Math.floor(i/3)],v,42,28,11]).filter(t=>t[2]);
add(16,0,'Resmi eşleştir','Kitap raflarını bul. Sonra “a library” ile eşleştir.',match([76,168,271.5],[198,287.5,373.5],[4,7,0,5,9,3,2,6,8]),'match');
const crossword=[
 [82,150,'PLAYGROUND',16,0],[98,131,'CLASSROOM',0,18.7],[194,131,'PUPIL',0,18.7],
 [257,168,'TEACHER',0,18.7],[194,206,'LIBRARY',16,0],[50,243,'SCHOOL',16,0],
 [130,243,'LUNCHHALL',0,18.7],[210,298,'CANTEEN',0,18.7],[98,355,'HEADMISTRESS',16,0]
];
add(17,0,'Okul bulmacası','Numaralı görsele bak. Kelimedeki hazır harfleri oku.',crossword.map(([x,y,s,dx,dy])=>[x,y,s,14,16,10]),'cross');
add(18,0,'Haftanın günleri','Dönme dolapta bugünü bul. Bir önceki ve bir sonraki günü söyle.',[],'guide',['What day is it today?\nIt is Monday.','Today is Tuesday. Tomorrow is Wednesday.']);
const signs=[
 [42,179,'OD',[72,98],'Monday'],[87,147,'TSA',[136,171,196],'Tuesday'],[125,177,'WNSY',[204,239,262,300],'Wednesday'],
 [161,154,'URA',[304,317,355],'Thursday'],[189,173,'RDY',[364,385,410],'Friday'],[224,154,'STRY',[407,434,459,497],'Saturday'],[260,177,'UDY',[503,528,554],'Sunday']
];
add(19,0,'Günler treni','Pembe harfleri oku. Pazartesiden başlayarak sırayla ilerle.',[
 ...signs.map(([x,y,t])=>[x,y,t,47,16]),[216,316,'Tuesday',63],[171,344,'Wednesday',63],[206,371,'Saturday',63]
],'days');
add(21,0,'Çizgiyi izle','İkinci soru kişiyi, dördüncü soru yeri soruyor.',[[170,223,'pupil',72,14],[150,239,'it is',72,14],[188,255,'classroom',72,14]],'lines');
add(22,0,'Öğretmeni bul','Ruby öğretmenini hangi cümlede tanıtıyor?',[[39,152,'',24],[133,152,mark,24],[213,152,'',24]],'tick');
add(22,1,'Metinden bul','Bobby ve Mrs Tosby isimlerinden sonra gelen cümleleri oku.',[[197,336,'Bobby',38],[262,356,'garden',44],[270,376,'library',38]],'ring');
add(23,1,'Yer mi, kişi mi?','Okulda gidebileceğin yerleri ve tanışacağın kişileri iki gruba ayır.',[],'guide',['Places → library, classroom, garden, canteen','People → teacher, headmaster, pupil']);
add(33,0,'1’den 20’ye','Bir sayı seç. İngilizcesini söyle, ardından bir sonraki sayıyı bul.',Array.from({length:20},(_,i)=>[48+i%5*52,104+Math.floor(i/5)*43,'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')[i],46,39]),'ring');
add(38,1,'Sınıf eşyaları','Resimleri yukarıdaki metinlerde geçen isimlerle karşılaştır.',[
 ...row(124,344,['pencil','board','window'],58,51,15,8),...row(66,399,['crayons','door','book','sharpener'],58,51,15,8)]);
add(39,0,'Komutları sırala','Önce eylemi bul. Rica sözcüğünü sona ekle.',column(150,134,['Open the window, please','Pass the pencil, please','Raise your hand, please','Colour it, please'],42.5,220,18,10));
add(39,1,'Sınıf komutları','Tahtaya bakan, sessizlik isteyen ve öğrenciyi tahtaya çağıran öğretmenleri bul.',[[45,327,'Look',43,14,8],[164,332,'quiet',38,13,8],[240,304,'Come',36,13,8]]);
add(46,2,'Yiğit’i anlat','Üzerindeki giysiye ve gözlerine bak.',[[226,370,'T-shirt',46,15,8],[213,390,'glasses',45,15,8]]);
add(48,0,'Robix’i tanı','Okun başladığı vücut bölümünü göster. Sesli harfle başlayan sözcüklerde “an” kullan.',[
 [49,219,'an eye'],[46,267,'a nose'],[41,311,'an arm'],[34,355,'a hand'],[239,165,'hair'],[265,200,'an ear'],[268,236,'a face'],[267,271,'a mouth'],[277,308,'a body'],[276,352,'a leg']
].map(t=>[...t,45,17,8.2]));
add(51,0,'Kıyafeti bul','Şemsiyenin rengine ve son resimdeki gözlüklere dikkat et.',[[151,284,mark,21],[89,416,mark,21]],'tick');
add(53,0,'Yolu izle','9 yaşından başla. Hava durumuna ve son sıradaki giysiye bak.',[[133.5,395,'F',18]],'ring');
add(54,0,'Kim kimdir?','Şapkanın rengiyle göz ve bacak sayılarını karşılaştır.',[[158,141,'Fiby',65],[243,141,'Maxy',66]]);
add(55,0,'Tabloyu oku','Her satırda saç rengi, göz ve kıyafet görsellerine bak.',[[215,289,'hair',78],[181,312,'brown',78],[220,335,'dress',78],[194,359,'orange',78],[204,382,'trousers',78]]);
add(65,0,'Aile üyeleri','Harfleri sırala. Her kutuya yalnız bir harf gelir.',[
 [43,119,'MOTHER'],[179.5,120,'BROTHER'],[87,205,'GRANDFATHER'],[43,296,'SISTER'],[182,295,'BABY'],[88,386,'GRANDMOTHER']
],'letters');
add(66,0,'Aile ağacını oku','Defne ve Can’dan çocuklara inen çizgileri izle.',column(252,92,['grandfather','son','daughter','sister','brother'],17.8,61,15,8));
add(67,0,'Anneleri bul','Çizgileri takip et. Saç uzunluğuyla göz rengini karşılaştır.',[]);
add(70,1,'Doğru mu?','İki çocuğun kardeş ve büyükanne bilgilerini karşılaştır.',[[246,328,'✗'],[171,343,mark],[267,358,mark],[239,373,mark]],'tick');
add(71,0,'Mehmet’in ailesi','Önce kardeşleri say, ardından gözlüklü kişiyi ve babayı bul.',[[183,208,'sisters'],[261,208,'grandma'],[223,220,'father'],[146,233,'handsome'],[156,245,'hair']].map(t=>[...t,49,11,7.4]));
add(80,0,'Evde nerede?','Önce eşyanın kendisini, sonra o eşyanın olduğu odayı bul.',match([95,187,277],[182,273,360],[8,3,5,7,0,9,4,6,2]));
add(81,0,'Odaları bul','Önce büyükbabayı ve balığı bul. Sonra üst kattaki odalara bak.',[[194,328,'sitting room'],[188,343,'dining room'],[147,358,'bathroom'],[126,374,'bedroom'],[183,390,'balcony']].map(t=>[...t,54,13,7.5]));
add(83,0,'Hayvanları tanı','Hayvanın gagası, patisi veya kuyruğu var mı?',[[240,87,'a tail',36],[165,110,'whiskers',38,23],[233,135,'claws',49],[161,161,'a beak',40,23]],'ring');
add(85,0,'Yarım resimleri birleştir','Yatak örtüsü, küvet ve balkon korkuluklarına bak.',[],'guide',['1 → d · sitting room','2 → c · bathroom','3 → e · bedroom','4 → a · balcony','5 → b · garden']);
add(86,0,'Bir başlık seç','Milo kimleri anlatıyor?',[[153,94,'Milo and his friends',150,14,9]]);
add(86,1,'Metne göre işaretle','Oda sayısı, hayvan türü ve Bella’nın nerede olduğuna dikkat et.',[259,228,259,228,259].map((x,j)=>[x,332+j*16,mark,26,15]),'tick');
add(87,0,'Resimlerden yaz','Yatak, kedi, koltuk ve masayı metindeki sırayla bul.',[[56,97,'bed'],[256,97,'cat'],[139,119,'sofa'],[166,141,'table'],[59,186,'rabbits'],[264,186,'dog']].map(t=>[...t,44,14,8]));
add(96,0,'Yiyecekleri eşleştir','Listedeki ürünleri bul. Her resmin listede bir karşılığı olmayabilir.',[[237,57,5],[219,125,4],[226,179,6],[127,184,12],[46,280,7]].map(t=>[...t,21,19,11]));
add(101,0,'Konuşmayı tamamla','İçeceğe, öğle yemeğine ve kantine giden çocuklara bak.',[[192,144,'I’m thirsty.',53,21,8],[48,269,'Time for lunch!',54,21,7],[201,313,'I’m hungry.',54,21,8]]);
add(102,1,'Buzdolabında ne var?','Metindeki “no” sözcüğüne ve sebze sayılarına dikkat et.',[[166,350,mark,24],[192,404,mark,24]],'tick');
add(94,1,'Meyve mi, sebze mi?','Fruit için F, vegetable için V yaz. Örnekteki çilekten başla.',[
 [126,195,'V'],[192,195,'F'],[63,229,'V'],[201,229,'V'],[42,257,'F'],[112,259,'V'],[212,259,'F']
].map(t=>[...t,19,18,9]));
const prompts=[
 ['Okulda bir yer veya kişi seç. Arkadaşın tahmin etsin.','Where is the teacher?\nIn the classroom.','Who is he?\nHe is a pupil.','What day is it today?\nIt’s Friday.'],
 ['Sınıftan bir eşya göster. Rengini söyle ve bir komut ver.','What is this?\nIt’s a pencil.','What colour is it?\nIt’s blue.','Open your book, please.'],
 ['Bir karakter seç. Görünüşünü ya da kıyafetini tarif et.','I’ve got brown eyes.','How old are you?\nI’m seven.','It’s cold. I’ve got a coat.'],
 ['Bir aile üyesini seç. Önce kim olduğunu, sonra görünüşünü söyle.','Who is she?\nShe’s my sister.','My father is tall.','My brother has got brown hair.'],
 ['Bir oda seç. İçinde gördüğün bir şeyi söyle.','There is a bed in the bedroom.','Where is the cat?\nIt’s on the sofa.','I’ve got a dog. It’s in the garden.'],
 ['Bir yiyecek seç. Adını, sayısını veya rengini söyle.','I’m hungry.\nHere you are.','What’s in your basket?\nTwo apples.','Have you got any milk?\nYes, I have.']
];
const support={
 14:['Hikâyenin geçtiği yeri bul.','Where are they?\nAt school.'],
 20:['Her karede bir rol seç. Önce soruyu, sonra cevabı oku.','Who is he?\nHe is my friend.'],
 30:['Dinlerken önce ismi, sonra eşyanın adını yakala.','What is this?\nIt’s a desk.'],
 31:['Bir sınıf eşyası seç. Sözcüğü arkadaşına fısılda.','It’s a blue pencil case.'],
 34:['Bir eşya seç. Arkadaşın evet veya hayır sorularıyla bulsun.','Is it a ruler?\nNo, it isn’t.','Is it a pencil?\nYes, it is.'],
 35:['Listedeki sözcüğün ilk harfini bul. Sağa ve aşağıya bak.','ruler → R · U · L · E · R'],
 37:['Komutu dinle. Sonra bir arkadaşına uygulat.','Raise your hand.','Sit down, please.'],
 38:['Her metinde sınıf eşyalarının altını çiz.','Robin → notebook, pencil, crayons','Lin → door, sharpener, window','Brad → book, board'],
 46:['Hikâyede duyduğun günü ve kişilerin görünüşünü dinle.','What day is it?\nIt’s Monday.'],
 49:['Bir arkadaşını adını söylemeden tarif et.','I’m seven. I’ve got brown hair. Who am I?'],
 50:['Hava durumunu söyle. Sonra uygun bir kıyafet seç.','It’s raining. I’ve got an umbrella.'],
 52:['Çiftler hâlinde konuşun. Sorudaki bir sözcüğü değiştirin.','How is the weather?\nIt’s sunny.'],
 54:['Bir karakter çiz. Gözlerini, saçını ve kol sayısını anlat.','Hello! I’m Papi. I’ve got two eyes.'],
 63:['Bir aile üyesi söyle. Sıradaki kişi başka bir örnek versin.','Mother → son','Grandfather → daughter'],
 67:['Her çizgiyi tek renkle takip et. Göz ve saç renklerini karşılaştır.','She’s got brown hair.','She’s got blue eyes.'],
 68:['Birini işaret et. Kız veya erkek için uygun zamiri kullan.','Who is he?\nHe’s my brother.'],
 69:['Ağaçtan bir kişi seç. İki farklı akrabalık ilişkisini anlat.','She is my sister. She is my mother’s daughter.'],
 70:['Ailedeki çocukları say. Bebek hangi ailede?','Elif → b','Hakan → a'],
 71:['Aileni çiz. İki kişiyi tanıt.','This is my family. My sister is tall.'],
 79:['Bir oda seç ve içindeki eşyayı sor.','Where is the sofa?\nIn the sitting room.'],
 82:['Hayvanı ve vücudundaki bir özelliği birlikte söyle.','A rabbit has got whiskers.','A fish has got a tail.'],
 83:['Bir hayvan türü seç. Soldan sağa say ve cümle kur.','There are eleven cats.'],
 84:['Evin bölümlerini göster. Hayvanların yerini sor.','Where is the cat?\nIt’s on the sofa.'],
 87:['Bir oda seç. Tek nesne için “There is”, birden çok nesne için “There are” kullan.','There is a sofa in the sitting room.','There are chairs in the dining room.'],
 95:['Sepetine üç yiyecek seç. Arkadaşına anlat.','I’ve got two apples and a pear.'],
 100:['Bir sepet seç ve sahibini söylemeden içindekileri say.','I’ve got two pears. Who am I?'],
 102:['Konuşmadaki yiyecekleri bul. Hangi ürün eksik?','Fish and salad.','There are no cucumbers.','Two carrots and four tomatoes.'],
 103:['Sepettekileri say. Her satıra sayı ve ürün adını yaz.','three apples','one bottle of milk']
};
function activity(page,index,area){
 const n=page.number,offset=(n-11)%16;
 const chosen=sets[n+'/'+index];
 if(chosen?.targets.length||chosen?.examples.length)return chosen;
 let [hint,...examples]=support[n]||prompts[Math.floor((n-11)/16)];
 let title='Tema çalışması';
 if(area.id==='reflection'){
   title='Kendini değerlendir';hint='Her başlık için kendine en uygun yüzü seç. Tek doğru cevap yok.';
   examples=['Bunu kendi başıma yapabiliyorum.','Biraz yardım alarak yapabiliyorum.','Bir kez daha denemek istiyorum.'];
 }else if(offset===15){
   title='Proje';hint='Malzemeleri hazırla. Önce bir parçayı tamamla, sonra çalışmanı bir cümleyle tanıt.';
 }else if(offset===13||offset===14){
   title='Hikâyeyi canlandır';hint='Bir karakter seç. Diğer karakterin sözünü kapatıp cevabını tahmin et.';
 }else if(offset===1||offset===2||offset===3&&index===0){
   title='İzle ve keşfet';hint='Önce kişileri ve yeri tahmin et. İzlerken tahminini kontrol et.';
 }else if(offset===4&&index===1){
   title='Dinle ve tekrarla';hint='Kayıtta vurgulanan harfi dinle. Aynı sesi içeren bir sözcük seç ve tekrar et.';
   examples=['Önce hep birlikte, sonra iki grup hâlinde tekrar edin.'];
 }else if(support[n])title='Birlikte çalışalım';
 return {title,hint,examples,targets:[],mode:'guide'};
}
// QR positions and EBA identifiers read from the printed Year 2 edition (617 × 871).
const qrByPage = {
  11: [[120, 66, 63, "U21107_e7960b05"], [515, 712, 47, "UEX1aa48813"]],
  12: [[355, 187, 47, "UEX1ceb69ca"]],
  14: [[330, 87, 48, "UEX1e539e02"], [454, 504, 47, "UEX1ef46456"], [108, 816, 48, "UEX2a21ffa2"]],
  15: [[530, 546, 47, "UEX2a5594aa"]],
  16: [[464, 72, 47, "UEX2c8eaf64"], [518, 802, 47, "UEX2d9191d0"]],
  17: [[525, 801, 47, "UEX2ec7b633"]],
  19: [[506, 92, 48, "UEX2f93060b"]],
  20: [[504, 88, 48, "UEX1e539e02"]],
  22: [[488, 801, 47, "UEX4f511e48"]],
  25: [[496, 809, 47, "UEX5e393d9c"]],
  26: [[546, 750, 47, "UEX6c4a3ca3"]],
  27: [[120, 65, 62, "U21106_17ceb184"], [515, 712, 47, "UEX7b878cb5"]],
  28: [[429, 145, 47, "UEX7c33275d"]],
  30: [[478, 60, 47, "UEX7d7d0fd3"], [372, 235, 47, "UEX7e07aed8"], [534, 780, 47, "UEX07ef2235"]],
  31: [[530, 560, 47, "UEX8a9f66d3"]],
  32: [[309, 131, 47, "UEX8cd88aa2"], [456, 425, 47, "UEX9acd3287"]],
  33: [[493, 112, 47, "UEX9b512c59"], [525, 787, 48, "UEX9e873f49"]],
  34: [[455, 71, 47, "UEX9e031747"], [534, 796, 47, "UEX10d5096d"]],
  36: [[516, 93, 47, "UEX7c33275d"]],
  37: [[423, 91, 47, "UEX16db4581"]],
  41: [[565, 773, 47, "UEX17e356b5"]],
  42: [[546, 750, 47, "UEX35cd882e"]],
  43: [[120, 66, 63, "U21105_63e46b49"], [515, 715, 49, "UEX41d9dd17"]],
  44: [[520, 95, 47, "UEX43e33296"]],
  46: [[453, 88, 47, "UEX48db1124"], [532, 222, 48, "UEX66a88ca1"], [534, 796, 47, "UEX66d286d3"]],
  47: [[538, 498, 47, "UEX75f590fe"]],
  48: [[475, 72, 48, "UEX86d72782"]],
  49: [[426, 87, 47, "UEX94f22a01"]],
  50: [[571, 412, 48, "UEX98cc73f7"], [428, 489, 47, "UEX96cb68ba"]],
  51: [[528, 798, 48, "UEX138b444f"]],
  52: [[506, 95, 47, "UEX43e33296"]],
  53: [[535, 768, 47, "UEX139ad258"]],
  55: [[516, 817, 47, "UEX362f54bd"]],
  57: [[519, 797, 47, "UEX417bed19"]],
  58: [[545, 749, 47, "UEXa7319a34"]],
  59: [[120, 66, 63, "U21104_2719ec11"], [515, 713, 49, "UEX551bb620"]],
  60: [[448, 144, 47, "UEX583a3c32"]],
  62: [[518, 89, 47, "UEX684a5776"], [410, 565, 48, "UEX703f67b4"], [534, 788, 47, "UEX892cb41d"]],
  63: [[528, 509, 47, "UEX925d9f51"]],
  64: [[499, 73, 47, "UEX946a6680"]],
  65: [[536, 765, 47, "UEX4091ba72"]],
  67: [[520, 605, 48, "UEX488a86e5"]],
  68: [[501, 80, 47, "UEX583a3c32"]],
  70: [[477, 568, 48, "UEX8609fd81"]],
  73: [[535, 790, 47, "UEX50465f45"]],
  74: [[473, 750, 47, "UEX63332d41"]],
  75: [[120, 65, 62, "U21103_9feb1b1d"], [515, 716, 49, "UEX705001e9"]],
  76: [[525, 102, 47, "UEX875503ba"]],
  78: [[510, 62, 48, "UEX938729db"], [472, 409, 47, "UEX977846b3"], [534, 764, 47, "UEX2454433b"]],
  79: [[536, 503, 47, "UEX34314721"]],
  80: [[506, 76, 47, "UEX37625295"], [509, 783, 47, "UEX78992556"]],
  81: [[476, 98, 48, "UEX83681123"]],
  82: [[502, 67, 48, "UEX96447984"]],
  84: [[501, 92, 47, "UEX875503ba"]],
  85: [[515, 806, 47, "UEXa4c14e74"]],
  87: [[541, 477, 47, "UEXa6d07460"]],
  89: [[527, 806, 47, "UEXa99096dd"]],
  90: [[546, 749, 47, "UEXac6b1bf7"]],
  91: [[120, 65, 62, "U21102_ca964ad1"], [515, 715, 49, "UEXb1dd5fbf"]],
  92: [[444, 144, 48, "UEXb9b107d8"]],
  94: [[464, 65, 48, "UEXb10a244d"], [379, 569, 47, "UEXb15c80ca"], [534, 796, 47, "UEXb24f8369"]],
  95: [[538, 553, 48, "UEXb37fcd15"]],
  97: [[543, 660, 47, "UEXb631838b"]],
  98: [[400, 135, 47, "UEXb9b107d8"]],
  100: [[90, 359, 47, "UEXbca268d2"]],
  102: [[528, 768, 47, "UEXc0bc4cd4"]],
  105: [[524, 802, 47, "UEXc38c4cf0"]],
  106: [[546, 749, 47, "UEXc469c9dd"]],
};

const button=(id,label)=>'<button type="button" data-g2="'+id+'">'+label+'</button>';
// Book QR codes paired with the publisher's listed alternatives.
// https://www.ingilizcedilbilgisi.net/2-sinif-ingilizce-dinleme-metinleri/
const mediaByCode=new Map();
for(const [title,video,drive,codes] of [
 ["1. Tema · Dijital hikâye", "poE1LNcC8Qg", "1r9epgZw2om9sGVLcED3_wPCGWo0WoSCE", ["UEX1ceb69ca", "UEX1e539e02", "UEX1ef46456", "UEX2c8eaf64"]],
 ["Dinleme 1.1", "QMkyCWI3Xt0", "1jsVwdCJrpzCRDfAb7Oz43UoeuFoelfiY", ["UEX2a5594aa"]],
 ["Days of the Week", "tJuus2TbdBE", "1Z2-718_GzpTxuIYXYqXkob5TS7Fqhu5y", ["UEX2f93060b"]],
 ["2. Tema · Dijital hikâye", "-wCF3LYe8rQ", "19RjvFdJ6qKfDQbvLwigCLeQb57CnOf8F", ["UEX7c33275d", "UEX7d7d0fd3", "UEX7e07aed8"]],
 ["Dinleme 2.1", "fhG5vwPbCx0", "1gs2VAYIjppc-26RUlZj39cOHzXYW4pm7", ["UEX8a9f66d3"]],
 ["Colours", "Nj5REstvRvw", "1jOhzhw7L5shGksB5EPURXj8OWXD8sl_g", ["UEX8cd88aa2"]],
 ["Dinleme 2.2", "8GIwXuCtPLU", "1sUCKIZiC_p4bVjFeNKbyXtePxhPCdrMW", ["UEX9acd3287"]],
 ["3. Tema · Dijital hikâye", "RJU-AuYp_0E", "194rxIO4kj8OkcZoIWi5TAJOEXzhm8Ou_", ["UEX43e33296", "UEX48db1124", "UEX66a88ca1", "UEX86d72782"]],
 ["Dinleme 3.1", "h7Spj-PvmRY", "1z5-Pbi-cYQ8KI2YbIfyalic6L6clJzrz", ["UEX75f590fe"]],
 ["Dinleme 3.2", "qjBAQNbX9Og", "1xJCcwrlHKLLT-WD0nYdmWdO9Iqnr5w-W", ["UEX96cb68ba"]],
 ["4. Tema · Dijital hikâye", "FioIukbWgbk", "1PDzn5XMHHw6GeEBvl76ADoYrl0Y2bZy8", ["UEX583a3c32", "UEX684a5776", "UEX703f67b4", "UEX946a6680"]],
 ["Dinleme 4.1", "Fgg-rpokKq0", "1i-sNnnG1vtfZNIPmOCmwXgma3qK3jk0L", ["UEX925d9f51"]],
 ["5. Tema · Dijital hikâye", "7iB7bveS_kk", "1aL19ZHofReKDpOGzlLqQxZt_6Wv2w71m", ["UEX875503ba", "UEX938729db", "UEX977846b3", "UEX37625295"]],
 ["Dinleme 5.1", "0OWyiqFESno", "1JeKKqgPVBkY1TBU0VfBgQyZpZLQUe9yz", ["UEX34314721"]],
 ["Dinleme 5.2", "FS8UgvASejc", "1TYy3nahWyJstUZg-vaKeG3CMSa6nI-if", ["UEX96447984"]],
 ["6. Tema · Dijital hikâye", "bnmHiCkQ14w", "1NWFICw2PrRdHNvXwIpT_H68c5VEpiERK", ["UEXb9b107d8", "UEXb10a244d", "UEXb15c80ca"]],
 ["Dinleme 6.1", "SaMX4KOo_mI", "17YvkM9GYETtGyoK_ynkURVovFYXiVHDB", ["UEXb37fcd15"]]
])for(const code of codes)mediaByCode.set(code,{title,video,drive});

function playMaterial(link,{title,video,drive}){
 const panel=document.createElement('dialog');
 panel.className='g2-player';
 panel.setAttribute('aria-label',title);
 panel.innerHTML='<header><strong></strong><button type="button" autofocus>Kitaba dön ×</button></header><iframe allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><footer><button type="button"></button><a target="_blank" rel="noopener">YouTube’da aç ↗</a><a target="_blank" rel="noopener">EBA ↗</a></footer>';
 const frame=panel.querySelector('iframe'),swap=panel.querySelector('footer button');
 const [yt,eba]=panel.querySelectorAll('a');
 yt.href='https://www.youtube.com/watch?v='+video;
 eba.href=link.href;
 frame.title=panel.querySelector('strong').textContent=title;
 function show(alternate){
  frame.src=alternate?'https://drive.google.com/file/d/'+drive+'/preview':'https://www.youtube-nocookie.com/embed/'+video+'?playsinline=1&rel=0&autoplay=1';
  swap.textContent=alternate?'YouTube ile izle':'Drive ile izle';
  swap.onclick=()=>show(!alternate);
 }
 panel.querySelector('header button').onclick=()=>panel.close();
 panel.onclick=e=>e.stopPropagation();
 panel.onkeydown=e=>e.stopPropagation();
 panel.onclose=()=>{panel.remove();link.focus({preventScroll:true});};
 link.closest('.tb-shell').append(panel);
 panel.showModal();
 show(false);
}

function linkMaterials(original,page,area){
 const tracks={15:'1.1',31:'2.1',32:'2.2',47:'3.1',50:'3.2',63:'4.1',79:'5.1',82:'5.2',95:'6.1'};
 for(const [x,y,size,code] of qrByPage[page.number]||[]){
   if(area && (y/871<area.rect[1]-.012||y/871>area.rect[1]+area.rect[3]+.016))continue;
   const a=document.createElement('a');
   const song=page.number===19||page.number===32&&y<200;
   const audio=tracks[page.number]&&!(page.number===50&&y<450);
   a.className='g2-qr';
   a.href='https://www.eba.gov.tr/c?q='+encodeURIComponent(code);
   a.target='_blank';a.rel='noopener noreferrer';a.draggable=false;
   const offset=(page.number-11)%16;
   const story=offset===1||(offset===3&&y<650)||[20,36,48,52,64,68,84,98].includes(page.number)||page.number===80&&y<400;
   const game=[17,55,81,85,87,102].includes(page.number)||[16,33,80].includes(page.number)&&y>500;
   const label=offset===0?(y<200?'Tema':'Tema özeti'):offset===15?'Pekiştirme':
     song?'Şarkı':audio?'Dinleme '+tracks[page.number]:story?'Dijital hikâye':game?'Oyun':'Etkinlik';
   a.title=label+' · EBA’da aç';
   a.setAttribute('aria-label',a.title+' · Yeni sekme');
   const media=mediaByCode.get(code);
   if(media){
    a.dataset.media=media.video;
    a.title=media.title+' · Burada oynat';
    a.setAttribute('aria-label',a.title);
    a.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();e.stopPropagation();playMaterial(a,media);
    };
   }
   Object.assign(a.style,{left:100*(x-size/2-2)/617+'%',top:100*(y-size/2-2)/871+'%',width:100*(size+4)/617+'%',height:100*(size+4)/871+'%'});
   original.append(a);
 }
}

// Printed headings and shared illustrations sometimes extend beyond the zoom crop.
// These separators follow the gaps on the same 617 × 871 reference as the QR codes.
const dividers={
 15:[471],21:[536],31:[491],33:[507],47:[420],50:[451],63:[429],79:[421],83:[361],95:[470]
};
function frameActivities(original,page,area,actions){
 const layer=document.createElement('div');
 layer.className='g2-frames';
 layer.setAttribute('aria-hidden','true');
 if(area){
   const paper=original.closest('.tb-paper');
   paper.classList.add('g2-focused-frame');
   if(actions.firstElementChild.classList.contains('g2-example'))paper.classList.add('g2-sample-frame');
   return;
 }
 const cuts=dividers[page.number]||page.areas.slice(1).map(a=>a.rect[1]*871);
 const edges=[0,...cuts,871];
 // Keep both the printed code and its quiet zone clear even in drawing mode.
 const holes=[];
 for(const [x,y,size] of qrByPage[page.number]||[]){
   const r=size/2+12;
   if(!cuts.some(c=>Math.abs(c-y)<r+6))continue;
   const l=(x-r)*100/617+'%',right=(x+r)*100/617+'%',t=(y-r)*100/871+'%',b=(y+r+10)*100/871+'%';
   holes.push(`${l} ${t},${right} ${t},${right} ${b},${l} ${b},${l} ${t},0 0`);
 }
 if(holes.length)layer.style.clipPath='polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+holes.join(',')+')';
 for(const [i,step] of [...actions.children].entries()){
   const frame=document.createElement('div');
   frame.className='g2-frame'+(step.classList.contains('g2-example')?' g2-sample-frame':'');
   frame.style.top=i?'calc('+edges[i]*100/871+'% + 1px)':'4px';
   frame.style.bottom=i<cuts.length?'calc('+(871-edges[i+1])*100/871+'% + 1px)':'4px';
   layer.append(frame);
   for(const target of [step,original.querySelector('.tb-area[data-area="'+i+'"]')]){
     if(!target)continue;
     for(const event of ['pointerenter','pointerleave','focus','blur']){
       target.addEventListener(event,()=>frame.classList.toggle('g2-highlight',target.matches(':hover,:focus-visible')));
     }
   }
 }
 original.append(layer);
}

export function attachGrade2({shell,page,area,layoutPage,request,isCurrent,activityStates}){
 const n=page.number;
 if(n<11||n>106||page.supplement)return;
 const original=shell.querySelector('.tb-original'),workspace=shell.querySelector('.tb-workspace');
 linkMaterials(original,page,area);
 if(!page.areas.length)return;
 const space=shell.querySelector('.tb-paper-space'),footer=shell.querySelector('.tb-footer');
 const actions=document.createElement('div'),controls=document.createElement('div');
 actions.className='g2-actions'+(area?' g2-single':'');
 controls.className='g2-controls';
 controls.innerHTML=button('reset','Sıfırla')+(area?button('hint','İpucu')+button('edit','Yanıt ekle'):'')+
 (n===14&&(!area||area===page.areas[1])?button('source','12–13'):'');
 footer.insertBefore(controls,footer.querySelector('.tb-zoom'));
 space.classList.add('g2-ready');if(area)footer.insertBefore(actions,footer.querySelector('.tb-zoom'));
 else space.append(actions);
 const note=document.createElement('div');
 note.className='g2-note';note.setAttribute('role','status');note.onclick=()=>note.textContent='';
 workspace.append(note);
 const message=s=>{note.textContent=s};
 const list=area?[area]:page.areas;
 const tasks=list.map((item,i)=>{
   const index=page.areas.indexOf(item),key=n+'/'+index;
   if(!activityStates.has(key))activityStates.set(key,{done:new Set(),example:0,userMarks:[]});
   const state=activityStates.get(key);
   const step=document.createElement('button');
   step.type='button';step.className='g2-step';
   actions.append(step);
   return mount({page,area:item,index,step,state,original,workspace,shell,request,isCurrent,message,focused:!!area});
 });
 frameActivities(original,page,area,actions);
 function position(){
   if(area)return;
   let next=0;
   const buttons=[...actions.children];
   buttons.forEach((b,i)=>{
     const y=Math.max(next,Math.min(list[i].rect[1]*actions.offsetHeight,actions.offsetHeight-(buttons.length-i)*59));
     b.style.top=Math.max(0,y)+'px';next=y+59;
   });
 }
 controls.onclick=e=>{
   const key=e.target.closest('button')?.dataset.g2;
   if(!isCurrent()||!key)return;
   if(key==='reset')tasks.forEach(t=>t.reset());
   else if(key==='source')tasks[0].source();
   else if(area)tasks[0].action(key);
 };
 actions.positionSteps=position;
 layoutPage();position();
}
function mount({page,area,index,step,state,original,workspace,shell,request,isCurrent,message,focused}){
 const n=page.number;
 const {hint,targets,mode,examples}=activity(page,index,area);
 const guide=mode==='guide',talk=mode==='talk';
 const sample=guide||talk||n===94&&index===1||n===96;
 const total=guide?examples.length:targets.filter(t=>t[2]).length;
 const label=sample?'Örnek göster':'Cevabı göster';
 if(sample)step.classList.add('g2-example');
 step.innerHTML=label+'<small></small>';
 step.setAttribute('aria-label',area.label+' · '+label);
 const editor=document.createElement('div');
 editor.className='g2-editor';editor.hidden=true;
 editor.innerHTML='<input type="text" maxlength="35" aria-label="Tahtaya yazılacak yanıt" placeholder="Sözcük veya kısa cümle"><div>'+button('place','Yerleştir')+button('check','✓ Tik')+button('back','Geri al')+button('close','Kapat')+'</div>';
 if(focused)workspace.append(editor);
 const input=editor.querySelector('input'),userMarks=state.userMarks;
 let pending='';
 const layer=document.createElementNS('http://www.w3.org/2000/svg','svg');
 layer.setAttribute('viewBox','0 0 308 435');
 layer.setAttribute('preserveAspectRatio','none');
 layer.classList.add('g2-layer');
 original.append(layer);
 const done=state.done;
 let selected=-1,word=0;

 const text=(x,y,v,size=9,width=50)=>'<text x="'+x+'" y="'+y+'" font-size="'+Math.min(size,width/(String(v).length*.62))+'" text-anchor="middle" dominant-baseline="central">'+v+'</text>';
 function hotspot(k,x,y,w,h,on=false){
   return '<rect role="button" tabindex="0" aria-label="Alan '+(k+1)+'" data-hit="'+k+'" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="3" class="'+(on?'g2-active':'')+'"/>';
 }
 function render(){
   let ink='',hits='';
   if(mode==='match')for(let k=1;k<9;k++)hits+=hotspot(100+k,[59,141,238][k%3],73+Math.floor(k/3)*16.5,[73,82,91][k%3],16,word===k+1);
   targets.forEach(([x,y,v,w=24,h=18,size=9],k)=>{
     const on=done.has(k);
     if(mode==='letters'){
       const step=14.35;
       hits+=hotspot(k,x+(v.length-1)*step/2,y,v.length*step,25);
       if(on)[...v].forEach((letter,j)=>ink+=text(x+j*step,y,letter,9));
       return;
     }
     if(mode==='lines'){
       hits+=hotspot(k,[122,186,253][k],180,54,26,selected===k);
       if(selected===k)ink+='<rect x="'+([187,121,54][k]-27)+'" y="48" width="54" height="59" rx="6" class="g2-active"/>';
     }
     if(mode==='match')hits+=hotspot(k,x-16,y-24,75,68);
     else hits+=hotspot(k,x,y,w,h,(talk||mode==='ring')&&on);
     if(!on||talk||mode==='ring')return;
     if(mode==='days'&&k<7)signs[k][3].forEach((xx,j)=>ink+=text((xx-1)*308/617,y,v[j],6.6));
     else if(mode==='cross'){
       const [cx,cy,s,dx,dy]=crossword[k];
       const printed=['_L__G_O__D','_L_S_ROO_','P___L','T_A_H_R','L_B_A_Y','S_H_O_','_U_C__A_L','C_N_E_N','H_A_M_S_R__S'][k];
       [...s].forEach((letter,j)=>{if(printed[j]!==letter)ink+=text(cx+j*dx,cy+j*dy,letter,10)});
     }else if(mode==='tick'){
       ink+='<path d="'+(v===mark?'M-4 0L-1 4L5 -5':'M-4 -4L4 4M4 -4L-4 4')+'" transform="translate('+x+' '+y+')" stroke="'+(v===mark?'#00734c':'#ba2240')+'" stroke-width="2" fill="none" stroke-linecap="round"/>';
     }else ink+=text(x,y,v,size,w-2);
   });
   for(const [x,y,v] of userMarks){
     const width=Math.min(260,Math.max(13,[...v].length*6.5+5));
     const centre=Math.min(307-width/2,Math.max(1+width/2,x));
     ink+='<rect x="'+(centre-width/2)+'" y="'+(y-6)+'" width="'+width+'" height="12" rx="3" fill="white" fill-opacity=".92"/>';
     ink+=text(centre,y,v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),10,width);
   }
   layer.classList.toggle('g2-placing',!!pending);
   layer.innerHTML=ink+(focused?hits:'');
   original.classList.toggle('g2-placing-active',!!pending);
   const progress=guide||talk?state.example:done.size;
   step.querySelector('small').textContent=progress+' / '+total;
   step.disabled=!guide&&!talk&&progress>=total;
 }
 function hit(k){
   if(k>=100){word=k-99;message('Seçilen numara · '+word+'\nŞimdi resmi bul.');render();return}
   const v=targets[k][2];
   if(!v){message('Resimleri tekrar incele.');return}
   if(mode==='match'&&!done.has(k)&&word!==v){message(word?'Tekrar dene.':'Önce üstteki sözcüğü seç.');return}
   word=0;
   if(talk){state.example=k+1;done.clear();done.add(k);message('Örnek\nIs it a '+(k?'library':'garden')+'?\nNo, it isn’t.\nIs it a '+v+'?\nYes, it is.');}
   else if(done.has(k)){done.delete(k);selected=-1;message('');}
   else{done.add(k);selected=k;playAnswerCue();message(mode==='days'&&k<7?signs[k][4]:mode==='tick'?'İşaret gösterildi.':mode==='match'?'Numara · '+v:mode==='cross'&&k===6?'lunch hall':String(v))}
   render();
 }
 function activate(e){
   if(pending&&e.type==='click'&&shell.closest('dialog')?.dataset.tool==='focus'){
     const r=layer.getBoundingClientRect();
     const x=(e.clientX-r.left)*308/r.width,y=(e.clientY-r.top)*435/r.height;
     const lo=area.rect[1]*435+6,hi=(area.rect[1]+area.rect[3])*435-6;
     userMarks.push([x,Math.min(hi,Math.max(lo,y)),pending]);
     pending='';message('Yanıt eklendi.');render();return;
   }
   const key=e.target.dataset.hit;
   if(key===undefined||shell.closest('dialog')?.dataset.tool!=='focus')return;
   e.preventDefault();hit(Number(key));
 }
 layer.onclick=activate;
 layer.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')activate(e)};
 async function source(){
   const box=document.createElement('div');
   box.className='g2-source';
   box.innerHTML='<div>Sayfalar yükleniyor…</div>'+button('return','Soruya dön');
   workspace.append(box);
   box.querySelector('button').onclick=()=>box.remove();
   try{
     const pics=await Promise.all([12,13].map(async number=>{
       const {url}=await request('teacherBoardPage',{book:'2',page:number});
       const img=new Image();img.alt='Sayfa '+number;img.src=url;await img.decode();return img;
     }));
     if(box.isConnected&&isCurrent())box.firstChild.replaceChildren(...pics);
   }catch{box.firstChild.textContent='Sayfalar açılamadı. Tekrar deneyin.'}
 }

 function reset(){
   userMarks.length=0;input.value='';editor.hidden=true;pending='';done.clear();selected=-1;
   word=state.example=0;message('');render();
 }
 function action(key){
   if(key==='edit'||key==='close'){
     editor.hidden=key==='close'||!editor.hidden;
     pending='';message('');render();return;
   }
   if(key==='back'){userMarks.pop();pending='';message('');render();return}
   if(key==='place'||key==='check'){
     pending=key==='check'?'✓':input.value.trim();
     if(!pending)return message('Önce yanıtını yaz.');
     editor.hidden=true;
     shell.querySelector('[data-tool="focus"]').click();
     message('Yanıtı koymak istediğin yere dokun.');render();return;
   }
   if(key==='hint')message(hint);
 }
 editor.onclick=e=>action(e.target.closest('button')?.dataset.g2);
 step.onclick=()=>{
   if(!isCurrent())return;
   pending='';editor.hidden=true;word=0;
   if(guide){
     state.example=state.example%total+1;
     message(examples[state.example-1]);render();return;
   }
   if(talk)return hit(state.example%total);
   const next=targets.findIndex((t,i)=>t[2]&&!done.has(i));
   if(next<0)return;
   done.add(next);selected=next;playAnswerCue();message(mode==='ring'&&n===33?targets[next][2]:'');render();
 };
 render();
 return {reset,source,action};
}
