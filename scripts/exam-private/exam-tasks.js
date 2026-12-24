// Scenario codes remain scoped to their worksheet, including revision units.
const themes={
'6.1':['opens the classroom','helps the teacher','school duties','monitor','teacher'],
'6.2':['reviews notes','reads a book','study habits','notebook','dictionary'],
'6.3':['wears a blue coat','helps a friend','appearance and character','kind','helpful'],
'8.1':['organises a concert','plants trees','school events','concert','festival'],
'8.2':['uses flashcards','studies with friends','learning preferences','diagram','flashcard'],
'8.3':['goes for a walk','rests after school','well-being','sleep','rest'],
'8.4':['shares chores','helps at home','family relationships','chores','support'],
'8.6':['bakes bread','grills vegetables','food culture','bake','grill'],
'8.8':['takes a flying taxi','uses a driverless bus','future transport','vehicle','driverless'],
'9.1':['visits Ankara','speaks Turkish','countries and capitals','capital','nationality'],
'9.2':['studies with a classmate','reviews vocabulary','classroom routines','partner','revision'],
'9.3':['has curly hair','listens patiently','appearance and personality','patient','curly'],
'9.4':['works at a hospital','cares for patients','jobs in the family','nurse','hospital'],
'9.5':['reads in the living room','cooks in the kitchen','life at home','kitchen','living room'],
'9.8':['designs a robot','studies space travel','future technology','robot','spacecraft'],
'10.1':['attends a sports school','joins the drama club','school and extracurricular activities','club','rehearsal'],
'10.2':['records a lesson','makes a digital mind map','learning with technology','recording','mind map'],
'10.3':['practises relaxation exercises','takes a break','well-being','stress','relaxation']
};
const specific={
'E7.1.R1':'# is taller than Sam, but Sam is more outgoing. Who is shorter? Who talks to people more easily?|Sam is shorter and more outgoing.',
'E7.1.W1':'Compare # (age 12, 150 cm) with Sam (age 13, 155 cm) in two sentences.|Sam is older than #. Sam is taller, too.',
'E7.2.R1':'# plays tennis on Mondays and Fridays. Which sport does # play and how often?|Tennis, twice a week.',
'E7.2.W1':'Write about two of your weekly activities using different frequency adverbs.|I usually swim. I sometimes run.',
'E7.3.R1':'In 2012, # moved to Izmir. In 2016, # won an award. Who won the award and when?|# won it in 2016.',
'E7.3.W1':'Write a short report about # using these notes. 2018 — finish school. 2020 — start work.|# finished school in 2018 and started work in 2020.',
'E7.4.R1':'Wolves lived here in the past. Now there are no wolves because the forest is gone. What changed and why?|The wolves left because they lost their habitat.',
'E7.4.R2':'# saw a lion near the river and an eagle in the sky. Name the two wild animals.|A lion and an eagle.',
'E7.4.W1':'Describe a wild animal. Include its habitat and food.|Lions live in grasslands. They eat meat.',
'E7.5.R1':'# watches cartoons every morning but prefers documentaries. What is the routine and what is the preference?|Morning cartoons. Documentaries are the favourite.',
'E7.5.R2':'Last night # turned off the TV because the film was boring. What happened and why?|# turned off the TV because the film was boring.',
'E8.1.R1':'# missed school. Kim brought the homework and explained it. What shows that Kim is a good friend?|Kim brought the work and helped # understand it.',
'E8.1.R2':'Dear #, please join my party on Saturday at the park. Love, Max. When and where is the party?|On Saturday at the park.',
'E8.1.W1':'Write a short note to #. Apologise for missing a birthday party and explain why.|Dear #, I am sorry I cannot come. I am visiting my grandparents. Love, Jo.',
'E8.2.R1':'# practises guitar after school and cycles on Sundays. What does # do and when?|Guitar after school and cycling on Sundays.',
'E8.2.W1':'Write a short paragraph about your weekday and weekend routines.|I study after school on weekdays. On Sundays I play basketball with my friends.',
'E8.3.R1':'Slice bread, add cheese between two slices and toast them. What are you making? What is the final step?|A cheese sandwich. Toast it.',
'E8.3.R2':'Dice the carrots by cutting them into small cubes. What does dice mean? Give the clue.|Cut into cubes. The clue is “small cubes”.',
'E8.3.W1':'Explain how to make a fruit salad in three steps. Use linking words.|First wash the fruit. Then chop it. Finally mix it.',
'E8.4.R1':'Caller — May I speak to #? Sam — Sorry, # is out. Can I take a message? Who is unavailable and what does Sam offer?|# is unavailable. Sam offers to take a message.',
'E8.4.W1':'Write a short phone conversation. Ask for # and leave a message.|A: Is # there? B: No, sorry. A: Please ask # to call me.',
'E8.5.R1':'# sets a timer and turns off notifications to spend less time online. State the main idea and give one example.|Managing screen time, for example using a timer.',
'E8.5.R2':'# uses the internet for research for 30 minutes every Tuesday. What for and for how long?|Research for 30 minutes.',
'E11.1.R1':'Job A requires coding. Job B requires spoken French. # speaks fluent French but cannot code. Recommend a job with evidence.|Job B because # speaks fluent French.',
'E11.1.R2':'In 2021 # started a repair business after noticing that students could not afford new devices. It now serves ten schools. State the main idea and one detail.|Meeting a real need led to business success. Ten schools now use the service.',
'E11.1.W1':'Write a short letter of intent for a library assistant position. Include a skill and motivation.|Dear Manager, I would like to help readers. I can organise digital catalogues. Yours sincerely, #.',
'E11.2.R1':'At six, # could skate. By ten, # was able to compete. Identify two expressions of past ability.|Could skate and was able to compete.',
'E11.2.R2':'# would rather sketch outdoors than paint indoors. Paraphrase the choice using prefer.|# prefers sketching outdoors to painting indoors.',
'E11.2.W1':'Write a paragraph about an interest, an ability and how they are connected.|I love theatre. I can imitate voices, so I often play several roles.',
'E11.3.R1':'During the drought, # used to collect water at dawn because the tap ran dry later. Describe the habit and its reason.|# collected water early because the tap ran dry later.',
'E11.3.R2':'At a snowy station # found a lost child. The train was leaving when # spotted the parents and reunited them. Summarise the problem and resolution.|A child was lost at a station. # found the parents in time.',
'E11.3.R3':'Community support matters in a crisis. Neighbours can share resources. For example, # shared a generator. Identify the thesis and example.|Community support matters in a crisis. # shared a generator.',
'E11.3.W1':'Complete the story with a turning point and an ending. The lights went out and # heard a knock.|# opened the door and found a neighbour with a lamp. They waited together until the lights came back.',
'E11.4.R1':'Marie Curie won a Nobel Prize in 1903, was born in 1867 and moved to Paris in 1891. Rewrite the events in chronological order.|Born in 1867, moved to Paris in 1891, won a Nobel Prize in 1903.',
'E11.4.W1':'Write a short essay about a figure from Turkish history. Introduce the person, explain an achievement and conclude with its significance.|Atatürk was a leader. He helped establish the Republic of Türkiye in 1923. His work shaped modern Türkiye.',
'E11.5.R1':'# says “I wish I lived closer. If I had left earlier, I would have caught the bus.” Explain the present wish and past regret.|# wants to live closer and regrets leaving late.',
'E11.5.W1':'Write a personal #Iwish post with a present wish and a past regret.|I wish I had more free time. I wish I had joined the club last year.',
'E12.1.R1':'# loves improvised solos and the sound of saxophones in jazz but dislikes repetitive beats. Infer a preference and cite evidence.|Jazz, because # enjoys improvisation.',
'E12.1.R2':'Survey of 20 students — pop 9, rock 7, jazz 4. Which genre leads and by how many votes over rock?|Pop by two votes.',
'E12.1.W1':'Report the results of a class survey. Rock 12, pop 8, classical 5. Include a comparison and a conclusion.|Of 25 students, 12 chose rock and 8 chose pop. Classical came last with 5. Rock was the most popular.',
'E12.2.R1':'# is patient. The bus is blue. # always listens carefully. Identify the irrelevant sentence and explain.|The bus is blue. It does not describe the person.',
'E12.2.R2':'Friends who listen can resolve disagreements. Therefore listening is essential to friendship. Give the conclusion and its support.|Listening is essential because it helps resolve disagreements.',
'E12.2.W1':'Write a short opinion essay about two qualities of a good friend. Justify your views.|I value honesty and patience. Honesty builds trust and patience makes difficult conversations easier. Both protect friendship.',
'E12.3.R1':'The town promotes equal access. It provides ramps and free sign language support. Identify the two supporting examples.|Ramps and sign language support.',
'E12.3.R2':'A school provides books to every child. A company offers equal pay for equal work. Give each example a suitable rights heading.|Right to education. Equal pay.',
'E12.3.W1':'Write two original slogans supporting equal access to education.|Every child deserves a classroom. Open the doors to learning.',
'E12.3.W2':'Argue for a solution to inaccessible public transport. Include evidence or an example and a conclusion.|Cities should provide low-floor buses. Steps can exclude wheelchair users. Accessible buses would make travel more equitable.',
'E12.4.R1':'A phishing email tried to trick # into revealing a password. Identify two digital security terms and explain them.|Phishing is deceptive messaging. A password is a secret used to access an account.',
'E12.4.R2':'A game says: collect your prize after solving the puzzle. First choose a character. Put the three actions in order.|Choose a character, solve the puzzle, collect the prize.',
'E12.4.W1':'Describe an imaginary future city. Explain how transport and education have changed.|Solar trains link floating islands. Students explore ancient cities in virtual classrooms.',
'E12.4.W2':'Design a short online game scenario with a goal, an obstacle and a win condition.|Find the lost map before the storm. Cross the maze and reach the lighthouse to win.',
'E12.5.R2':'Notice — The art workshop starts at 14.30 in Room 8. Registration closes at noon. Give the location and deadline.|Room 8. Noon.',
'E12.5.W1':'Describe the mood of a photograph of an empty beach at sunset in two creative lines.|The quiet shore feels peaceful. The fading light wraps the sea in a soft blanket.'
};
Object.assign(specific,{
'E7.2.R1':[specific['E7.2.R1'],'# trains in a pool every Saturday. What sport does # practise and when?|Swimming on Saturday.','The basketball game starts at four and ends at five. Which sport is it and how long does it last?|Basketball, one hour.','# needs a bike and a helmet for a race on Sunday. Name the sport and day.|Cycling on Sunday.'],
'E7.1.R1':[specific['E7.1.R1'],'Sam helps everyone. # is quieter than Sam. Who is helpful and who speaks less?|Sam is helpful. # speaks less.'],
'E7.1.W1':[specific['E7.1.W1'],'Write two comparisons. Sam runs 10 km in an hour. # runs 8 km in an hour. Use faster and slower.|Sam is faster than #. # is slower than Sam.'],
'E8.1.R1':[specific['E8.1.R1'],'# never tells secrets and always tells the truth. Describe this friend using two qualities.|Trustworthy and honest.'],
'E8.1.R2':[specific['E8.1.R2'],'Hi #! Join our picnic at noon. Please bring juice. What time is it and what should you bring?|Noon. Juice.'],
'E8.2.R1':[specific['E8.2.R1'],'After dinner # reads comics instead of watching TV. What does # read and when?|Comics after dinner.'],
'E8.3.R2':[specific['E8.3.R2'],'Simmer the soup so it cooks gently with small bubbles. Explain simmer and quote the clue.|Cook gently. The clue is “small bubbles”.'],
'E8.4.R1':[specific['E8.4.R1'],'Please hold the line. I will put you through to the manager. What must the caller do and who will answer next?|Wait. The manager.'],
'E11.1.R2':[specific['E11.1.R2'],'In 2022 # listened to customers and redesigned a shopping app. Sales doubled. Give the central idea and evidence.|Feedback improved the business. Sales doubled.'],
'E11.2.R2':[specific['E11.2.R2'],'# prefers working alone to playing team games. Restate this using would rather.|# would rather work alone than play team games.'],
'E12.1.R1':[specific['E12.1.R1'],'# enjoys folk songs that tell local stories more than electronic music. Infer a preference and give a reason.|Folk music for its local stories.'],
'E12.2.R1':[specific['E12.2.R1'],'Kim is generous. Kim shares lunch. The library opens at nine. Remove one sentence and justify your choice.|The library opens at nine. It is unrelated to generosity.'],
'E12.3.W1':[specific['E12.3.W1'],'Create two slogans for a campaign against discrimination at work.|Fair pay for all. Respect every worker.']
});
const extras={
'E7.1.R1':'My sister is shy but I love speaking in public. Which of us is more outgoing? Give a reason.|The narrator is more outgoing because they enjoy public speaking.',
'E7.1.W1':'Compare two friends in terms of personality and appearance in two sentences.|Lee is more patient than Chris. Chris is taller than Lee.',
'E8.1.R1':'My friend promised to return my book on Friday and did so. What quality does this show and why?|Reliability, because the promise was kept.',
'E8.1.R2':'Please come to the sports hall for my dance show at six. Where should the guest go and why?|To the sports hall to see the dance show.',
'E8.2.R1':'Tom takes the bus on rainy days and walks on sunny days. How does the weather change his routine?|He rides the bus in the rain and walks in sunshine.',
'E8.3.R2':'Peel the potato by removing its skin. Explain peel and give the clue.|Take off the skin. The clue is “removing its skin”.',
'E8.4.R1':'The line is busy. Please call back in ten minutes. What is the problem and what should the caller do?|Someone is using the line. Try again in ten minutes.',
'E11.1.R2':'A young founder reused old fabric to make affordable bags in 2023. Orders tripled. Give the main idea and a supporting fact.|Reusing waste created a successful product. Orders tripled.',
'E11.2.R2':'Sam likes cycling more than driving. Restate this with prefers.|Sam prefers cycling to driving.',
'E12.1.R1':'Kai turns up the volume for loud guitar solos and always buys tickets to rock concerts. Infer a preference and justify it.|Rock music, as shown by the concert tickets.',
'E12.2.R1':'The park is large. Lee waits calmly. Lee rarely gets angry. Which sentence is off topic and why?|The park is large. It says nothing about patience.',
'E12.3.W1':'Write two short slogans supporting equal access to buildings.|Build ramps, open doors. Access belongs to everyone.'
};
for(const [code,q] of Object.entries(extras))specific[code].push(q);
const secondTasks={
'E7.2.W1':'Describe a sport you do often and one you rarely do. Say how often you do each.|I usually play volleyball after school. I rarely go skiing.',
'E7.3.R1':'Nora was born in 2008. She started painting at six and opened her first exhibition in 2024. What did she do at six and when did she exhibit her work?|She started painting at six. Her first exhibition was in 2024.',
'E7.3.W1':'Write a short biography from these notes. Selin, born in Bursa in 1995, became a pilot in 2019.|Selin was born in Bursa in 1995. She became a pilot in 2019.',
'E7.4.R1':'Fewer turtles visit the beach now. Bright hotel lights confuse them at night. Describe the problem and its cause.|Fewer turtles come to the beach because hotel lights confuse them.',
'E7.4.R2':'The photographer saw a zebra beside a jeep and a giraffe behind a tree. Which two animals did she see?|She saw a zebra and a giraffe.',
'E7.4.W1':'Choose a sea animal. Write where it lives and what it eats.|A dolphin lives in the sea and eats fish.',
'E7.5.R1':'Lily watches the news with her parents every evening. She likes quiz shows best. Describe her habit and favourite programme.|She watches the news every evening but prefers quiz shows.',
'E7.5.R2':'We missed the first part of the match because dinner ended late. What did we miss and why?|We missed the start of the match because we finished dinner late.',
'E8.1.W1':'Decline a film invitation politely and suggest another day.|Thanks for asking. I cannot come today because I have practice. How about Friday?',
'E8.2.W1':'Write about what you do before and after school. Mention a favourite activity.|Before school I walk our dog. After school I draw cartoons. Drawing is my favourite activity.',
'E8.3.R1':'Put a tea bag in a cup, add hot water and wait three minutes. Remove the bag. What is the drink and what happens after waiting?|It is tea. You remove the tea bag.',
'E8.3.W1':'Give three ordered instructions for making lemonade.|First squeeze two lemons. Next stir in sugar. Finally add cold water.',
'E8.4.W1':'Write a phone exchange. Ask the caller to repeat a number and confirm it.|A: My extension is fifteen. B: Could you repeat that? A: Fifteen. B: Thank you, extension fifteen.',
'E8.5.R1':'Before posting a photo, Dan checks the privacy settings and asks his friends for permission. Give the main idea and one precaution.|He shares photos responsibly. He asks permission first.',
'E8.5.R2':'On Fridays, Kim joins an online drawing class from four to five. What does she use the internet for and for how long?|She attends a drawing class for one hour.',
'E11.1.R1':'A guide must speak Italian. An editor must have writing experience. Leyla has written for a magazine but speaks only English. Which job suits her and why?|The editing job fits because she has experience writing for a magazine.',
'E11.1.W1':'Apply for a summer position at an animal shelter. Explain your motivation and one relevant skill.|Dear Coordinator, I want to help abandoned animals find homes. I can photograph them for adoption notices. Kind regards, Alex.',
'E11.2.R1':'Before the accident I could run ten kilometres. By June I managed to walk without help. Quote two phrases showing past ability or achievement.|The phrases are “could run ten kilometres” and “managed to walk without help”.',
'E11.2.W1':'Explain how one of your abilities helps you enjoy a group activity. Give an example.|I enjoy playing basketball. I can anticipate passes, so I often help my team regain the ball.',
'E11.3.R1':'When buses stopped running, we used to cycle to school to avoid missing classes. Describe the past routine and its purpose.|They cycled to school so that they could attend classes.',
'E11.3.R2':'After a storm blocked a village road, volunteers carried medicine across a footbridge. Explain the obstacle and how the group overcame it.|The road was blocked. Volunteers crossed a footbridge to deliver medicine.',
'E11.3.R3':'Schools should prepare for emergencies. Regular practice saves time. For instance, our evacuation took half as long after two drills. Identify the claim and evidence.|Schools should prepare for emergencies. The drills halved evacuation time.',
'E11.3.W1':'Continue the story with an unexpected discovery and a resolution. We had lost our map in the forest.|We found a trail marker behind a fallen branch. We followed the arrows back to camp.',
'E11.4.R1':'In 2022 Jo published a novel. She had joined a writing group in 2016 and moved to York in 2014. Put these events in order.|She moved to York in 2014, joined a writing group in 2016 and published a novel in 2022.',
'E11.4.W1':'Describe a scientist whose work changed lives. Introduce the scientist, the contribution and its impact.|Alexander Fleming was a scientist who discovered penicillin. His discovery helped doctors treat bacterial infections and save lives.',
'E11.5.R1':'I wish I knew French. If I had studied it last year, I could have helped our visitors. Explain the present wish and the missed opportunity.|The speaker wants to know French now and regrets being unable to help the visitors.',
'E11.5.W1':'Write a short diary entry about something you wish were different today and a decision you regret.|I wish I had more time today. I wish I had started my project earlier.',
'E12.1.R2':'At a school festival, 15 students chose jazz, 11 chose rock and 8 chose pop. Which option led and by what margin over second place?|Jazz led rock by four votes.',
'E12.1.W1':'Summarise a vote on concert venues. Garden 18, theatre 12, gym 10. Compare two results and recommend a venue.|The garden received six more votes than the theatre. It was the most popular venue, so I recommend it.',
'E12.2.R2':'Reliable friends keep promises even when it is inconvenient. Therefore reliability builds trust. Identify the conclusion and reason.|Reliability builds trust because reliable friends keep promises despite difficulties.',
'E12.2.W1':'Explain why a friendship can survive disagreement. Give two reasons.|Friends can disagree and remain close. Listening reduces misunderstandings, and apologising helps repair hurt feelings.',
'E12.3.R1':'The library provides large-print books and audio guides to make its collection accessible. Identify two forms of support.|It offers large-print books and audio guides.',
'E12.3.R2':'A reporter can publish a critical article. A patient can refuse to share medical details. Identify a right in each situation.|The first shows freedom of expression. The second shows the right to privacy.',
'E12.3.W2':'Propose a way to improve access to school clubs. Give an example and explain the likely benefit.|Schools could lend equipment. For example, a free racket would allow more students to join tennis club. This would reduce financial barriers.',
'E12.4.R1':'The account uses a password and a one-time code. Identify the two terms and explain their roles.|A password is a private sign-in secret. A one-time code confirms access for one sign-in.',
'E12.4.R2':'You can board the shuttle only after collecting a pass. To collect a pass, first complete the training. List the three stages.|Complete training, collect a pass and board the shuttle.',
'E12.4.W1':'Imagine a future island. Explain how it produces food and saves water.|Floating farms grow vegetables. Smart tanks collect rainwater and release it only when the soil is dry.',
'E12.4.W2':'Outline a cooperative rescue game. State a goal, a challenge and how the team wins.|Players rescue stranded hikers before nightfall. A broken bridge blocks the path. They win by guiding everyone to shelter.',
'E12.5.R2':'The mindfulness workshop takes place in Studio B at noon. Book by Friday evening. State the venue and booking deadline.|The venue is Studio B. Booking closes on Friday evening.',
'E12.5.W1':'Write two lines conveying the mood of a crowded station on a rainy night.|Restless travellers gather under the clock. Rain taps out their impatience on the roof.'
};
for(const [code,task] of Object.entries(secondTasks))specific[code]=[specific[code],task];

