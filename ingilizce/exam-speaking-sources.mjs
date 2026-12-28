// MEB current curriculum URLs (checked 2026-12-27); older editions are never
// substituted for a TYMM theme. Book status distinguishes chapter from exact page.
const modernIds={
5:[716,718,724,729,736,740,747,750],
6:[752,753,757,759,762,767,775,777],
7:[717,722,730,745,749,754,761,778],
9:[533,534,535,536,537,538,539,540],
10:[541,542,543,544,545,546,547,548],
11:[549,550,551,552,553,554,555,556]
};
const sub={
5:['School rules, places, clubs and celebrations','Classroom language, objects, subjects and timetables','Appearance, clothing and routines','Family routines and hobbies','Neighbourhood attractions and housing','Food, restaurants and food events','Animals and habitats','Earth and holiday plans'],
6:['School duties, routines and national celebrations','Study routines, classroom learning and numbers','Appearance, clothing and character','Family jobs, workplaces, routines and homes','City festivals, events and transport','Countries, languages, food and cultural events','Nature activities, environmental problems and solutions','Planets and future life on Earth'],
7:['School activities, competitions and celebrations','Learning technology, classroom activities and numbers','Physical health and technology in daily life','Family interests and generational differences','Public services and different cities','Capitals, attractions and international sport','Animals, resources and conservation','Space technology and future robots'],
8:['Invitations, inquiries and reasons','Teen routines and preferences','Ingredients and processes','Phone conversations and instant decisions','Internet habits, information and offers','Adventure sports and preferences','Tourism, comparisons and experiences','Responsibilities and obligations','Scientific achievements and discussion','Earth predictions, causes and results'],
9:['Countries, capitals, exchange students and celebrations','Classmates, friendships and study routines','Appearance and character','Family jobs and work routines','Homes, furniture and domestic activities','Local and international food festivals','Endangered animals, habitats and protection','Film genres, imagined futures and technology'],
10:['School types, activities, stress and celebrations','Learning styles and technology','Physical health, well-being and fashion','Family life past and present, hobbies and homes','City attractions, services and transport','Countries, food shopping and food culture','Natural resources, problems and conservation','Planets, life beyond Earth and exploration'],
11:['Comparing schools and education systems; celebrations','Comparing traditional and modern education and learning styles','Physical, mental and emotional well-being','Family customs and shared-home problems','Cities and rural or urban social life','International arts, music and sport','Globalisation and environmental issues','Future lifestyles, technology and inventions'],
12:['Music preferences and opinions','Personal features, descriptions and charts','Human rights difficulties and suggestions','Future plans, predictions and virtual worlds','Moods, counsellor dialogue and intonation','Formal and informal requests','Past events and unusual news','Energy problems, solutions and debate','Technology, feelings and interviews','Regrets, apologies and cultural manners']
};
// Four codes per card: three prompts, then teacher follow-up. Order: U1,U2,P1,P2.
const legacy={
8:[
['SP.1 SI.1 SI.1 SI.1','SP.1 SI.1 SP.1 SI.1','SP.1 SP.1 SI.1 SI.1','SP.1 SI.1 SI.1 SI.1'],
['SI1 SP2 SP1 SI1','SP2 SI1 SP2 SP1','SP2 SP1 SP2 SP1','SP2 SP1 SP1 SI1'],
['SP.1 SP.1 SI.1 SI.1','SP.1 SP.1 SI.1 SI.1','SP.1 SP.1 SP.1 SI.1','SP.1 SP.1 SP.1 SI.1'],
['SI1 SI1 SP1 SI1','SI1 SI1 SI1 SI1','SI1 SI1 SI1 SP1','SI1 SI1 SP1 SI1'],
['S1 S2 S2 S1','S2 S2 S1 S1','S1 S1 S2 S1','S2 S1 SP1 SP1'],
['SI1 SP1 SI2 SI2','SI1 SI2 SI2 SI2','SP1 SP1 SI2 SI2','SP1 SP1 SI2 SI2'],
['SI.1 SI.1 SP.1 SP.3','SP.3 SP.3 SP.3 SP.1','SI.1 SP.2 SP.1 SP.3','SP.3 SP.3 SP.3 SI.2'],
['SI2 SI2 SI1 SP1','SI2 SP1 SI1 SI2','SI2 SP1 SP1 SI2','SI2 SP1 SP1 SI1'],
['SP2 SI1 SP2 SI2','SI1 SI1 SI1 SI2','SP2 SP2 SP2 SI1','SI1 SI1 SP2 SI2'],
['SI1 SP1 SP2 SI2','SI2 SP1 SP2 SI2','SP1 SP2 SP2 SI2','SI2 SP2 SP2 SI2']
],
12:[
['S1 S1 S2 S1','S1 S1 S2 S1','S1 S1 S2 S2','S1 S1 S2 S2'],
['S2 S2 S1 S1','S2 S1 S1 S1','S2 S2 S1 S1','S3 S3 S1 S1'],
['S2 S1 S1 S1','S2 S1 S1 S1','S2 S2 S1 S1','S2 S2 S1 S1'],
['S1 S1 S1 S1','S1 S1 S2 S2','S1 S1 S1 S2','S2 S2 S2 S2'],
['S2 S1 S1 S1','S2 S3 S3 S2','S2 S1 S1 S1','S2 S2 S3 S3'],
['S1 S1 S1 S1','S1 S1 S1 S1','S1 S2 S1 S2','S1 S2 S1 S2'],
['S1 S1 S1 S1','S1 S1 S1 S1','S2 S1 S2 S1','S2 S1 S2 S1'],
['S1 S2 S2 S2','S1 S2 S2 S1','S1 S2 S2 S2','S1 S2 S2 S2'],
['S1 S2 S2 S1','S1 S2 S2 S1','S2 S2 S1 S1','S1 S2 S1 S1'],
['S1 S1 S2 S1','S2 S2 S1 S2','S2 S2 S1 S2','S1 S1 S2 S1']
]};
const ranges8=[[9,22],[23,38],[39,56],[57,70],[71,84],[85,104],[105,120],[121,134],[135,150],[151,162]];
const ranges8bk=[[9,24],[25,40],[41,56],[57,72],[73,88],[89,104],[105,120],[121,136],[137,152],[153,168]];
const ranges12=[[11,20],[21,32],[33,44],[45,56],[57,66],[67,76],[77,88],[89,98],[99,110],[111,120]];
const board='https://github.com/newteacherboy/english-tracker/blob/main/ingilizce/teacher-board/';
const oldProgramme={
8:'https://mufredat.meb.gov.tr/Dosyalar/201812411191321-İNGİLİZCE%20ÖĞRETİM%20PROGRAMI%20Klasörü.pdf',
12:'https://mufredat.meb.gov.tr/Dosyalar/201812020472656-OGM%20INGILIZCE%20PRG%2020.012018.pdf'
};
const books={
5:['MEB English 5',27,'https://tymm.meb.gov.tr/kitap/139/ingilizce-dersi-5sinif-ders-kitabi'],
6:['MEB English 6',27,'https://tymm.meb.gov.tr/kitap/298/ingilizce-dersi-6sinif-ders-kitabi'],
9:['MEB Waymark 9 (B1.1)',23,'https://tymm.meb.gov.tr/kitap/68/upper-secondary-education-waymark-year-9b1.1-ders-kitabi'],
10:['MEB Stepwise 10 (B1.2)',25,'https://tymm.meb.gov.tr/kitap/412/ingilizce-dersi-10sinif-ders-kitabi']
};
export function themeSources(grade,theme,title){
 const i=theme-1;let book;
 if(books[grade]){
  const [name,start,url]=books[grade],a=start+14*i;
  book={status:'chapter-index',title:name,chapter:title,range:a+'–'+(a+13),source:url,index:board+'book-media-index.json'};
 }else if(grade===8||grade===12){
  book={status:'chapter-index',title:grade===8?'MEB English 8':'Notifier 12',chapter:title,range:(grade===8?ranges8:ranges12)[i].join('–'),source:board+(grade===8?'edition-8m.json':'edition-12.json')};
  if(grade===8)book.alternative={title:'Bilim ve Kültür',range:ranges8bk[i].join('–'),source:board+'edition-8bk.json'};
 }else book={status:'edition-pending',title:'2026–27 English '+grade,chapter:title,range:null,source:null};
 const prefix=grade===5&&theme===7?'ENG5.7.S':'ENG.'+grade+'.'+theme+'.S';
 const source=modernIds[grade]?'https://tymm.meb.gov.tr/'+(grade<9?'ingilizce-dersi-temel-egitim':'ingilizce-dersi-9-12')+'/unite/'+modernIds[grade][i]:oldProgramme[grade]+'#page='+((grade===8?85:56)+i);
 return {book,source,subtheme:sub[grade][i],codes:modernIds[grade]?[3,4,5].map(n=>prefix+n):null};
}
export function taskSources(grade,theme,mode,index,source){
 if(source.codes){const [planning,speaking,interaction]=source.codes;return {...source,planningCode:planning,promptCodes:[speaking,speaking,speaking],followCode:interaction};}
 const row=legacy[grade][theme-1][(mode==='prepared'?2:0)+index].split(' ').map(s=>'E'+grade+'.'+theme+'.'+s);
 return {...source,planningCode:null,promptCodes:row.slice(0,3),followCode:row[3]};
}
