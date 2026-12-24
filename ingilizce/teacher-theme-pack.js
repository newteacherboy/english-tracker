/* Diji-Medu school theme publications. On-demand printable compositions; no AI requests or student data. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DMTeacherThemePack=api;})(globalThis,root=>{
'use strict';
const BASE='theme-pack/';
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'numeric'}).formatToParts();
const year=Number(calendar.find(part=>part.type==='year').value)-(Number(calendar.find(part=>part.type==='month').value)<9?1:0);
const YEAR=year+'-'+(year+1);
const SECTIONS=[['cover','Kapak'],['words','Görselli kelime sözlüğü'],['glossary','Ek kelime ve ifadeler'],['phrases','Günlük konuşma kalıpları'],['grammar','Dil bilgisi ve örnekler'],['reading','Okuma-anlama'],['practice','Pekiştirme soruları'],['key','Cevap anahtarı']];
const EDITIONS={'4:1':'editions/4-01-v1.json'};
const EDITORIAL_SECTIONS=[
 ['cover','Kapak'],['words','Görselli kelime sözlüğü'],['glossary','Genişletilmiş kelime listesi'],
 ['phrases','Günlük konuşma kalıpları'],['grammar','Ayrıntılı dil bilgisi'],
 ['tables','Dil bilgisi tabloları'],['examples','İki dilli örnek cümleler'],['dialogues','Örnek diyaloglar'],
 ['reading','Okuma-anlama'],
 ['practice','Kelime ve dil bilgisi alıştırmaları'],['assessment','Ünite değerlendirme testi'],['key','Cevap anahtarı']
];
const PRESETS=[
 ['Temel özet',['cover','words','phrases','grammar']],
 ['Sadece görselli sözlük',['words']],
 ['Konu anlatımı ve örnekler',['grammar','tables','examples','dialogues']],
 ['Sınava hazırlık',['reading','practice','assessment']],
 ['Tam kapsamlı kitapçık',null],
 ['Tümünü seç',null]
];
const editionURL=t=>EDITIONS[t?.grade+':'+t?.unit];
const sectionList=t=>editionURL(t)?EDITORIAL_SECTIONS:SECTIONS;
const REFERENCE={cover:[1],words:[2,3],glossary:[4],phrases:[5],grammar:[6,7,8,9],reading:[10],practice:[11,12],key:[14]};
const COLORS=['#eee5ff','#e5f7ec','#fde7ac','#e0f1ff','#ffe4da'],INKS=['#6541b8','#087a71','#9b5a00','#207bb8','#bd4b31'];
const PURPLE='#6541b8',INK='#202747',MUTED='#52627b',CREAM='#fffcf3',WHITE='#ffffff',GREEN='#087a71';
const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
const identity=v=>clean(v).normalize('NFKC').toLocaleLowerCase('en');
const complete=v=>v&&!/\.{2,}|…|___/.test(v);
const uniq=(list,key)=>{const set=new Set();return list.filter(row=>{const k=key(row);if(!k||set.has(k))return false;set.add(k);return true;});};
function isReference(t){return t?.grade===5&&t?.unit===4&&t?.edition==='illustrated-reference';}
function themeCatalog(data){
 if(data?.version!==1||!Array.isArray(data.themes))throw Error('Tema kataloğu okunamadı.');
 const seen=new Set();
 return data.themes.filter(t=>{
  const id=t.grade+':'+t.unit;
  if(!Number.isInteger(t.grade)||t.grade<2||t.grade>8||!Number.isInteger(t.unit)||t.unit<1||t.unit>10||!t.title||!Array.isArray(t.words)||!Array.isArray(t.examples)||seen.has(id))return false;
  seen.add(id);return true;
 }).sort((a,b)=>a.grade-b.grade||a.unit-b.unit);
}
function selection(theme,limit=50,edition=null){
 const valid=uniq(theme.words.map(w=>({...w,en:clean(w.en),tr:clean(w.tr)})).filter(w=>complete(w.en)&&complete(w.tr)),w=>identity(w.en)+'|'+identity(w.tr));
 const words=valid.filter(w=>w.type==='word'&&!/[.!?]$/.test(w.en));
 if(edition){
  const rank=new Map(edition.priority.map((en,i)=>[identity(en),i]));
  words.sort((a,b)=>(rank.get(identity(a.en))??words.length)-(rank.get(identity(b.en))??words.length));
 }
 const phrases=uniq([...theme.examples,...valid.filter(w=>w.type!=='word'||/[.!?]$/.test(w.en))].filter(w=>complete(w.en)&&complete(w.tr)),w=>identity(w.en)+'|'+identity(w.tr));
 const byEn=new Map();for(const w of words){const k=identity(w.en);if(!byEn.has(k))byEn.set(k,new Set());byEn.get(k).add(identity(w.tr));}
 const unique=words.filter(w=>byEn.get(identity(w.en)).size===1);
 return {words:words.slice(0,limit===0?words.length:limit),wordTotal:words.length,glossary:valid.filter(w=>w.type==='word'&&!/[.!?]$/.test(w.en)),phrases,practice:unique};
}
function questions(theme,data,count){
 let q=[],pool=data.practice;
 // Stable alternation of translations; no ambiguous distractors or generated wrong answers.
 for(let i=0;i<Math.min(count,pool.length);i++){
  const w=pool[i],reverse=i%2===1;q.push({prompt:(reverse?w.tr:w.en)+(reverse?'  →  İngilizcesi':'  →  Türkçesi'),answer:reverse?w.en:w.tr});
 }
 return q;
}

/* Theme-specific original reading texts: pairs are literal comprehension questions and answers. */
const THEME_STORIES={"2:1":["Hello! I am Ece. This is my school. My teacher is Ms Green. Papi is in the library.","Where is Papi?","In the library.","What is the girl's name?","Ece."],"2:2":["Papi is in the classroom. There are three pencils on the desk. The ruler is blue. Ece opens her book.","How many pencils are there?","Three.","What colour is the ruler?","Blue."],"2:3":["I am Ali. It is rainy today. I have got a yellow coat and a hat. Papi has got a blue bag.","How is the weather?","Rainy.","What colour is Ali's coat?","Yellow."],"2:4":["This is my family. My sister is Ada. My uncle is Can. Papi is with my family today.","What is the sister's name?","Ada.","Who is Can?","The uncle."],"2:5":["Papi is in the living room. The cat is under the chair. The ball is on the table. There is a bed in the bedroom.","Where is the cat?","Under the chair.","Where is the ball?","On the table."],"2:6":["Papi is at the market. There are three apples and two bananas. Ece likes apples. She asks for some milk.","How many bananas are there?","Two.","What does Ece like?","Apples."],"3:1":["It is May. Today is Ada's birthday. Her friends are in the gym. They decorate the room with balloons. Papi has a birthday card.","When is Ada's birthday?","In May.","Where are her friends?","In the gym."],"3:2":["It is nine o'clock. The English lesson starts now. Ece has got two pencils and a ruler. Her friends work in pairs.","What time is it?","Nine o'clock.","How many pencils has Ece got?","Two."],"3:3":["Hello! My name is Mia. Today I am happy. I have got a bag and a coat. I am wearing jeans and boots. My friend Leo has got a jacket. He likes his sunglasses. We are ready for our English club. Papi is with us, too!","Is Mia happy?","Yes, she is.","What is Mia wearing?","Jeans and boots.","Has Leo got a jacket?","Yes, he has.","What does Leo like?","His sunglasses."],"3:4":["Every morning, Ada brushes her teeth. Her brother usually makes his bed. Their dad cooks dinner. In the evening, they help their mum and read a book.","Who makes his bed?","Ada's brother.","What does their dad do?","He cooks dinner."],"3:5":["Today Papi is on a farm. Ece is feeding the chickens. Ali is watering plants. A cow is in the field. They are helping the farmer.","What is Ece doing?","Feeding the chickens.","Where is the cow?","In the field."],"3:6":["Papi and Ada are at a cafe. Ada asks for some soup. Papi wants an apple. There are two sandwiches on the table. They enjoy their meal.","What does Ada ask for?","Some soup.","How many sandwiches are there?","Two."],"4:2":["Our class has a world map. Mina is from Türkiye. Ken is from Japan. Sofia is Italian. They talk about their countries in English.","Where is Ken from?","Japan.","What nationality is Sofia?","Italian."],"4:3":["Papi meets two cartoon heroes. Luna can fly, but she can't swim. Max can swim and play chess. They work together to help their friends.","Who can fly?","Luna.","Can Max play chess?","Yes, he can."],"4:4":["At the weekend, Ece likes playing chess. Her friend Ali loves swimming. Papi likes drawing pictures. They meet at the park on Sunday.","What does Ece like doing?","Playing chess.","What does Ali love doing?","Swimming."],"4:5":["Mia gets up at seven o'clock. She goes to school at eight. In the afternoon, she plays with friends. She reads in the evening.","What time does she get up?","At seven o'clock.","When does she read?","In the evening."],"4:6":["In science class, Papi puts a pencil on the desk. The teacher says, 'Look at the picture. Write the colours.' A blue bottle is under the table.","Where is the pencil?","On the desk.","What colour is the bottle?","Blue."],"4:7":["Mia's aunt is a nurse. She works at a hospital and likes helping people. Her uncle is a teacher. He works at a school.","What does Mia's aunt do?","She is a nurse.","Where does her uncle work?","At a school."],"4:8":["It is cold and snowy. Ada is wearing a coat and boots. Her friend has an umbrella. Ada asks, 'May I borrow your umbrella?'","How is the weather?","Cold and snowy.","What is Ada wearing?","A coat and boots."],"4:9":["Leo is Papi's friend. He has brown hair and a blue bag. He is kind and helpful. His friend Mia has curly hair and likes reading.","What colour is Leo's bag?","Blue.","What does Mia like?","Reading."],"4:10":["Papi is at a picnic. Mia offers him some juice. Leo wants an apple and a sandwich. They share the food with their friends.","What does Mia offer?","Some juice.","What does Leo want?","An apple and a sandwich."],"5:1":["Mia wants to join the art club. She reads its rules: students must bring their notebooks and mustn't leave rubbish. She meets Papi in the art room.","Which club does Mia want to join?","The art club.","What must students bring?","Their notebooks."],"5:2":["English starts at nine on Monday. Leo forgets his pencil, so he asks Mia if he can borrow one. The teacher asks the class to work in pairs.","When does English start?","At nine on Monday.","What does Leo need?","A pencil."],"5:3":["Ada usually wears trainers to school. Today she is wearing boots because it is rainy. She has got a green backpack. After school, she reads books with Papi.","What does Ada usually wear?","Trainers.","What is she wearing today?","Boots."],"5:4":["Leo usually plays football on Saturdays, but today he is helping his sister cook. Their mum is reading. The guitar on the sofa belongs to Leo.","What does Leo usually do on Saturdays?","Plays football.","Whose guitar is it?","Leo's."],"5:5":["There is a new library near the bank. The city park is larger than the school garden. Papi visits the museum, which is opposite the library.","Where is the library?","Near the bank.","Which is larger, the park or the garden?","The park."],"5:6":["Mia and Leo are preparing lunch. They need three tomatoes and some water. At the market, Mia buys an apple and asks to pay by card.","How many tomatoes do they need?","Three.","How does Mia ask to pay?","By card."],"5:7":["Papi visits a nature centre. A fox is smaller than a bear. Birds can fly and turtles can swim. The guide tells the visitors to protect nature.","Which is larger, the fox or the bear?","The bear.","What can turtles do?","Swim."],"5:8":["Next weekend, Mia is going to visit a museum. Her friends are going to camp near a lake. Papi suggests exploring a nearby island together.","Where is Mia going next weekend?","To a museum.","Where are her friends going to camp?","Near a lake."],"6:1":["Our school celebrates Republic Day in October. Ada often helps her teachers and usually joins the school club meetings. The club leader asks everyone to arrive quietly.","When does the school celebrate Republic Day?","In October.","Who asks everyone to arrive quietly?","The club leader."],"6:2":["Leo reviews his notes every afternoon. Right now, he is preparing a science poster. His friend Mia usually studies at the library, but today she is working with him.","What does Leo do every afternoon?","Reviews his notes.","What is he doing now?","Preparing a science poster."],"6:3":["Mia has two school bags. The red bag is heavier than the green one. She chooses the lightest bag for her trip. Papi finds a wallet that belongs to Leo.","Which bag is heavier?","The red bag.","Whose wallet is it?","Leo's."],"6:4":["Mia's uncle is an engineer. Her aunt is a teacher. They are moving next week, and Mia is introducing herself to a new neighbour. Her bedroom is upstairs.","What does her uncle do?","He is an engineer.","When are they moving?","Next week."],"6:5":["Leo goes to school by bus every day. Last Saturday, he visited a festival with Papi. The concert was excellent. Afterwards they walked to the library.","How does Leo go to school?","By bus.","Where did they go after the concert?","To the library."],"6:6":["Papi visits an international food fair. Sofia speaks Italian and brings a cheese dish. Deniz is from Türkiye and offers visitors a delicious dessert. They learn about each other's cultures.","Which language does Sofia speak?","Italian.","Where is Deniz from?","Türkiye."],"6:7":["Last Sunday, Mia went hiking with her class. They collected litter and learned why recycling matters. Their teacher reminded them to save water and protect forests.","When did Mia go hiking?","Last Sunday.","Why should they recycle?","To protect nature."],"6:8":["Leo thinks robots will help people in the future. His school is going to build a model spacecraft next month. He predicts there will be new inventions to make life easier.","What will robots do?","Help people.","What is the school going to build?","A model spacecraft."],"7:1":["Mia's friend Deniz is honest and helpful. Deniz enjoys puzzles and is more patient than Mia when solving them. They always listen to each other's ideas.","What is Deniz like?","Honest and helpful.","Who is more patient when solving puzzles?","Deniz."],"7:2":["Ada plays tennis twice a week. Her team practises on Saturdays. She usually warms up before training. Last week, her team won a school match.","How often does Ada play tennis?","Twice a week.","When does the team practise?","On Saturdays."],"7:3":["A fictional inventor named Ada Green was born in 1980. She studied engineering and graduated in 2002. In 2010, she won an award for her invention.","When was Ada Green born?","In 1980.","When did she win an award?","In 2010."],"7:4":["A panda eats bamboo and lives in forests. Lions live in grasslands. Dinosaurs lived millions of years ago. Papi learns that we should protect wild animals and their habitats.","What does a panda eat?","Bamboo.","Where do lions live?","In grasslands."],"7:5":["Leo prefers documentaries to sitcoms because he enjoys learning about nature. Yesterday he watched a programme about oceans. Mia rarely watches TV; she prefers reading.","What does Leo prefer?","Documentaries.","What did he watch yesterday?","A programme about oceans."],"7:6":["Mia is planning a birthday party. She needs some balloons and invitations. Eight friends are coming. She asks Papi to help decorate the room.","How many friends are coming?","Eight.","What does she need?","Some balloons and invitations."],"7:7":["Ada hopes she will become a scientist. Her friend thinks people will travel to space more often. They believe new technology will help solve problems in the future.","What does Ada hope to become?","A scientist.","Where does her friend think people will travel?","To space."],"7:8":["Leo went to the library to borrow a book. Then he visited the bakery to buy bread. His friend went to the post office to send a letter.","Why did Leo go to the library?","To borrow a book.","Where did his friend go?","To the post office."],"7:9":["The school starts an environmental project. Students recycle glass and paper, and they turn off taps to save water. They agree that everyone should keep parks clean.","What do students recycle?","Glass and paper.","Why do they turn off taps?","To save water."],"7:10":["At the planetarium, Papi learns that Jupiter is larger than Earth. Mercury is the closest planet to the Sun. Students compare the planets and make a model of the solar system.","Which is larger, Jupiter or Earth?","Jupiter.","Which planet is closest to the Sun?","Mercury."],"8:1":["Mia invites Leo to a film afternoon. Leo politely declines because he has another plan, but suggests meeting on Sunday. Mia accepts. Their friendship is based on respect and understanding.","Why does Leo decline the invitation?","He has another plan.","When do they suggest meeting?","On Sunday."],"8:2":["Deniz prefers cycling to running. She goes swimming twice a week and reads books every evening. She dislikes noisy music, so she usually listens to quiet instrumental songs.","What does Deniz prefer to running?","Cycling.","How often does she go swimming?","Twice a week."],"8:3":["Mia makes a salad for lunch. First, she washes the vegetables. Next, she adds tomatoes and some olive oil. Finally, she serves the salad with bread.","What does Mia do first?","Washes the vegetables.","What does she serve with the salad?","Bread."],"8:4":["Leo calls his friend Ada, but she is not at home. Her brother offers to take a message. Leo leaves his name and says he will call back after school.","Who takes the message?","Ada's brother.","When will Leo call back?","After school."],"8:5":["Mia uses the internet to research school projects. She checks information on trusted websites and never shares her password. She asks a trusted adult when a message looks suspicious.","Why does Mia use the internet?","To research school projects.","What does she never share?","Her password."],"8:6":["In an English lesson, students compare leisure activities. Mia thinks camping is more relaxing than a busy city tour. Leo would rather visit a nature centre. They explain their preferences.","What does Mia find more relaxing?","Camping.","What would Leo rather visit?","A nature centre."],"8:7":["Last summer, Ada visited a museum in Ankara. She enjoyed the exhibits and took notes. She has never been to Cappadocia, but she hopes to visit it one day.","Where did Ada visit a museum?","In Ankara.","Has she ever been to Cappadocia?","No, she hasn't."],"8:8":["Mia and Leo share chores at home. Mia has to set the table, and Leo has to tidy his room. They agree to finish their tasks before playing a board game.","What does Mia have to do?","Set the table.","What does Leo have to do?","Tidy his room."],"8:9":["In science class, the students read about inventions. They learned that the telephone was invented in the nineteenth century. Then they discussed how inventions changed communication.","When was the telephone invented?","In the nineteenth century.","What did the students discuss?","How inventions changed communication."],"8:10":["The class discusses natural forces and the environment. Their teacher explains that earthquakes can cause damage. Students learn to follow official safety guidance and discuss ways to protect nature.","What can earthquakes cause?","Damage.","What kind of guidance do students learn to follow?","Official safety guidance."]};
const THEME_DIALOGUES={"2:1":["Hello! What is your name?","My name is Ada."],"2:2":["Is it a pen?","No, it is a pencil."],"2:3":["Have you got a coat?","Yes, I have."],"2:4":["Is she your sister?","Yes, she is."],"2:5":["Where is the ball?","It is under the table."],"2:6":["Do you like bananas?","Yes, I do."],"3:1":["When is your birthday?","It is in June."],"3:2":["What time is it?","It is ten o'clock."],"3:3":["What are you wearing today?","I'm wearing a jacket and jeans.","Do you like your jacket?","Yes, I do!"],"3:4":["Could you help me, please?","Of course. I can tidy the room."],"3:5":["What is she doing?","She is watering the plants."],"3:6":["Can I have some water, please?","Of course. Here you are."],"4:2":["Where are you from?","I am from Türkiye."],"4:3":["Can your hero swim?","Yes, she can."],"4:4":["Do you like drawing?","Yes, I love drawing."],"4:5":["What time do you get up?","At seven o'clock."],"4:6":["Where is the bottle?","It is on the desk."],"4:7":["What does your uncle do?","He is a teacher."],"4:8":["May I borrow your umbrella?","Of course. Here you are."],"4:9":["What is your friend like?","My friend is kind and helpful."],"4:10":["Would you like some milk?","Yes, please."],"5:1":["Which club do you want to join?","I want to join the music club."],"5:2":["Can I borrow your ruler?","Sure. Here you are."],"5:3":["What are you wearing today?","I'm wearing my blue jacket."],"5:4":["Whose notebook is this?","It is mine."],"5:5":["Where is the museum?","It is next to the library."],"5:6":["How many apples do we need?","We need four apples."],"5:7":["Can turtles swim?","Yes, they can."],"5:8":["What are you going to do tomorrow?","I'm going to visit the museum."],"6:1":["How often do you attend club meetings?","I usually attend them on Fridays."],"6:2":["You are studying now, aren't you?","Yes, I am."],"6:3":["Whose pencil case is this?","It's mine."],"6:4":["When are you moving?","We are moving next Monday."],"6:5":["How do you get to school?","I go by bus."],"6:6":["Which language do you speak?","I speak Turkish."],"6:7":["What should we do to help nature?","We should recycle paper."],"6:8":["What will schools be like in the future?","I think students will use new technology."],"7:1":["What is your friend like?","She is reliable and kind."],"7:2":["How often do you play tennis?","Twice a week."],"7:3":["When did she graduate?","She graduated in 2002."],"7:4":["Where do pandas live?","They live in forests."],"7:5":["Why do you prefer documentaries?","Because they are informative."],"7:6":["Would you like to come to my party?","I'd love to."],"7:7":["What do you hope to do in the future?","I hope I will become a teacher."],"7:8":["Why did you go to the library?","To borrow a book."],"7:9":["How can we reduce waste?","We should reuse and recycle materials."],"7:10":["Which planet is larger, Earth or Jupiter?","Jupiter is larger than Earth."],"8:1":["Would you like to play a board game?","I'd love to, thanks."],"8:2":["Which do you prefer, reading or watching TV?","I prefer reading to watching TV."],"8:3":["How many tomatoes do we need?","We need three."],"8:4":["May I speak to Ada, please?","Sorry, she isn't here. Can I take a message?"],"8:5":["Why do you use the internet?","To research school projects."],"8:6":["Would you rather visit a museum or a nature centre?","I'd rather visit a nature centre."],"8:7":["Have you ever visited Ankara?","Yes, I have."],"8:8":["Can you set the table, please?","Of course. I'll do it now."],"8:9":["When was the telephone invented?","It was invented in the nineteenth century."],"8:10":["What should we do to protect the environment?","We should save water and reduce waste."]};
const PERSONAL_GROUPS=[
 ['Clothes & accessories','bag boots coat dress earring jacket jeans jumper necklace shoes skirt socks sunglasses sweater sweatshirt uniform'],
 ['Face, hair & body','back chin eyebrow eyelash blonde curly straight foot feet tooth teeth'],
 ['Feelings & other words','happy sad like dislike good bad hardworking little beautiful pretty nice handsome old young strong weak lazy fat ugly']
];
const personal=t=>t.grade===3&&t.unit===3;
const PERSONAL_RULES=[
 {title:'Have got / Has got',intro:'Sahip olduğumuz bir şeyi anlatırız. I / You / We / They ile have got; He / She / It ile has got kullanılır.',rows:[['I have got a bag.','Bir çantam var.'],['She has got boots.','Onun botları var.'],["I haven't got a coat.",'Montum yok.'],['Have you got a coat?','Montun var mı?'],['Yes, I have. / No, I haven’t.','Evet, var. / Hayır, yok.']],tip:'Soru sorarken Have veya Has başa gelir. Has she got a jacket? — Yes, she has.',art:['bag','boots']},
 {title:'Am / Is / Are',intro:'Duyguları ve durumları anlatırken I am, He / She / It is, You / We / They are kullanılır.',rows:[['I am happy.','Mutluyum.'],['She is sad.','O üzgün.'],['We are happy.','Biz mutluyuz.'],['She is not sad.','O üzgün değil.'],['Are they happy?','Onlar mutlu mu?']],tip:'I have got a coat: sahiplik. I am happy: duygu veya durum.',art:['happy','sad']},
 {title:'Likes & dislikes',intro:'I like + isim: sevdiğimizi, I dislike / I don’t like + isim: sevmediğimizi söyleriz. Do you like…? ile tercih sorarız.',rows:[['I like my boots.','Botlarımı seviyorum.'],['I dislike this jacket.','Bu ceketi sevmiyorum.'],['Do you like sunglasses?','Güneş gözlüğü sever misin?'],["Yes, I do. / No, I don't.",'Evet, severim. / Hayır, sevmem.']],tip:'Arkadaşınla eşya seçip sor: Do you like…?',art:['boots','jacket','sunglasses']},
 {title:'What are you wearing? / Whose?',intro:'Şu anda giydiğimizi anlatmak için am / is / are wearing kullanılır. Whose ...? bir eşyanın sahibini sorar. İsim + ’s sahiplik bildirir.',rows:[['I am wearing a coat.','Mont giyiyorum.'],['What are you wearing today?','Bugün ne giyiyorsun?'],["I'm wearing jeans and a jacket.",'Kot pantolon ve ceket giyiyorum.'],['Whose bag is this?','Bu kimin çantası?'],["This is Ece's bag.",'Bu Ece’nin çantası.']],tip:'Bir görsel seç, arkadaşına bugün ne giydiğini veya eşyanın kime ait olduğunu sor.',art:['coat','bag','jeans']}
];
const safePersonalArt=new Set('bag boots coat dress earring jacket jeans jumper necklace shoes skirt socks sunglasses sweater sweatshirt uniform back chin eyebrow eyelash blonde curly straight foot feet tooth teeth happy sad like dislike good bad hardworking little'.split(' '));
function shuffled(list,seed){
 const copy=[...list];let state=seed>>>0||1;
 for(let i=copy.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;
}
function makePractice(theme,data,count,images,seed,readIncluded){
 const pool=shuffled(data.practice.filter(w=>!personal(theme)||safePersonalArt.has(identity(w.en))),seed);
 const spelling=pool.filter(w=>/^[a-z]{4,18}$/i.test(w.en)&&new Set(w.en.toLowerCase()).size>2);
 const visual=pool.filter(w=>images.has(identity(w.en)+'|'+identity(w.tr)));
 const sentences=theme.examples.filter(e=>/\s/.test(e.en)&&complete(e.en)&&(!personal(theme)||!/(hair|eyes|hardworking)/i.test(e.en)));
 const story=THEME_STORIES[theme.grade+':'+theme.unit];
 const q=[],k=Math.max(0,count|0),group=Math.ceil(k/6),types=Array.from({length:6},(_,i)=>Array(Math.floor(k/6)+(i<k%6?1:0)).fill(i)).flat();
 function choices(answer,others,i){return shuffled(uniq([answer,...others].filter(Boolean),identity).slice(0,3),seed+i*73);}
 function push(type,prompt,answer,options=[],word=null,clue=''){q.push({type,prompt,answer,options,word,clue});}
 for(let i=0;i<k;i++){
  const w=pool[i%pool.length],type=types[i],j=i-types.indexOf(type);
  if(type===0&&visual.length){
   const a=visual[j%visual.length],alts=pool.filter(x=>identity(x.tr)!==identity(a.tr)).map(x=>x.en);
   push('Look and choose','Görselin İngilizcesini seç.',a.en,choices(a.en,alts,i),a);
  }else if(type===1&&spelling.length){
   const a=spelling[j%spelling.length],at=1+(seed+i)%(a.en.length-2);
   push('Complete the word',a.en.slice(0,at)+'_'+a.en.slice(at+1),a.en,[],null,a.tr);
  }else if(type===2&&spelling.length){
   const a=spelling[(j+group)%spelling.length];let scrambled=shuffled([...a.en],seed+i).join('');
   if(scrambled.toLowerCase()===a.en.toLowerCase())scrambled=[...a.en].reverse().join('');
   push('Unscramble',scrambled.split('').join(' · '),a.en,[],null,a.tr);
  }else if(type===3&&personal(theme)){
   const rows=[['I ___ got a bag.','have',['have','has','is']],['She ___ happy.','is',['am','is','are']],['I am ___ a coat.','wearing',['wearing','wear','wears']],['___ you like boots?','Do',['Do','Does','Is']]];
   const [prompt,answer,opts]=rows[j%rows.length];push('Complete the sentence',prompt,answer,shuffled(opts,seed+i));
  }else if(type===3&&sentences.length){
   const a=sentences[j%sentences.length],tokens=a.en.split(' '),at=Math.max(0,tokens.findIndex((t,n)=>n>0&&/^[A-Za-z]+$/.test(t)&&t.length>=3));
   const answer=tokens[at];tokens[at]='___';push('Complete the sentence',tokens.join(' '),answer,[],null,a.tr);
  }else if(type===4&&story&&readIncluded&&j<(story.length-1)/2){
   const n=1+2*j;push('Read and answer',story[n],story[n+1]);
  }else if(type===5&&personal(theme)){
   const rows=[['I have got ...','a coat','coat'],['I am ...','happy','happy'],['I like ...','boots','boots'],['I am wearing ...','jeans','jeans']];const [prompt,answer,en]=rows[j%rows.length],word=pool.find(w=>w.en===en);push('Make a sentence',prompt,answer,[],word&&images.has(identity(word.en)+'|'+identity(word.tr))?word:null,word&&!images.has(identity(word.en)+'|'+identity(word.tr))?word.tr:'');
  }else if(type===5&&sentences.length){
   const a=sentences[j%sentences.length];let tokens=shuffled(a.en.split(' '),seed+i);if(tokens.join(' ')===a.en)tokens.reverse();
   push('Put the sentence in order',tokens.join(' / '),a.en,[],null,a.tr);
  }else if(w){
   const reverse=i%2===0;const answer=reverse?w.en:w.tr;const alts=pool.filter(a=>identity(a.en)!==identity(w.en)&&identity(a.tr)!==identity(w.tr)).map(a=>reverse?a.en:a.tr);
   push('Choose the meaning',reverse?w.tr:w.en,answer,choices(answer,alts,i));
  }
 }
 return q;
}

function referencePages(selected){return SECTIONS.filter(([id])=>selected.has(id)&&id!=='key').flatMap(([id])=>REFERENCE[id]);}
function keyEnabled(s){return ['reading','practice','assessment'].some(id=>s.has(id));}
function documentName(t){return 'Diji-Medu-'+t.grade+'-Sinif-'+String(t.unit).padStart(2,'0')+'-'+t.title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/-$/,'')+'.pdf';}
function brandItems(papi,{x=10,y=2,height=16,color=WHITE,labelSize=7.1}={}){
 const width=papi?height*papi.width/papi.height:0;
 const items=papi?[{type:'image',value:papi.value,width,height,x,y}]:[];
 items.push({type:'text',value:'DijiMedu',x:x+(papi?width+3:0),y:y+height*.69,size:labelSize,style:'bold',color});
 return items;
}
function headerItems(theme,papi,accent){
 const label=theme.grade+'. SINIF  •  '+(theme.source==='2018'?'ÜNİTE ':'TEMA ')+theme.unit;
 return [
  {type:'rect',x:0,y:0,width:210,height:20,fill:accent},
  ...brandItems(papi),
  {type:'text',value:label,x:145,y:12,size:3.6,style:'bold',color:WHITE}
 ];
}
function referenceHeader(theme,papi,cover){
 if(!cover)return headerItems(theme,papi,PURPLE);
 return [
  {type:'rect',x:16.5,y:14.4,width:57.5,height:14.2,fill:'#6441b8'},
  {type:'rect',x:164,y:16,width:32,height:12,fill:'#fffbf2'},
  ...brandItems(papi,{x:18.5,y:15,height:13,labelSize:6.3})
 ];
}
function footerItems(page,papi,mono){
 const ink=mono?'#333333':MUTED;
 const footer=[
  {type:'rect',x:0,y:281.5,width:210,height:15.5,fill:WHITE},
  {type:'line',x:10,y:282,x2:200,y2:282,color:'#d8d2e0'}
 ];
 const label=(value,x,size=3.2)=>({type:'text',value,x,y:290.5,size,style:'bold',color:ink});
 if(papi){
  const height=11,width=height*papi.width/papi.height;
  footer.push({type:'image',value:papi.value,width,height,x:10+(12-width)/2,y:283.5});
 }
 footer.push(label('DijiMedu - App Store/Play Store',24),label('dijimedu.com - '+YEAR,83),label(String(page).padStart(2,'0'),194));
 return footer;
}
function balancedWordPages(words,columns,capacity,fits){
 const count=words.length;
 const minimum=Math.max(1,Math.ceil(count/(columns*capacity)));
 for(let pageCount=minimum;pageCount<=Math.max(1,count);pageCount++){
  const perPage=Math.floor(count/pageCount),extra=count%pageCount;
  const pages=Array.from({length:pageCount},(_,i)=>{
   const start=i*perPage+Math.min(i,extra);
   return words.slice(start,start+perPage+(i<extra?1:0));
  });
  if(pages.every(fits))return pages;
 }
 return [words];
}
function compose({theme,selected,data,images=new Map(),paper='color',questionCount=16,customKey=null,edition=null,heroImage=null,readingImage=null,papi=null,answerOnly=false,practiceSeed=1,practiceQuestions=null,materialIdentity},factory){
 const active=new Set(selected);
 if(answerOnly)selected=new Set(['key']);
 const measure=factory(),pages=[],sections=[],pt=72/25.4,W=210,H=297,L=10,R=200,span=R-L,base=theme.grade<=4?3.65:3.4;
 let p,y,part,partTitle;
 const color=paper==='mono'?['#f5f5f5','#f7f7f7','#efefef','#f4f4f4','#f0f0f0']:COLORS;
 const hues=paper==='mono'?Array(5).fill('#343434'):INKS;
 const accent=paper==='mono'?'#333333':PURPLE;
 const wrap=(s,w,size=base,style='normal')=>{measure.setFont('WorksheetNoto',style).setFontSize(size*pt);return measure.splitTextToSize(clean(s),w);};
 function text(value,x,y,size=base,style='normal',col=INK){p.push({type:'text',value:String(value),x,y,size,style,color:paper==='mono'?'#222222':col});}
 // White title text is kept white in both versions.
 function white(value,x,y,size=base,style='bold'){p.push({type:'text',value:String(value),x,y,size,style,color:WHITE});}
 function box(x,y,width,height,fill,stroke){p.push({type:'rect',x,y,width,height,fill,stroke});}
 function line(x,y,x2,y2=y,col='#b8c1ce'){p.push({type:'line',x,y,x2,y2,color:paper==='mono'?'#888888':col});}
 function centered(s,x,y,w,size=base,style='normal',col=INK){measure.setFont('WorksheetNoto',style).setFontSize(size*pt);text(s,x+(w-measure.getTextWidth(s))/2,y,size,style,col);}
 function newPage(id,title,sub){
  part=id;partTitle=title;p=[];pages.push(p);sections.push({section:id,sections:[id]});
  box(0,0,W,H,WHITE);
  p.push(...headerItems(theme,papi,accent));
  text(sectionList(theme).find(([k])=>k===id)?.[1]?.toLocaleUpperCase('tr')||'DijiMedu',L,28,3.3,'bold',GREEN);
  const titleLines=wrap(title,span,6.1,'bold');titleLines.forEach((v,i)=>text(v,L,39+i*7,6.1,'bold'));
  y=43+(titleLines.length-1)*7;
  if(sub){for(const v of wrap(sub,span,3.55,'bold')){text(v,L,y+4,3.55,'bold',MUTED);y+=5;} }
  y+=4;
 }
 function ensure(h,title,sub){if(y+h>280){newPage(part,title,sub||'Devam');}}
 function para(s,x,yy,w,size=base,style='normal',col=INK,lead=size+1.6){
  for(const row of wrap(s,w,size,style)){text(row,x,yy,size,style,col);yy+=lead;}return yy;
 }
 function img(media,x,yy,w,h){if(!media)return;const scale=Math.min(w/media.width,h/media.height),iw=media.width*scale,ih=media.height*scale;p.push({type:'image',value:media.value,x:x+(w-iw)/2,y:yy+(h-ih)/2,width:iw,height:ih});}
 function band(s,hue=accent){box(L,y,span,9,hue);white(s,L+3,y+6,3.6,'bold');y+=12;}
 function card(en,tr,i,title,sub){
  const a=wrap(en,span-16,4.2,'bold'),b=wrap(tr,span-16,3.7),h=9+a.length*5.5+b.length*4.9;
  ensure(h+3,title,sub);box(L,y,span,h,color[i%5]);text(String(i+1).padStart(2,'0'),L+3,y+6,3.4,'bold',hues[i%5]);
  let yy=y+6;a.forEach(v=>{text(v,L+13,yy,4.2,'bold');yy+=5.5;});b.forEach(v=>{text(v,L+13,yy,3.7,'normal',MUTED);yy+=4.9;});y+=h+3;
 }
 const phrasePairs=uniq(data.phrases,w=>identity(w.en)+'|'+identity(w.tr));
 const story=THEME_STORIES[theme.grade+':'+theme.unit],qs=practiceQuestions||makePractice(theme,data,questionCount,images,practiceSeed,active.has('reading'));
 function editorialBlock(title,body,index=0){
  const rows=body.split('\n').flatMap(row=>wrap(row,span-12,base)),height=14+rows.length*(base+1.6);
  ensure(height+4,partTitle);box(L,y,span,height,color[index%5]);
  if(title)text(title,L+5,y+6,3.9,'bold',hues[index%5]);
  rows.forEach((row,i)=>text(row,L+5,y+13+i*(base+1.6)));y+=height+4;
 }
 function editorialQuestions(activity){
  activity.questions.forEach(([prompt],i)=>{
   const value=(i+1)+'. '+prompt,rows=wrap(value,span-10,base,'bold');
   const height=19+rows.length*(base+1.6);
   ensure(height+4,activity.title);box(L,y,span,height,color[i%5]);
   para(value,L+5,y+6,span-10,base,'bold');line(L+5,y+height-4,R-5);
   y+=height+4;
  });
 }
 function assessmentTest(activity){
  const gap=6,width=(span-gap)/2,lead=base+1.6;
  const cards=activity.questions.map(([prompt,,choices],i)=>{
   const title=wrap((i+1)+'. '+prompt,width-11,base,'bold');
   const options=choices.map((option,j)=>wrap(String.fromCharCode(65+j)+')  '+option,width-16,base));
   const height=12+(title.length+options.reduce((sum,option)=>sum+option.length,0))*lead+options.length*1.5;
   return {title,options,height};
  });
  const rows=Array.from({length:Math.ceil(cards.length/2)},(_,i)=>cards.slice(i*2,i*2+2));
  rows.forEach((row,i)=>{
   const height=Math.max(...row.map(card=>card.height));
   ensure(height+5,activity.title);
   row.forEach(({title,options},j)=>{
    const x=L+j*(width+gap);
    box(x,y,width,height,color[(i*2+j)%5],'#d7d0e3');
    title.forEach((part,k)=>text(part,x+5,y+7+k*lead,base,'bold'));
    let top=y+10+title.length*lead;
    for(const option of options){
     option.forEach(part=>{text(part,x+8,top);top+=lead;});top+=1.5;
    }
   });
   y+=height+5;
  });
 }
 function pill(title,index,indent=0){
  box(L+indent,y,Math.min(span-indent,Math.max(47,measure.setFont('WorksheetNoto','bold').setFontSize(3.65*pt).getTextWidth(title)+11)),8,color[index%5],hues[index%5]);
  text(title,L+indent+4,y+5.5,3.65,'bold',hues[index%5]);y+=11;
 }
 function bilingualTable(title,entries,index){
  const cellWidth=(span-20)/2;
  const rows=entries.map(([en,tr])=>[wrap(en,cellWidth,base,'bold'),wrap(tr,cellWidth)]);
  const rowHeight=pair=>4.2+Math.max(...pair.map(cell=>cell.length))*5;
  const total=rows.reduce((sum,row)=>sum+rowHeight(row)+1,0);
  ensure(total+18<=228?total+18:18+(rows[0]?rowHeight(rows[0]):0),partTitle);pill(title,index);
  rows.forEach((pair,i)=>{
   const h=rowHeight(pair);
   if(y+h+1>280){newPage(part,partTitle,'Devam');pill(title,index);}
   box(L,y,span,h,i%2?WHITE:color[index%5],'#d5d1df');line(L+span/2,y+.8,L+span/2,y+h-.8,'#d5d1df');
   pair.forEach((cell,j)=>cell.forEach((v,k)=>text(v,L+5+j*span/2,y+5.7+k*5,base,j?'normal':'bold')));
   y+=h+1;
  });y+=3;
 }
 if(selected.has('cover')&&edition){
  newPage('cover',theme.title.toLocaleUpperCase('en'),edition.subtitle+'  •  '+YEAR);
  box(L,y,span,17,color[1]);para(edition.topics,L+5,y+10,span-10,4,'bold');y+=23;
  if(heroImage){img(heroImage,L,y,span,124);y+=130;}
  editorialBlock('Bu ünitede',theme.goal,0);
  editorialBlock('Birlikte öğrenelim','Bir arkadaşından bir eşya rica et. Sonra sınıf için bir kural söyle ve sayıları sesli tekrar et.',2);
 }else if(selected.has('cover')){
  newPage('cover',theme.title.toLocaleUpperCase('en'),YEAR+'  •  '+theme.grade+'. sınıf · '+theme.unit+'. '+(theme.source==='2018'?'ünite':'tema'));
  const hero=personal(theme)?['coat','boots','bag'].map(en=>data.words.find(w=>w.en===en)).filter(Boolean).map(w=>images.get(identity(w.en)+'|'+identity(w.tr))).filter(Boolean):[...images.values()].slice(0,3);
  box(L,y,span,70,color[0],'#d7d0e3');
  img(papi,L+5,y+5,49,59);
  const offset=papi?58:5;
  text("Hello! Let's explore.",L+offset,y+10,5.1,'bold',hues[0]);
  para(theme.goal,L+offset,y+18,span-offset-5,4,'bold',INK,5.5);
  hero.forEach((media,i)=>{const w=(span-offset-7)/3;box(L+offset+i*w,y+36,w-2,29,WHITE);img(media,L+offset+i*w+1,y+37,w-4,27);});
  y+=77;
  band('Bu temada');
  const tiles=[['VOCABULARY',data.words.length+' kelime ve ifade'],['GRAMMAR',personal(theme)?'Have got, be, like ve wearing':'Dil bilgisi ve örnekler'],['COMMUNICATION','Günlük konuşma ve okuma'],['PRACTICE',qs.length+' karma pekiştirme sorusu']].filter((_,i)=>[active.has('words')||active.has('glossary'),active.has('grammar'),active.has('phrases')||active.has('reading'),active.has('practice')][i]);
  const tw=(span-4)/2;
  tiles.forEach(([label,body],i)=>{const x=L+(i%2)*(tw+4),yy=y+Math.floor(i/2)*25;box(x,yy,tw,22,color[i%5]);text(label,x+4,yy+6,3.5,'bold',hues[i%5]);para(body,x+4,yy+13,tw-8,3.5,'bold');});y+=Math.ceil(tiles.length/2)*25+5;
  editorialBlock("Let's warm up!",theme.task||theme.goal,2);
  text(theme.source==='2018'?'2018 öğretim programı':'Türkiye Yüzyılı Maarif Modeli',L,273,3.2,'normal',MUTED);
 }
 if(selected.has('words')&&personal(theme)&&!edition){
  for(const [index,[title,terms]] of PERSONAL_GROUPS.entries()){
   const list=terms.split(' ').map(en=>data.words.find(w=>identity(w.en)===en)).filter(Boolean);
   if(!list.length)continue;
   newPage('words',title,'Picture Dictionary  •  '+list.length+' kelime');
   if(active.has('glossary'))sections.at(-1).sections.push('glossary');
   const illustrated=list.filter(w=>safePersonalArt.has(identity(w.en))),extra=list.filter(w=>!safePersonalArt.has(identity(w.en)));
   const cols=4,gap=3,w=(span-gap*3)/4;
   const h=index===0?52:49;
   illustrated.forEach((word,i)=>{
    if(i%cols===0)ensure(h+gap,title);
    const x=L+(i%cols)*(w+gap),media=images.get(identity(word.en)+'|'+identity(word.tr));
    box(x,y,w,h,color[i%5]);box(x+2,y+2,w-4,h-17,WHITE);img(media,x+3,y+3,w-6,h-19);
    if(!media)centered('Görsel yok',x,y+19,w,3,'normal',MUTED);
    centered(word.en,x,y+h-11,w,3.6,'bold');wrap(word.tr,w-4,3).slice(0,2).forEach((v,k)=>centered(v,x,y+h-5+k*3.5,w,3,'normal',MUTED));
    if(i%cols===cols-1||i===illustrated.length-1)y+=h+gap;
   });
   if(index===1)editorialBlock('One / Two','1 foot — 2 feet    •    1 tooth — 2 teeth\nCurly hair: kıvırcık saç. Straight line: düz çizgi.',1);
   if(extra.length){
    ensure(20,title);band('Other words / Ek kelimeler',hues[1]);
    const ew=(span-4)/2;
    extra.forEach((word,i)=>{
     if(i%2===0)ensure(15,title);
     const x=L+(i%2)*(ew+4);
     box(x,y,ew,13,color[i%5]);text(word.en,x+3,y+5,3.5,'bold');para(word.tr,x+3,y+10,ew-6,3.1,'normal',MUTED,3.5);
     if(i%2===1||i===extra.length-1)y+=15;
    });
   }
  }
 }else if(selected.has('words')){
  const title='Picture Dictionary',cols=theme.grade<=4?4:5,gap=2.5,w=(span-gap*(cols-1))/cols;
  const cards=data.words.map((word,index)=>({word,index,en:wrap(word.en,w-4,3.25,'bold'),tr:wrap(word.tr,w-4,3)}));
  const missing=cards.filter(({word})=>!images.has(identity(word.en)+'|'+identity(word.tr))).length;
  const rows=group=>Array.from({length:Math.ceil(group.length/cols)},(_,i)=>group.slice(i*cols,(i+1)*cols));
  const rowHeight=row=>31+Math.max(...row.map(({en,tr})=>en.length*4.25+tr.length*4));
  const room=228-(missing?11:0);
  const height=row=>rowHeight(row)+gap;
  const groups=balancedWordPages(cards,cols,5,group=>rows(group).reduce((sum,row)=>sum+height(row),0)<=room);
  groups.forEach((group,pageIndex)=>{
   newPage('words',title,'İngilizce–Türkçe  •  '+cards.length+' kelime  •  '+(pageIndex+1)+' / '+groups.length);
   const rowCount=Math.ceil(groups[0].length/cols);
   const evenlySpaced=Array.from({length:rowCount},(_,i)=>{
    const step=Math.floor(group.length/rowCount),extra=group.length%rowCount;
    const start=i*step+Math.min(i,extra);
    return group.slice(start,start+step+(i<extra?1:0));
   }).filter(row=>row.length);
   const grid=evenlySpaced.reduce((sum,row)=>sum+height(row),0)<=room?evenlySpaced:rows(group);
   const extra=groups.length>1&&grid.length?Math.min(19,(room-grid.reduce((sum,row)=>sum+height(row),0))/grid.length):0;
   grid.forEach(row=>{
    const h=rowHeight(row)+extra;
    row.forEach(({word,index,en,tr},j)=>{
     const x=L+(cols-row.length)*(w+gap)/2+j*(w+gap),tint=color[index%5],media=images.get(identity(word.en)+'|'+identity(word.tr));
     box(x,y,w,h,tint);box(x+2,y+2,w-4,23+extra,WHITE);img(media,x+3,y+3,w-6,21+extra);
     if(!media)centered('Görsel eksik',x,y+15+extra/2,w,3.05,'normal',MUTED);
     box(x+2,y+2,8,5,hues[index%5]);white(String(index+1),x+3,y+5.5,2.8);
     let yy=y+29+extra;
     for(const value of en){centered(value,x,yy,w,3.25,'bold');yy+=4.25;}
     for(const value of tr){centered(value,x,yy,w,3,'normal',MUTED);yy+=4;}
    });
    y+=h+gap;
   });
   if(missing&&pageIndex===groups.length-1)para(missing+' kart için doğrulanmış görsel bulunamadı.',L,y+5,span,3.1,'normal',MUTED);
  });
 }
 if(edition){
  if(selected.has('glossary')){
   newPage('glossary','Words in context','Sınıf eşyaları, sınıf eylemleri ve sayılar');
   function groupRows({title,entries:terms},index){
    const entries=terms.map(pair=>pair.join(' — '));
    const columns=entries.length>=24?3:2,gap=3,w=(span-gap*(columns-1))/columns;
    const split=Math.ceil(entries.length/columns);
    const cells=Array.from({length:split},(_,i)=>Array.from({length:columns},(_,j)=>entries[i+j*split]||''));
    const lines=cells.map(row=>row.map(v=>wrap(v,w-8,3.5)));
    const heights=lines.map(pair=>Math.max(...pair.map(x=>x.length))*5+3);
    ensure(21+heights.reduce((a,b)=>a+b+1.1,0),'Words in context');
    band(title,hues[index%5]);
    lines.forEach((pair,i)=>{
     pair.forEach((cell,j)=>{
      if(!cell.length||!cell[0])return;
      const x=L+j*(w+gap);
      box(x,y,w,heights[i],i%2?WHITE:color[index%5],'#cfc8dd');
      cell.forEach((v,k)=>text(v,x+4,y+4+k*5,3.5));
     });
     y+=heights[i]+1.1;
    });y+=5;
   }
   edition.glossary.forEach(groupRows);
  }
  if(selected.has('phrases')){
   newPage('phrases','Useful Phrases','Aynı sınıf, üç farklı konuşma amacı');
   edition.phraseGroups.forEach((group,i)=>bilingualTable(group.title,group.examples,i));
  }
  for(const [id,title] of [['grammar','Grammar Lab'],['tables','Language tables'],['examples','Examples in context']]){
   if(!selected.has(id))continue;
   newPage(id,title);
   edition.grammar.forEach((rule,i)=>{
    if(id==='grammar'){
     editorialBlock(rule.title,rule.intro,i);
     editorialBlock('Dikkat',rule.tip,2);
    }else{
     bilingualTable(rule.title,id==='tables'?rule.rows:rule.rows.slice(0,2),i);
    }
   });
  }
  if(selected.has('dialogues')){
   const title='Classroom conversations';
   const height=edition.dialogues.reduce((sum,d)=>sum+18+d.lines.flatMap(row=>wrap(row,span-12,base)).length*(base+1.6),14);
   if(part==='examples'&&y+height<=280){
    sections.at(-1).sections.push('dialogues');
    part='dialogues';partTitle=title;pill(title,3);
   }else newPage('dialogues',title,'Konuşmaları canlandır. Sonra eşya ve sayıları değiştir.');
   edition.dialogues.forEach((d,i)=>editorialBlock(d.title,d.lines.join('\n'),i));
  }
  for(const id of ['reading','practice','assessment']){
   if(!selected.has(id))continue;
   const activity=edition[id];
   const sub=id==='reading'?'Metni oku ve soruları cevapla.':id==='assessment'?'Her soru için bir seçeneği işaretle.':'';
   newPage(id,activity.title,sub);
   if(id==='reading'){
    if(readingImage){
     const artWidth=98,textX=L+artWidth+4,textWidth=R-textX;
     const storyLines=wrap(activity.text,textWidth-10,base);
     const panelHeight=Math.max(67,15+storyLines.length*(base+1.6));
     img(readingImage,L,y,artWidth,panelHeight);
     box(textX,y,textWidth,panelHeight,color[0]);
     text('Read the story',textX+5,y+7,3.9,'bold',hues[0]);
     storyLines.forEach((row,i)=>text(row,textX+5,y+14+i*(base+1.6)));
     y+=panelHeight+5;
    }else editorialBlock('Read the story',activity.text,0);
   }
   if(id==='assessment')assessmentTest(activity);else editorialQuestions(activity);
  }
  if(selected.has('key')&&keyEnabled(active)){
   newPage('key','Answer key',theme.title);
   for(const id of ['reading','practice','assessment']){
    if(!active.has(id))continue;
    const activity=edition[id];

    const answers=activity.questions.map(([,a],i)=>(i+1)+'. '+a).join('\n');
    editorialBlock(activity.title,answers,1);
   }
   editorialBlock('MEB kazanımları',edition.outcomes.join('\n'),2);
   for(const source of edition.sources)editorialBlock('Kaynak',source.title,0);
  }
 }else{
 if(selected.has('glossary')){
  const visible=new Set(active.has('words')?data.words.map(w=>identity(w.en)+'|'+identity(w.tr)):[]);
  const rows=data.glossary.filter(w=>!visible.has(identity(w.en)+'|'+identity(w.tr)));
  if(rows.length){
   newPage('glossary','Word Bank','Görsel sözlük dışında kalan '+rows.length+' kelime');
   bilingualTable('English / Türkçe',rows.map(w=>[w.en,w.tr]),0);
  }else if(active.has('words')&&sections.length&&!personal(theme)){
   sections.at(-1).sections.push('glossary');
  }
 }
 if(selected.has('grammar')){
  if(personal(theme)){
   PERSONAL_RULES.forEach((rule,i)=>{
    newPage('grammar',rule.title,'Grammar Lab  •  '+(i+1)+' / '+PERSONAL_RULES.length);
    editorialBlock('Nasıl kullanılır?',rule.intro,i);
    const art=rule.art.map(en=>data.words.find(w=>w.en===en)).filter(Boolean).map(w=>({w,media:images.get(identity(w.en)+'|'+identity(w.tr))})).filter(a=>a.media);
    if(art.length){
     const w=(span-(art.length-1)*4)/art.length;
     art.forEach(({w:word,media},j)=>{const x=L+j*(w+4);box(x,y,w,52,color[j%5]);img(media,x+4,y+3,w-8,40);centered(word.en,x,y+48,w,3.5,'bold');});y+=57;
    }
    bilingualTable('Cümle nasıl kurulur?',rule.rows,i);
    editorialBlock("Papi's tip",rule.tip,2);
   });
  }else{
   newPage('grammar','Grammar Lab','Temanın hedef yapıları, anlamları ve örnek kullanımları');
   const rules=theme.grammar.split(/;\s+|\.\s+(?=[A-ZİŞÇÖĞ])/).filter(Boolean);
   rules.forEach((rule,i)=>editorialBlock('Kural '+(i+1),rule,i));
   bilingualTable('Study the examples',theme.examples.map(e=>[e.en,e.tr]),1);
   const dialogue=THEME_DIALOGUES[theme.grade+':'+theme.unit];
   if(dialogue)editorialBlock('Cümleyi gerçek hayatta kullan',dialogue.map((v,i)=>(i%2?'B: ':'A: ')+v).join('\n'),2);
   editorialBlock('Kendin dene',theme.task||theme.goal,3);
  }
 }
 if(selected.has('phrases')&&!(personal(theme)&&active.has('reading'))){
  newPage('phrases','Conversation corner','Kalıpları öğren, bir arkadaşınla konuş.');
  const dialogue=THEME_DIALOGUES[theme.grade+':'+theme.unit];
  if(dialogue)editorialBlock('A / B',dialogue.map((v,i)=>(i%2?'B: ':'A: ')+v).join('\n'),1);
  const examples=new Set(theme.examples.map(e=>identity(e.en)+'|'+identity(e.tr)));
  const pairs=active.has('grammar')?phrasePairs.filter(e=>!examples.has(identity(e.en)+'|'+identity(e.tr))):phrasePairs;
  if(pairs.length)bilingualTable('Useful phrases',pairs.map(({en,tr})=>[en,tr]),0);
  editorialBlock('Pair work',theme.task||theme.goal,2);
 }
 if(selected.has('reading')){
  newPage('reading','A day with Papi','Look, read and understand  •  '+theme.title);
  const art=personal(theme)?['bag','coat','boots'].map(en=>data.words.find(w=>w.en===en)).filter(Boolean).map(w=>images.get(identity(w.en)+'|'+identity(w.tr))).filter(Boolean):[...images.values()].slice(0,3);
  if(papi||art.length){
   box(L,y,span,54,color[0]);img(papi,L+3,y+3,43,48);
   const offset=papi?48:4,w=(span-offset-5)/Math.max(1,art.length);
   art.forEach((a,i)=>img(a,L+offset+i*w,y+3,w-3,33));para('Before you read: What can you name?',L+offset,y+43,span-offset-4,3.7,'bold');y+=59;
  }
  if(story)editorialBlock('Read the story',story[0],1);
  if(!active.has('practice')&&story)editorialQuestions({title:'Read and answer',questions:Array.from({length:(story.length-1)/2},(_,i)=>[story[i*2+1],story[i*2+2]])});
  else if(active.has('practice'))editorialBlock('Read & answer','Pekiştirme bölümündeki okuma sorularını cevaplamak için metne dön.',2);
  const dialogue=THEME_DIALOGUES[theme.grade+':'+theme.unit];
  if(dialogue&&(!active.has('phrases')||personal(theme))){
   if(active.has('phrases'))sections.at(-1).sections.push('phrases');
   editorialBlock('Conversation corner',dialogue.map((v,i)=>(i%2?'B: ':'A: ')+v).join('\n'),3);
   if(active.has('phrases')&&personal(theme))bilingualTable('Useful phrases',[["Have you got any T-shirts?",'Tişörtlerin var mı?'],["Whose dress is this?",'Bu kimin elbisesi?'],["I like sunglasses.",'Güneş gözlüklerini severim.']],1);
  }
 }
 if(selected.has('practice')){
  const title='Theme Challenge',gap=4,w=(span-gap)/2;
  newPage('practice',title,qs.length+' karma pekiştirme sorusu');
  let i=0;
  while(i<qs.length){
   const type=qs[i].type,group=[];while(i<qs.length&&qs[i].type===type){group.push({...qs[i],number:i+1});i++;}
   if(personal(theme)&&group[0].number===Math.floor(qs.length/2)+1&&qs.length===24)newPage('practice',title,'Devam');
   ensure(34,title);band(type,hues[1]);
   for(let j=0;j<group.length;j+=2){
    const row=group.slice(j,j+2).map(q=>{
     const media=q.word&&images.get(identity(q.word.en)+'|'+identity(q.word.tr));
     const usable=w-10-(media?27:0),prompt=wrap(q.number+'. '+q.prompt,usable,3.65,'bold');
     const clue=q.clue?wrap(q.clue,usable,3.2):[];
     const opts=q.options.map((o,k)=>wrap(String.fromCharCode(65+k)+') '+o,usable,3.4));
     const h=Math.max(media?31:0,8+prompt.length*5+clue.length*4.3+opts.reduce((n,v)=>n+v.length*4.4,0)+(opts.length?2:9));
     return {q,media,prompt,clue,opts,h};
    });
    const h=Math.max(...row.map(a=>a.h));
    if(y+h+3>280){newPage('practice',title,'Devam');band(type,hues[1]);}
    row.forEach(({q,media,prompt,clue,opts},k)=>{
     const x=L+k*(w+gap);box(x,y,w,h,color[(q.number-1)%5],'#ded9e6');
     let yy=y+6;
     prompt.forEach(v=>{text(v,x+4,yy,3.65,'bold');yy+=5;});
     clue.forEach(v=>{text(v,x+4,yy,3.2,'normal',MUTED);yy+=4.3;});
     opts.forEach(option=>option.forEach(v=>{text(v,x+6,yy,3.4);yy+=4.6;}));
     if(media)img(media,x+w-27,y+3,24,h-6);
     if(!opts.length)line(x+4,y+h-4,x+w-(media?29:4));
    });y+=h+2;
   }
  }
 }
 if(customKey){
  newPage('key','Answer Key','Seçilen etkinliklerin cevapları');
  customKey.forEach((a,i)=>{const rows=wrap(a,span-10,3.9,'bold'),h=8+rows.length*5.5;ensure(h+3,'Answer Key');box(L,y,span,h,color[i%5]);rows.forEach((v,j)=>text(v,L+5,y+6+j*5.5,3.9,'bold'));y+=h+4;});
 }else if(selected.has('key')&&keyEnabled(active)){
  newPage('key','Answer Key','Seçilen etkinliklerin cevapları');
  if(active.has('reading')&&!active.has('practice')&&story){band('Read & Understand',hues[1]);bilingualTable('Answers',Array.from({length:(story.length-1)/2},(_,i)=>[String(i+1),story[i*2+2]]),1);}
  if(active.has('practice')){ensure(20,'Answer Key');band('Theme Challenge',hues[0]);const half=Math.ceil(qs.length/2);bilingualTable('Answers',Array.from({length:half},(_,i)=>[String(i+1)+'. '+qs[i].answer,qs[i+half]?String(i+half+1)+'. '+qs[i+half].answer:'']),0);}

 }
 }
 pages.forEach((items,i)=>{items.push(...footerItems(i+1,papi,paper==='mono'));if(materialIdentity)root.DMMaterialIdentity?.footer(items,materialIdentity,measure,'theme');});
 return {title:theme.grade+'. Sınıf · '+theme.title,pages,pageSections:sections,blob:()=>toBlob(pages,factory)};

}
function toBlob(pages,factory){
 if(!pages.length)throw Error('İçerik seçilmedi.');
 const pdf=factory(),pt=72/25.4;
 pages.forEach((items,i)=>{
  if(i)pdf.addPage();
  for(const item of items){
   if(item.type==='rect'){pdf.setFillColor(item.fill||WHITE);if(item.stroke){pdf.setDrawColor(item.stroke);pdf.roundedRect(item.x,item.y,item.width,item.height,1.5,1.5,'FD');}else pdf.roundedRect(item.x,item.y,item.width,item.height,1.5,1.5,'F');}
   else if(item.type==='line')pdf.setDrawColor(item.color||'#999999').setLineWidth(.2).line(item.x,item.y,item.x2,item.y2);
   else if(item.type==='image')pdf.addImage(item.value,item.value.startsWith('data:image/png')?'PNG':'JPEG',item.x,item.y,item.width,item.height);
   else pdf.setTextColor(item.color||INK).setFont('WorksheetNoto',item.style||'normal').setFontSize(item.size*pt).text(item.value,item.x,item.y);
  }
 });
 return pdf.output('blob');
}
function refKey(selected,factory,theme,papi,materialIdentity){
 const fake={...theme,examples:[]};
 const answers=[];
 if(selected.has('reading'))answers.push('READ & ANSWER: 1. At home. 2. A salad. 3. Grandpa. 4. Grandpa’s. 5. Yes, Deniz is.');
 if(selected.has('practice'))answers.push('PRACTICE 01: A: 1-c, 2-a, 3-e, 4-b, 5-d. B: 1. is riding, 2. am taking, 3. are having, 4. isn’t cooking, 5. Is / playing, 6. are organising. C: 1. go, 2. is playing, 3. cooks, 4. are camping, 5. isn’t washing, 6. read.','PRACTICE 02: D: 1. isn’t he, 2. are they, 3. aren’t you, 4. is she, 5. aren’t we. E: 1. my, 2. hers, 3. their, 4. ours, 5. your. F: 1. It is mine. 2. They are hers. 3. It is ours. 4. They are yours.');

 return compose({theme:fake,selected:new Set(),data:{words:[],glossary:[],phrases:[],practice:[]},customKey:answers,papi,materialIdentity},factory);
}
let catalogPromise,libPromise;
function loadCatalog(){return catalogPromise??=fetch(BASE+'catalog-v1.json',{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error('Tema kataloğu yüklenemedi.');return r.json();}).then(themeCatalog).catch(e=>{catalogPromise=null;throw e;});}
async function pdfLib(){
 if(root.PDFLib)return root.PDFLib;
 libPromise??=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/pdf-lib-1.17.1.min.js';s.onload=()=>root.PDFLib?ok(root.PDFLib):fail(Error('PDF sayfa aracı yüklenemedi.'));s.onerror=()=>{s.remove();fail(Error('PDF sayfa aracı yüklenemedi.'));};document.head.append(s);}).catch(e=>{libPromise=null;throw e;});
 return libPromise;
}
async function referenceLayout(theme,selected,factory,papi,materialIdentity){
 const ids=referencePages(selected);
 const branding=ids.map((n,i)=>[...referenceHeader(theme,papi,n===1),...footerItems(i+1,papi,false)]);
 if(materialIdentity){const measure=factory();branding.forEach(items=>root.DMMaterialIdentity?.footer(items,materialIdentity,measure,'theme'));}
 const pages=ids.map((n,i)=>[{type:'image',value:BASE+'family-life/page-'+String(n).padStart(2,'0')+'.jpg',x:0,y:0,width:210,height:297},...branding[i]]);
 const pageSections=ids.map(n=>({section:SECTIONS.find(([k])=>REFERENCE[k].includes(n))?.[0]}));
 return {title:theme.grade+'. Sınıf · '+theme.title,pages,pageSections,async blob(){
  const res=await fetch(BASE+'family-life/book.pdf',{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error('Yayın PDF’si yüklenemedi.');
  const {PDFDocument}=await pdfLib(),source=await PDFDocument.load(await res.arrayBuffer()),target=await PDFDocument.create();
  const originals=await target.copyPages(source,ids.map(n=>n-1));
  const brandPDF=await PDFDocument.load(await toBlob(branding,factory).arrayBuffer());
  const overlays=await target.embedPdf(brandPDF,brandPDF.getPageIndices());
  originals.forEach((page,i)=>{target.addPage(page);page.drawPage(overlays[i],page.getSize());});
  return new Blob([await target.save()],{type:'application/pdf'});
 }};
}
async function findImages(words,signal,onProgress,mono){
 const result=new Map(),resolver=root.DMWordImagePool;
 if(!resolver?.resolve)return result;
 const used=new Set(),eligible=words;
 for(let i=0;i<eligible.length;i+=6){
  signal.throwIfAborted();
  const batch=await Promise.all(eligible.slice(i,i+6).map(async word=>{
   try{const src=await resolver.resolve(word.en,word.tr,256);if(!src)return null;
    const image=await root.DMTeacherWorksheet.openImage(src,signal);return {key:identity(word.en)+'|'+identity(word.tr),src,media:mono?economicalImage(image,420):root.DMTeacherWorksheet.printableImage(image)};
   }catch{signal.throwIfAborted();return null;}
  }));
  for(const w of batch)if(w&&!used.has(w.src)){result.set(w.key,w.media);used.add(w.src);}
  onProgress?.(Math.min(i+6,eligible.length),eligible.length,result.size);
 }
 return result;
}
function economicalImage(image,max){
 const canvas=document.createElement('canvas'),ratio=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight));
 canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
 canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.filter='grayscale(1)';ctx.globalAlpha=.65;ctx.drawImage(image,0,0,canvas.width,canvas.height);
 return {value:canvas.toDataURL('image/jpeg',.83),width:canvas.width,height:canvas.height};
}
async function loadIllustration(path,signal,mono){
 const src=BASE+path;
 const response=await fetch(src,{signal});
 if(!response.ok)throw Error('Yayın görseli yüklenemedi.');
 const file=await response.blob(),url=URL.createObjectURL(file);
 try{
  const image=await root.DMTeacherWorksheet.openImage(url,signal);
  if(mono)return economicalImage(image,1100);
  const value=await new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
   reader.readAsDataURL(file);
  });
  return {value,width:image.naturalWidth,height:image.naturalHeight};
 }finally{URL.revokeObjectURL(url);}
}
async function loadEdition(theme,signal){
 const res=await fetch(BASE+editionURL(theme),{signal});
 if(!res.ok)throw Error('Temaya özel içerik yüklenemedi.');
 const edition=await res.json();
 if(edition.version!==1||edition.grade!==theme.grade||edition.unit!==theme.unit)throw Error('Tema içeriği seçilen üniteyle eşleşmiyor.');
 return edition;
}
async function printLayout(layout){
 const blob=await layout.blob(),url=URL.createObjectURL(blob);
 const frame=document.createElement('iframe');
 frame.title='Föy yazdırma';
 frame.className='dm-theme-print-frame';
 const remove=()=>{frame.remove();URL.revokeObjectURL(url);};
 frame.onload=()=>{
  if(!frame.contentWindow){remove();return;}
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(remove,60000);
 };
 frame.src=url;document.body.append(frame);
}
function mount(rootEl,{isOwner,onBack,archive,saved,materialIdentity}){
 let disposed=false,catalog=[],grade=5,unit=4,selected=new Set(SECTIONS.map(([id])=>id).filter(id=>id!=='key')),preset=null,limit=50,questionCount=16,paper='color',loading=true,notice='',view='setup',layout=null,keyLayout=null,page=0,request=null;
 let restoredSeed=saved?.practiceSeed,lastSeed=null;
 if(saved){grade=saved.grade;unit=saved.unit;selected=new Set(saved.selected);preset=[...selected];limit=saved.limit;questionCount=saved.questionCount;paper=saved.paper;}
 const valid=()=>!disposed&&isOwner();
 const current=()=>catalog.find(t=>t.grade===grade&&t.unit===unit);
 const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;return n;};
 const button=(label,action,cls='')=>{const b=el('button',cls,label);b.type='button';b.onclick=()=>{if(valid())action();};return b;};
 function options(list,value,fn){const box=el('div','dm-ws-choices dm-theme-choices');for(const [id,title] of list){const b=button(title,()=>{fn(id);render();});b.setAttribute('aria-pressed',String(id===value));b.disabled=loading;box.append(b);}return box;}
 function choosePreset(ids){
  preset=ids;
  selected=new Set(sectionList(current()).map(([id])=>id).filter(id=>id!=='key'&&(!ids||ids.includes(id))));
 }
 function syncSelected(id,on){
  if(on)selected.add(id);else selected.delete(id);
  preset=Array.from(selected);
 }
 function setUnit(n){unit=n;notice='';choosePreset(preset);}
 function setGrade(n){grade=n;setUnit(catalog.find(t=>t.grade===n)?.unit||1);}
 async function init(){loading=true;render();try{catalog=await loadCatalog();if(!current())setGrade(catalog[0]?.grade||5);}catch(e){notice=e.message;}finally{loading=false;if(valid())render();}}
 async function generate(){
  const theme=current();if(!theme||loading||!selected.size)return;
  const chosen=new Set(selected);if(!chosen.size)return;
  keyLayout=null;
  request=new AbortController();const my=request;loading=true;notice='';render();
  try{
   const [factory,papi]=await Promise.all([root.DMTeacherWorksheetPDF.engine(),root.DMTeacherWorksheet.officialPapi(my.signal,{transparent:true})]);
   my.signal.throwIfAborted();
   if(isReference(theme)&&paper==='color'){
    layout=await referenceLayout(theme,chosen,factory,papi,materialIdentity);
    if(keyEnabled(chosen))keyLayout=refKey(chosen,factory,theme,papi,materialIdentity);
   }
   else{
    const edition=editionURL(theme)?await loadEdition(theme,my.signal):null;
    const data=selection(theme,limit,edition);
    const getWordImages=chosen.has('words')||(!edition&&['cover','grammar','practice','reading'].some(id=>chosen.has(id)));
    const [images,heroImage,readingImage]=await Promise.all([
     getWordImages?findImages((chosen.has('words')||chosen.has('practice')||personal(theme))?data.words:data.words.slice(0,6),my.signal,(n,total,found)=>{
      const s=rootEl.querySelector('[data-theme-status]');
      if(s)s.textContent='Görseller eşleştiriliyor: '+n+'/'+total+' · '+found+' eşleşme';
     },paper==='mono'):new Map(),
     edition?.cover&&chosen.has('cover')
      ?loadIllustration(edition.cover,my.signal,paper==='mono')
      :null,
     edition?.reading?.illustration&&chosen.has('reading')
      ?loadIllustration(edition.reading.illustration,my.signal,paper==='mono')
      :null
    ]);
    my.signal.throwIfAborted();
    const practiceSeed=restoredSeed??((Date.now()^Math.floor(Math.random()*0x7fffffff))>>>0);restoredSeed=null;lastSeed=practiceSeed;
    const practiceQuestions=edition?null:makePractice(theme,data,questionCount,images,practiceSeed,chosen.has('reading'));
    const config={theme,selected:chosen,data,images,paper,questionCount,edition,heroImage,readingImage,papi,practiceSeed,practiceQuestions,materialIdentity};
    layout=compose(config,factory);
    if(keyEnabled(chosen))keyLayout=compose({...config,selected:new Set([...chosen,'key']),answerOnly:true},factory);
   }
   if(!layout.pages.length)throw Error('Seçilen içerik için sayfa bulunamadı.');
   if(valid()&&!my.signal.aborted){view='preview';page=0;notice='';if(archive){try{await archive(theme.title+' · Görselli Tema Föyü',{grade,unit,selected:[...selected],limit,questionCount,paper,practiceSeed:lastSeed},true);}catch(e){notice='Arşive kaydedilemedi: '+e.message;}}}
  }catch(e){if(!my.signal.aborted)notice=e.message||'Föy hazırlanamadı.';}
  finally{if(request===my){request=null;loading=false;if(valid())render();}}
 }
 async function download(answer=false){
  const target=answer?keyLayout:layout;
  if(!target||loading)return;loading=true;notice='PDF hazırlanıyor…';render();
  try{const file=await target.blob();const filename=documentName(current()).replace(/\.pdf$/,answer?'-Cevap-Anahtari.pdf':'.pdf');if(valid())await root.DMTeacherWorksheet.exportBlob(file,filename,valid);notice='PDF hazır.';}catch(e){notice=e.message||'PDF kaydedilemedi.';}finally{loading=false;if(valid())render();}
 }
 async function print(){
  if(!layout||loading)return;
  loading=true;notice='Yazdırma hazırlanıyor…';render();
  try{await printLayout(layout);notice='';}catch(e){notice=e.message||'Yazdırma açılamadı.';}
  finally{loading=false;if(valid())render();}
 }
 function render(){
  if(!valid())return;
  const section=el('section','dm-worksheet dm-theme-pack');section.dataset.view=view;
  const head=el('header','dm-ws-head'),back=button('‹',()=>{if(loading&&view==='setup'){request?.abort();dispose();onBack();return;}if(view==='preview'){view='setup';notice='';render();}else{dispose();onBack();}},'dm-ws-back');back.setAttribute('aria-label','Geri');
  const title=el('div','dm-page-heading');title.append(el('h1','','Görselli Tema Föyü'),el('p','','DijiMedu • '+YEAR+' • 2–8. sınıf'));head.append(back,title);
  const content=el('div','dm-ws-content'),footer=el('footer','dm-ws-footer'),status=el('p','dm-ws-status',notice||(loading?'Hazırlanıyor…':''));status.dataset.themeStatus='';status.setAttribute('role','status');
  if(view==='preview'){
   const viewer=el('div','dm-ws-viewer'),viewport=el('div','dm-ws-viewport'),pager=el('div','dm-ws-pager');
   viewport.append(root.DMTeacherWorksheetPDF.pageElement(layout.pages[page],layout.title+' · '+(page+1)));
   const prev=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});prev.disabled=page===0;next.disabled=page===layout.pages.length-1;prev.setAttribute('aria-label','Önceki sayfa');next.setAttribute('aria-label','Sonraki sayfa');pager.append(prev,el('span','',(page+1)+' / '+layout.pages.length),next);viewer.append(viewport,pager);
   root.DMTeacherWorksheet.addFullScreen(pager,layout,page,k=>{page=k;render();});
   content.append(el('p','dm-theme-preview-title',layout.title+' · '+((layout.pageSections[page]?.sections||[layout.pageSections[page]?.section]).map(id=>sectionList(current()).find(([key])=>key===id)?.[1]).filter(Boolean).join(' · '))),viewer,status);
   const save=button('PDF’yi İndir',()=>void download(),'dm-ws-primary');save.disabled=loading;const printButton=button('Yazdır',()=>void print(),'dm-ws-secondary');printButton.disabled=loading;footer.append(save);if(keyLayout){const key=button('Cevap Anahtarını İndir',()=>void download(true),'dm-ws-secondary');key.disabled=loading;footer.append(key);}footer.append(printButton,button('İçeriği Düzenle',()=>{view='setup';notice='';render();},'dm-ws-secondary'));
  }else{
   const grid=el('div','dm-theme-grid'),left=el('section','dm-page-card dm-theme-card'),right=el('section','dm-page-card dm-theme-card');
   left.append(el('h2','','1. Sınıf ve tema'),options([2,3,4,5,6,7,8].map(g=>[g,g+'. sınıf']),grade,setGrade));
   const list=catalog.filter(t=>t.grade===grade),heading=el('p','dm-page-label',grade===4||grade===7||grade===8?'Ünite seç':'Tema seç');left.append(heading);
   const select=el('select','dm-theme-mobile');select.setAttribute('aria-label','Tema veya ünite');for(const t of list){const o=el('option','',t.unit+'. '+t.title);o.value=t.unit;o.selected=t.unit===unit;select.append(o);}select.disabled=loading;select.onchange=()=>{setUnit(Number(select.value));render();};left.append(select);
   const units=el('div','dm-theme-units');for(const t of list){const b=button(t.unit+'. '+t.title,()=>{setUnit(t.unit);render();});b.setAttribute('aria-pressed',String(t.unit===unit));b.disabled=loading;units.append(b);}left.append(units);
   const theme=current();if(theme){const summary=el('div','dm-theme-source');summary.append(el('strong','',isReference(theme)?'Özgün illüstrasyonlu hazır yayın':editionURL(theme)?'Editoryal föy · Classroom Rules':'Tema içerik bankası'),el('p','',theme.goal),el('small','',theme.source==='2018'?'2018 programı · '+YEAR:'Türkiye Yüzyılı Maarif Modeli · '+YEAR));left.append(summary);}
   right.append(el('h2','','2. PDF içeriğini seç'));
   const toggle=el('div','dm-theme-presets');
   for(const [label,ids] of PRESETS){
    const b=button(label,()=>{choosePreset(ids);render();});b.disabled=loading;toggle.append(b);
   }
   right.append(toggle);
   const checks=el('div','dm-theme-sections');
   for(const [id,name] of sectionList(theme)){
    if(id==='key')continue;
    const label=el('label','dm-page-choice'),input=el('input');input.type='checkbox';
    input.checked=selected.has(id);input.disabled=loading;input.id='dm-theme-'+id;
    input.onchange=()=>{syncSelected(id,input.checked);render();rootEl.querySelector('#dm-theme-'+id)?.focus({preventScroll:true});};
    label.append(input,el('span','',name));checks.append(label);
   }
   right.append(checks);
   if(theme&&isReference(theme)&&paper==='color')right.append(el('p','dm-theme-hint','Family Life yayınının illüstrasyonlu öğrenci sayfaları. Seçtiğin bölümler orijinal PDF kalitesiyle birleştirilir.'));
   else{
    right.append(el('p','dm-page-label','Görsel sözlük boyutu'),options([[25,'25 kelime'],[50,'50 kelime'],[0,'Tüm kelimeler']],limit,v=>limit=v));
    if(!editionURL(theme))right.append(el('p','dm-page-label','Pekiştirme sorusu'),options([[8,'8'],[16,'16'],[24,'24']],questionCount,v=>questionCount=v),el('p','dm-theme-hint','Temaya özel okuma, konuşma ve dil bilgisi; farklı soru biçimleri ve ayrı cevap anahtarı.'));
   }
   right.append(el('p','dm-page-label','Baskı düzeni'),options([['color','Renkli'],['mono','Az mürekkep']],paper,v=>paper=v));
   grid.append(left,right);content.append(grid,status);if(!catalog.length&&!loading)content.append(button('Kataloğu yeniden yükle',()=>void init()));
   const gen=button('Föyü Oluştur',()=>void generate(),'dm-ws-primary');gen.disabled=loading||!theme||!selected.size;footer.append(el('p','dm-page-summary',theme?theme.title+' · '+selected.size+' bölüm':'Sınıf ve tema seç'),gen);
  }
  section.append(head,content,footer);const previous=rootEl.querySelector('.dm-ws-content')?.scrollTop||0;rootEl.replaceChildren(section);if(view==='setup')content.scrollTop=previous;
 }
 function dispose(){disposed=true;request?.abort();rootEl.replaceChildren();}
 void init();return dispose;
}
// Server-side headless worker uses the same renderers and section options as the manual editor.
async function renderAutomation(snapshot,brandImage,signal,materialIdentity){
 const catalog=await loadCatalog(),theme=catalog.find(t=>t.grade===snapshot.grade&&t.unit===snapshot.unit);
 if(!theme)throw Error('Tema artık katalogda yok.');
 const chosen=new Set(snapshot.selected),paper=snapshot.paper;
 if(!chosen.size||[...chosen].some(id=>!sectionList(theme).some(([valid])=>valid===id)))throw Error('Geçersiz tema bölümleri.');
 const factory=await root.DMTeacherWorksheetPDF.engine();
 let layout,keyLayout;
 if(isReference(theme)&&paper==='color'){
  layout=await referenceLayout(theme,chosen,factory,brandImage,materialIdentity);
  if(keyEnabled(chosen))keyLayout=refKey(chosen,factory,theme,brandImage,materialIdentity);
 }else{
  const edition=editionURL(theme)?await loadEdition(theme,signal):null;
  const data=selection(theme,snapshot.limit,edition);
  const visual=chosen.has('words')||(!edition&&['cover','grammar','practice','reading'].some(id=>chosen.has(id)));
  const images=visual?await findImages(data.words,signal,null,paper==='mono'):new Map();
  const heroImage=edition?.cover&&chosen.has('cover')?await loadIllustration(edition.cover,signal,paper==='mono'):null;
  const readingImage=edition?.reading?.illustration&&chosen.has('reading')?await loadIllustration(edition.reading.illustration,signal,paper==='mono'):null;
  const practiceSeed=crypto.getRandomValues(new Uint32Array(1))[0];
  const questionCount=snapshot.questionCount;
  const config={materialIdentity,theme,selected:chosen,data,images,paper,questionCount,edition,heroImage,readingImage,papi:brandImage,practiceSeed,practiceQuestions:edition?null:makePractice(theme,data,questionCount,images,practiceSeed,chosen.has('reading'))};
  layout=compose(config,factory);
  if(keyEnabled(chosen))keyLayout=compose({...config,selected:new Set([...chosen,'key']),answerOnly:true},factory);
 }
 if(!layout.pages.length)throw Error('Tema PDF sayfası oluşturulamadı.');
 return [await layout.blob(),...(keyLayout?[await keyLayout.blob()]:[])];
}
return {renderAutomation,mount,themeCatalog,selection,compose,referencePages,keyEnabled,documentName,questions,makePractice,isReference,SECTIONS,EDITORIAL_SECTIONS,referenceLayout};
});