const alternate={
 'E7.1.R1':'We both have brown hair. I wear glasses and Jack has freckles. Which feature do we share and how can you identify Jack?|Both have brown hair. Jack has freckles.',
 'E7.1.W1':'Compare the twins. Sue tells jokes and likes crowds. Pat listens quietly and likes to be alone.|Sue is funnier than Pat. Pat is quieter than Sue.',
 'E7.2.R1':['Our club meets on Tuesday and Thursday. We need rackets and a shuttlecock. What sport do we play and how often?|We play badminton twice a week.','The race starts at ten. Runners must arrive thirty minutes early with their numbers. When should they arrive and what should they bring?|They should arrive at nine thirty with their numbers.'],
 'E8.1.R1':'Rita cancelled her own trip to look after an injured friend. Identify a quality and explain your choice.|Rita is caring because she gave up her trip to help.',
 'E8.1.R2':'Our reunion is in the café opposite the station. Email your reply by Tuesday. Where is the event and how should you respond?|It is in the café opposite the station. I should email my reply by Tuesday.',
 'E8.2.R1':'A cycling club meets at dawn on weekdays. At weekends its members repair bikes. How do the activities differ?|They ride on weekdays and repair bikes at weekends.',
 'E8.3.R2':'Drain the pasta by pouring away the cooking water. Explain drain and copy the clue.|It means to remove liquid. The clue is “pouring away the cooking water”.',
 'E8.4.R1':'Tom: Could I speak to Jan? Assistant: She is in a meeting until three. Please ring again after that. Why is Jan unavailable and when can Tom try again?|Jan is in a meeting. Tom can call after three.',
 'E11.1.R2':'A bakery started delivering by bicycle to cut fuel costs. Its monthly transport bill fell by half. Identify the business strategy and evidence of success.|The bakery switched to cheaper transport. Its transport costs fell by fifty percent.',
 'E11.2.R2':'Given a choice between a museum visit and a guided walk, I would choose the walk. Express the same preference using rather.|I would rather take a guided walk than visit a museum.',
 'E12.1.R1':'Nora skips tracks with vocals while studying. Her playlist consists of piano pieces because lyrics break her concentration. Infer her preference and support it.|She prefers instrumental music because lyrics distract her.',
 'E12.2.R1':'Ali protects my privacy. Our town has two cinemas. He never shares my messages. Remove an irrelevant detail and explain.|The number of cinemas is unrelated to trust between friends.',
 'E12.3.W1':'Create two slogans for a campaign defending the right to clean water.|Clean water is a right. Safe water for every home.'
};
for(const [code,q] of Object.entries(alternate))specific[code].push(...[].concat(q));
const sampleVocabulary={
 '6.1':'The class monitor helps our teacher collect books.',
 '6.2':'I keep a notebook beside my dictionary.',
 '6.3':'Our new classmate is kind and helpful.',
 '8.1':'Our school festival ends with a concert.',
 '8.2':'I draw a diagram on each flashcard.',
 '8.3':'I need sleep and rest after a busy day.',
 '8.4':'We share chores to support each other.',
 '8.6':'We bake bread and grill vegetables.',
 '8.8':'Our new vehicle is a driverless bus.',
 '9.1':'Our class survey asks about nationality and the capital of each country.',
 '9.2':'My partner and I have a revision session every Thursday.',
 '9.3':'My patient friend is proud of her curly hair.',
 '9.4':'My aunt works as a nurse at a hospital.',
 '9.5':'Our kitchen is next to the living room.',
 '9.8':'An intelligent robot guides the spacecraft.',
 '10.1':'Our drama club has a rehearsal tonight.',
 '10.2':'I listen to a recording and draw a mind map.',
 '10.3':'A short relaxation exercise helps me manage stress.'
};

function candidates(g,c){
 const simple=c.slice(4),key=simple.slice(0,-3),skill=c.split('.').pop();
 const seed=g==5?examData.questions[c.slice(6)]:null;
 if(seed){
 if(c==='ENG.5.2.R2')return seed.concat([['MON | 09.00 | English\nMON | 10.00 | Art\nScan the timetable. What day is it and which class starts at ten?','Monday. Art.','Doğru gün;Doğru ders']]);
 return seed;
}
 const names=['Alex','Maya','Deniz','Robin'];
 const custom=specific[c];
 if(custom)return custom.map((s,i)=>{
 const [p,a]=s.replace(/#(?!Iwish)/g,['Alex','Maya','Deniz','Robin','Kai','Ava'][i]).split('|');
 return [p,a,skill.startsWith('W')?'İstenen içerik ve görev adımları;Bağlantılı, anlaşılır dil kullanımı':'Doğru bilgi veya çıkarım;Eksiksiz ve metne uygun açıklama'];
 });
 const [a,b,topic,x,y]=themes[key];
 return names.map((n,i)=>{
 const act=i%2?b:a,other=i%2?a:b,day=['Monday','Friday','Wednesday','Tuesday'][i];
 const source=n+' '+act+' on '+day+'. On Sunday, '+n+' '+other+'.';
 const example=sampleVocabulary[key];
 const options={
 R2:[day+' | '+n+' | '+act+'\nSunday | '+n+' | '+other+'\nScan the schedule. Who is it about? What happens on '+day+'?',n+' '+act+'.','Kişi;Doğru güne ait bilgi'],
 R3:[source+' How is Sunday different from '+day+' for '+n+'?',source,'İlk etkinlik;Günler arasındaki fark'],
 G1:['Rewrite both sentences with '+n+' as the subject. '+source.replaceAll(n,'I').replaceAll('I '+act,'I '+baseVerb(act)).replaceAll('I '+other,'I '+baseVerb(other)),source,'İlk cümlede özne ve fiil uyumu;İkinci cümlede özne ve fiil uyumu'],
 V1:[[
 'Write a short message about '+topic+'. Use “'+x+'” and “'+y+'” in context.',
 'Write a caption for a poster about '+topic+'. Include “'+x+'” and “'+y+'”.',
 'Complete this example about '+topic+' with two suitable words: '+example.replace(new RegExp(x,'i'),'___').replace(new RegExp(y,'i'),'___'),
 'A classmate wants to know about '+topic+'. Ask a question using “'+x+'” and answer it using “'+y+'”.'
 ][i],['Hi! '+example,example,example,'Can you give me an example with “'+x+'”? '+example][i],x+' uygun kullanımı;'+y+' uygun kullanımı'],
 W3:['Model: '+source+' Write a similar two-sentence entry about yourself for Thursday and Saturday.','I '+baseVerb(other)+' on Thursday. I '+baseVerb(act)+' on Saturday.','Modeli izleme;İki özgün ve anlamlı cümle'],
 W4:[['Write a diary entry about ','Send a friend two facts about ','Write a newsletter update about ','Prepare a short classroom presentation about '][i]+topic+'. Include two relevant details.',example+' '+n+' '+act+'.','Konuyla ilgili iki ayrıntı;Tutarlı ve anlaşılır anlatım']
 };
 return options[skill];
 });
}
function baseVerb(s){return s.replace(/^\w+/,v=>({has:'have',goes:'go',studies:'study',watches:'watch',teaches:'teach',flies:'fly',does:'do'}[v]||v.slice(0,-1)))}
