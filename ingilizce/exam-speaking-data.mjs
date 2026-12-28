import {preparedRaw} from './exam-speaking-prepared.mjs';
import {themeSources,taskSources} from './exam-speaking-sources.mjs';
// Original DijiMedu speaking-task templates, not copies of MEB questions.
// Each theme has two parallel contexts. These are public generation templates, no private question bank.
const raw = {
5: `
School Life
Club day|Look at the cards and talk about them.|Art club: Tuesday / art room;Chess club: Thursday / library|Which clubs can you see?;When do they meet?;Which club do you like? Why?|What do you do at school?
School tour|Look at the cards and talk about them.|Library: read quietly;Sports hall: play games|Where are the children?;What can you do at these places?;Which place do you like best?|What is your favourite place at school?
Classroom Life
A busy Monday|Look at the cards and talk about them.|09:00 English;10:00 Maths;11:00 Art|What lesson is at nine?;What time is Art?;What is your favourite lesson?|Why do you like it?
Classroom helper|Look at the cards and talk about them.|Desk: books and pencils;Board: date and homework;Shelf: notebooks|What can you see on the desk?;What is on the board?;Can you ask for a pencil?|What is in your school bag?
Personal Life
Two friends|Look at the cards and talk about them.|Mina: curly hair / jeans / reading;Leo: short hair / T-shirt / cycling|What does Mina look like?;What does Leo like doing?;What do you like doing?|What are you wearing today?
Saturday morning|Look at the cards and talk about them.|Usually: breakfast at 8 / football;Today: rain / reading at home|What do you do on Saturdays?;What is the student doing today?;What do you like doing at home?|What time do you get up?
Family Life
Weekend at home|Look at the cards and talk about them.|Dad: cooks / reading;Sister: plays chess / drawing;Mum: walks / gardening|Who are the people?;What do they like doing?;What do you do with your family?|Who likes reading?
Family picnic|Look at the pictures and describe family activities.|Ada: makes sandwiches;Emir: plays a game;Grandpa: reads a book|What is Ada doing?;What are Emir and Grandpa doing?;What do you like doing with your family?|What activity can they do together?
Life in the Neighbourhood & City
My neighbourhood|Look at the cards and talk about them.|Park: next to school;Bakery: opposite the park;Library: near bakery|Where is the park?;Where is the bakery?;Which place do you like going to?|Is there a library near your home?
Two streets|Look at the cards and talk about them.|Oak Street: small houses / quiet;River Street: tall buildings / busy|What can you see on each street?;Which street is quieter?;Where would you like to live?|What is near your home?
Life in the World
At the café|Look at the cards and talk about them.|Soup: 40 TL;Sandwich: 60 TL;Juice: 25 TL|What food can you see?;What would you like to eat?;How much is your drink?|Would you like anything else?
Picnic basket|Look at the cards and talk about them.|Basket A: apples / bread / water;Basket B: cheese / tomatoes / juice|What is in basket A?;What food do you like?;What would you put in your picnic basket?|What would you like to drink?
Life in Nature
Animal information|Look at the cards and talk about them.|Elephant: grass / big / land;Dolphin: fish / fast / sea|What animals can you see?;Where do they live?;Which animal do you like? Why?|Which animal can swim?
Nature trip|Look at the cards and talk about them.|Forest: trees / birds;Lake: ducks / fish|What animals can you see?;Where do the birds and fish live?;Which animal would you like to see?|What does a duck do at the lake?
Life in the Universe & Future
Holiday plans|Look at the cards and talk about them.|Saturday: museum / 10:00;Sunday: park / picnic|What is the Saturday plan?;What are you going to do on Sunday?;What are your weekend plans?|Who will you go with?
A weekend away|Look at the cards and talk about them.|Beach: swimming / sunny;Village: walking / cool|What can you do at the beach?;Where are you going to go?;Can you invite a friend to join you?|What will you take with you?
`,
6: `
School Life
School team|Look at the cards and talk about them.|Library helper: returns books;Class captain: collects homework;Eco team: checks bins|What does a library helper do?;Which school job do you like?;How do you help your class?|Can you give a classroom instruction?
Celebration plan|Look at the cards and talk about them.|Morning: rehearsal;Noon: exhibition;Afternoon: music show|What happens in the morning?;Which activity would you join?;What do you do on national days?|Who would you invite?
Classroom Life
A learning day|Look at the cards and talk about them.|Usually: read / take notes;Today: group project / poster|What do students usually do?;What are they doing today?;Do you like working in groups? Why?|What helps you learn?
Working together|Look at the cards and talk about them.|Ece: looks for information;Ali: draws pictures;You: practise speaking|What is Ali doing?;What is Ece doing?;What can you do in a group?|Which task do you like?
Personal Life
Two character cards|Look at the cards and talk about them.|Arda: tall / helpful / warm coat;Lina: short / patient / blue bag|What does Arda look like?;How is Lina different from Arda?;Whose bag is blue?|What makes a good friend?
Lost property|Look at the cards and talk about them.|Mert: small black bag;Seda: large red bag;Desk: red bag / blue scarf|What colour are the bags?;Which bag is bigger?;Whose bag is on the desk?|Can you describe your bag?
Family Life
Family occupations|Look at the cards and talk about them.|Aunt: nurse / hospital;Uncle: mechanic / garage;Sunday: family visit|What does the aunt do?;Where does the uncle work?;What job would you like to do?|What will the family do on Sunday?
Moving day|Look at the cards and talk about them.|Mum: teacher;Grandpa: gardener;Saturday: move / Sunday: unpack|What are their jobs?;What are they doing on Saturday?;How can you help at home?|What are they doing on Sunday?
Life in the Neighbourhood & City
City transport|Look at the cards and talk about them.|Bus: 20 min / cheap;Bike: 30 min / fresh air;Yesterday: museum|Which is faster, the bus or the bike?;How did you travel yesterday?;How do you like travelling?|Why do you like it?
A city day out|Look at the cards and talk about them.|09:00: tram to museum;12:00: lunch;15:00: walk in park|Where did you go at nine?;What did you do after lunch?;What was your favourite part?|Where did you have lunch?
Life in the World & Culture
Culture fair|Look at the cards and talk about them.|Japan: Japanese / sushi;Italy: Italian / pasta|What language do people speak in Japan?;What food can you see?;Which food would you like to try?|What food is popular in Türkiye?
International visitors|Look at the cards and talk about them.|Ana: Spain / Spanish;Deniz: Türkiye / Turkish|Where are the guests from?;What languages do they speak?;What food would you show a visitor?|What country would you like to visit?
Life in Nature & Global Problems
Clean park|Look at the cards and talk about them.|Yesterday: bottles and cans;Today: recycling bins;Tomorrow: clean-up|What did you see in the park yesterday?;Where should we put rubbish?;What can you do to help?|What must visitors not do?
Protect the river|Look at the cards and talk about them.|Problem: plastic by river;Action: collect litter safely;Action: use less plastic|What is the problem in the picture?;What should people do?;How can you use less plastic?|Why is clean water important?
Life in the Universe & Future
School in 2050|Look at the cards and talk about them.|Smart board: virtual trips;Robot: carries books;Solar roof: electricity|What can you see in this future school?;What will the robot do?;What would you like in your classroom?|What will schools be like in the future?
Planet cards|Look at the planet information and talk about it.|Earth: water / life;Mars: red / rocky;Saturn: rings / gas|What can you tell me about Earth?;How are Mars and Saturn different?;What will life on Earth be like in the future?|Which planet would you like to learn about?
`,
7: `
School Life & Education
School competitions|Look at the cards and talk about them.|Quiz: Monday / teams of 3;Music show: Friday / school hall|What events can you see?;When is the music show?;Which event would you join? Why?|What school event do you enjoy?
Celebration committee|Look at the cards and talk about them.|Exhibition: student projects;Sports contest: team games;Concert: school orchestra|What can you do at the celebration?;Which activity sounds fun?;Can you invite a friend to the event?|What could you do at the event?
Classroom Life & Learning
Learning tools|Look at the cards and talk about them.|Tablet: videos / notes;Smart board: team tasks;Computer: research / slides|Which devices can you see?;Which device do you use most?;How does it help you learn?|What is your favourite learning app?
Learn English online|Look at the cards and talk about them.|E-book: read a story;Quiz app: practise;Dictionary: find a word|What can you do with these tools?;Which tool do you prefer?;How do you practise English online?|What do you like learning about?
Personal Life & Well-Being
Balanced day|Look at the cards and talk about them.|School: 08:30-15:00;Screen time: homework / games;Evening: walk / rest|What does this student do after school?;What do you do to relax?;What is one healthy habit?|Do you prefer walking or playing sports?
Health conversation|Look at the cards and talk about them.|Late screen use;Long school day;Weekend: outdoor activity|Why might the student feel tired?;What can the student do to relax?;What do you like doing at weekends?|How do you feel after outdoor activities?
Family Life & Home
Family hobbies|Look at the cards and talk about them.|Teen: films / basketball;Parent: books / cooking;Grandparent: music / walks|What hobbies can you see?;Which hobby do you share with your family?;What could the family do together?|What do you enjoy doing with friends?
A family decision|Look at the cards and talk about them.|Selin: online film;Grandpa: board game;Both: free at 7|What does Selin want to watch?;What does Grandpa want to play?;What could they both enjoy?|What do you like doing in the evening?
Life in the Neighbourhood & City and Social Life
Public services|Look at the cards and talk about them.|Library: study / books;Community centre: courses;Post office: letters|Where can you borrow a book?;Where can you send a letter?;Which place do you visit most often?|Can you ask the way to the library?
Life in two cities|Look at the cards and talk about them.|Lake Town: quiet / green spaces;Metro City: transport / many museums|What can you see in each city?;Which city looks quieter?;Where would you like to live? Why?|What do you like about your city?
Life in the World & Culture
Sports trip|Look at the cards and talk about them.|London: museums / football;Paris: landmarks / cycling event|What can you do in London?;What can you do in Paris?;Which city would you visit? Why?|What sport do you like watching?
Culture day|Look at the cards and talk about them.|Ankara: museum / national celebrations;Tokyo: towers / sports events|What places can you see?;Which event would you like to visit?;What would you tell a visitor about Türkiye?|Which city would you like to visit?
Life in Nature
Nature reserve|Look at the cards and talk about them.|Forest: deer / trees;Wetland: birds / water;Visitors: marked paths|What animals can you see?;Where do they live?;How can we protect them?|Which animal do you like?
Protect our resources|Look at the cards and talk about them.|Water: river / wildlife;Forest: shade / animals;Waste: reusable bottles|What can you see in nature?;What can people reuse?;What do you do to protect nature?|How can your class help?
Life in the Universe & Future
Robot design|Look at the cards and talk about them.|Robot A: cleans rooms;Robot B: helps with learning;Robot C: explores space|What can each robot do?;Which robot would you choose?;What would your own robot do?|Where would you use it?
Space technology|Look at the cards and talk about them.|Rover: collects information;Camera: takes images;Robot: carries tools|What tools can you see?;Which tool takes pictures?;What would you like to discover in space?|Would you like to visit the Moon?
`,
8: `
Friendship
Weekend invitations|Imagine you are talking to a friend.|Saturday: cinema at 15:00;Sunday: study at 11:00|What would you like to do on Saturday?;Invite me to the cinema.;How would you politely refuse an invitation?|Would you like to meet on Friday?
A good friend|Imagine you are talking to a friend.|A: bike ride / sunny day;B: party / family visit conflict|Which activity do you prefer?;Invite a friend to the party.;How would you explain why you cannot attend the party?|Can you suggest another day?
Teen Life
Free time survey|Look at the cards and talk about them.|Music: 4;Sport: 3;Reading: 3|Which activity is the most popular?;What do you do in your free time?;What music or sport do you prefer? Why?|How often do you do it?
Teen routines|Look at the cards and talk about them.|Deniz: reads daily / plays basketball;Alex: listens to rock / rarely exercises|What does Deniz do?;What does Alex like?;What do you usually do after school?|What activity do you dislike?
In the Kitchen
Sandwich steps|Look at the cards and talk about them.|Bread + cheese;Tomato + cucumber;Plate + serve|What ingredients can you see?;How do you make a sandwich?;What would you put in your sandwich?|What do you do first?
Fruit salad|Look at the cards and talk about them.|2 apples;1 banana;Some yoghurt|What fruit can you see?;How do you make fruit salad?;Which fruit would you add?|How much yoghurt do you need?
On the Phone
Leave a message|Imagine you are talking to a friend.|Caller: Ece;Message: club moved to 4 pm;Call back: this evening|Hello! Who would you like to speak to?;What message would you leave?;Your friend cannot meet at 4. What will you do now?|Could you repeat the new time?
Change of plan|Imagine you are talking to a friend.|Old plan: library at 2;New plan: café at 3;Reason: library closed|Why are you calling?;Where and when would you like to meet?;How would you end the call politely?|Shall I call you again later?
The Internet
Online choices|Look at the cards and talk about them.|Chat: unknown sender;Website: homework search;Password: private|What do you use the internet for?;What do these online activities have in common?;Ask me a question about my internet habits.|How often do you use the internet for homework?
Online time|Look at the cards and talk about them.|Eda: research / messaging;Can: games / videos|What does Eda do online?;What does Can like doing?;Compare your internet habits with theirs.|How often do you go online?
Adventures
Adventure camp|Look at the cards and talk about them.|Rafting: water / group;Hiking: forest / walking;Climbing: wall / instructor|What activities can you see?;Which is more exciting?;Which would you rather try? Why?|Do you prefer water or land sports?
Outdoor weekend|Look at the cards and talk about them.|Bike trail: easy / long route;Canoe: lake / guided group|What can you do in each place?;Which activity would you choose?;Why do you like it?|Would you rather go cycling or canoeing?
Tourism
A city break|Look at the cards and talk about them.|İstanbul: historic buildings / museums;Antalya: coast / ancient sites|What can you visit in İstanbul?;What can you do in Antalya?;Which city would you visit? Why?|Have you ever visited a museum?
Travel postcard|Look at the cards and talk about them.|Place: Cappadocia;Activities: valley walk / museum;Food: local meal|Where did you go on your trip?;What did you do there?;What did you like most?|Where would you like to travel next?
Chores
Household schedule|Look at the cards and talk about them.|Ece: dishes / Monday;Mert: rubbish / Tuesday;Dad: shopping / Friday|What does Ece have to do?;What chores do you do at home?;Can you politely ask someone for help?|Which chore do you like?
School clean-up|Look at the cards and talk about them.|Team A: clean desks;Team B: organise books;You: water plants|What does each team have to do?;Which task would you choose?;Can you ask a friend to help you?|What do you do to keep your classroom clean?
Science
Invention exhibition|Look at the cards and talk about them.|Idea: water-saving tap;Test: 3 weeks;Result: less water used|What is the invention?;What did the students test?;How does it help people?|What would you invent?
Discovery report|Look at the cards and talk about them.|Monday: planted seeds;Friday: measured growth;Next week: compare results|What did they do on Monday?;What happened on Friday?;What are the students doing now?|What scientific achievement interests you?
Natural Forces
Prepared community|Look at the cards and talk about them.|Heavy rain;Local warnings;Emergency contacts|What natural force is shown here?;What may happen if the rain continues?;Why might the town need to prepare?|What effects could heavy rain have?
Protect the environment|Look at the cards and talk about them.|Dry summer;Low river water;Water-saving campaign|What caused the low river level?;What do you predict will happen if the weather stays dry?;Explain a reason and a possible result.|How might saving water change the future?
`,
9: `
School Life
International school visit|Look at the cards and talk about them.|Ankara: capital / museums;İstanbul: Bosphorus / historic sites;Türkiye: Turkish|What can visitors do in Ankara?;What can they see in İstanbul?;Which place would you recommend? Why?|What place do you like in Türkiye?
Culture exchange|Look at the cards and talk about them.|Maya: Canada / Ottawa / English;Luca: Italy / Rome / Italian|Where are Maya and Luca from?;What languages do they speak?;What would you show an exchange student?|What country would you like to visit?
Classroom Life
Study partners|Look at the cards and talk about them.|Zeynep: notes / morning;James: discussion / evening|How does Zeynep study?;How does James study?;Which method works better for you? Why?|What do you do before an exam?
A new classmate|Look at the cards and talk about them.|Morning: timetable;Break: meet friends;After school: study group|What would you show a new classmate?;How can you make them feel welcome?;What do you like doing with classmates?|What makes a good classmate?
Personal Life: Physical Appearance & Personality
Team project|Look at the cards and talk about them.|Mina: wavy hair / creative / patient;Leo: short hair / organised / friendly|What do Mina and Leo look like?;What are they like?;Who would you choose for a project? Why?|What is your best personal quality?
Character interview|Look at the cards and talk about them.|A: tall / calm / helpful;B: glasses / energetic / curious|How are the characters different?;What is character A like?;Which character would you like to meet?|What trait matters to you?
Family Life
Work routines|Look at the cards and talk about them.|Aunt: designer / studio / meetings;Uncle: engineer / workshop / tests|What does each person do?;Where do they work?;Which job would you like to try? Why?|What is your dream job?
Career day|Look at the cards and talk about them.|Parent A: baker / early mornings;Parent B: librarian / helps readers|What does each person do at work?;Who starts work early?;What career interests you? Why?|What question would you ask a baker?
Life in the House & Neighbourhood
House choice|Look at the cards and talk about them.|Flat: 2 rooms / balcony;House: 3 rooms / garden|What can you see in the two homes?;Which home has more rooms?;Which home would you prefer? Why?|What is your favourite room?
Room redesign|Look at the cards and talk about them.|Room A: desk by window / books;Room B: big table / chairs|What furniture can you see?;Where would you put a desk?;How would you decorate your own room?|What is your favourite item in your room?
Life in the City & Country
Food festival|Look at the cards and talk about them.|Türkiye: gözleme;Italy: pasta;Japan: rice dishes|What foods can you see?;Which dish would you like to try?;What food would you serve at a festival?|What local dish do you enjoy?
Local food market|Look at the cards and talk about them.|Local stalls: seasonal food;International stalls: new flavours;Demo stage: cooking|What can you buy in this market?;Which stall would you visit first?;What would you buy for a friend?|What local food would you introduce?
Life in the World & Nature
Wildlife campaign|Look at the cards and talk about them.|Sea turtles: beach / nesting;Forest animals: trees / shelter;Threat: habitat loss|What animals can you see?;Where do they live?;What can we do to protect them?|What animal would you like to learn about?
Habitat project|Look at the cards and talk about them.|Wetland: birds / water;Forest: mammals / trees|What can you see in these habitats?;How are the two places different?;How can people protect one of these places?|Which environment do you prefer visiting?
Life in the Universe & Future
Future film pitch|Look at the cards and talk about them.|City: smart transport;Character: student inventor;Problem: unexpected robot error|What is happening in the future city?;What is the inventor's problem?;How would your film end?|What future invention would you like?
Film club|Look at the cards and talk about them.|Orbit: space drama / future technology;Tomorrow Town: comedy / robots|What are these films about?;Which film would you watch? Why?;What technology would you like to see in a film?|What is your favourite film genre?
`,
10: `
School Life & Education
Two schools|Look at the cards and talk about them.|School A: science labs / sports clubs;School B: arts rooms / music clubs|What activities does each school offer?;Which school would you choose? Why?;What would you add to your own school?|What helps you enjoy school?
Student event|Look at the cards and talk about them.|Morning: academic workshop;Afternoon: sport;Evening: arts showcase|What events are planned for the day?;Which event would you join?;How could you make the day fun for everyone?|What event would you organise?
Classroom Life & Learning
Study methods|Look at the cards and talk about them.|Method A: group discussion;Method B: digital flashcards;Method C: mind maps|What study methods can you see?;Which helps you remember things?;How would you help a friend study?|What is your favourite learning method?
Learning technology|Look at the cards and talk about them.|Tablets: individual practice;Interactive board: whole-class tasks|What can students do with each tool?;Which would you use in English class?;What is one good thing about learning with technology?|What is hard about learning online?
Personal Life & Well-Being
Future well-being|Look at the cards and talk about them.|Rest area: quiet breaks;Activity club: walks;Digital tool: reminders|What activities are available?;Which would help you relax?;What else would make school a nice place to learn?|What do you do to relax?
Fashion choices|Look at the cards and talk about them.|Event A: outdoor school trip;Event B: formal school presentation|What clothes suit each event?;Which outfit would you choose?;How does clothing show your personality?|What clothes do you feel comfortable in?
Family Life & Home
Then and now|Look at the cards and talk about them.|1995: evening radio / letters;Today: video calls / films|How did people spend evenings in the past?;What do families do today?;Which change do you like best? Why?|What tradition would you keep?
Homes around the world|Look at the cards and talk about them.|City flat: compact / shared areas;Rural house: garden / larger rooms|What can you see in the homes?;What activities can people do there?;Which home would you choose? Why?|Describe your ideal home.
Life in the Neighbourhood, City & Social Life
City transport plan|Look at the cards and talk about them.|Bus: 30 min / low cost;Metro: 15 min / crowded;Bike: 25 min / outdoors|Which transport is fastest?;How would you travel around the city?;What is one good and bad thing about your choice?|How could transport improve?
A day in town|Look at the cards and talk about them.|Cinema: evening film;Sports centre: morning class;Pharmacy: near station|What places can you visit?;Plan a morning and evening activity.;How would you travel between them?|What would you do on a rainy day?
Life in the World & Culture
Food culture market|Look at the cards and talk about them.|Mediterranean stall: vegetables / olive oil;Asian stall: noodles / spices|What food can you see?;Which stall would you choose?;What would you ask the shopkeeper?|What food tells visitors about your culture?
Market challenge|Look at the cards and talk about them.|Local stall: seasonal fruit;International stall: rice / spices;Budget: 300 TL|What can you buy at the market?;What would you buy for a shared meal?;Why would your friends enjoy it?|What would you ask a seller?
Life in Nature & Global Problems
Resource solutions|Look at the cards and talk about them.|Water: low supply;Energy: high use;Green areas: limited|What problems can you see?;Which one could your school help with?;What simple change would you make? Why?|How can your school save energy?
Water project|Look at the cards and talk about them.|Option A: rainwater collection for garden;Option B: water-saving awareness campaign|How can each project save water?;Which project would you choose?;How could students take part?|How would you know your project worked?
Life in the Universe & the Future
Space mission|Look at the cards and talk about them.|Mars rover: samples;Orbiter: photos;Station: experiments|What can each space tool do?;Which tool would you use on Mars?;What would you like to discover in space?|Why is space research interesting?
Planetary research|Look at the cards and talk about them.|Mars: surface exploration;Saturn: rings;Moon: nearby research|What planets or objects can you see?;Where would you like to explore?;What would you look for there? Why?|What do you know about the Moon?
`,
11: `
School Life & Education
Education comparison|Look at the cards and talk about them.|Model A: academic subjects / projects;Model B: vocational subjects / internships|What is different about these schools?;Which school would suit you best? Why?;What would you change in your own school?|How can schools help students prepare for work?
Global school partnership|Look at the cards and talk about them.|School A: arts / community events;School B: science / project labs|What activities does each school have?;What could students do together?;Why would a joint event be fun or useful?|What event would you organise?
Classroom Life & Learning
Traditional or digital|Look at the cards and talk about them.|Traditional: books / discussion;Digital: simulations / online feedback|How do students learn in each picture?;Which way do you prefer? Why?;How can a teacher use both methods?|What helps you remember new information?
Learning design|Look at the cards and talk about them.|Student A: prefers visual examples;Student B: prefers discussion;Class: mixed needs|What helps each student learn?;What activity could they do together?;How would you check if they learned something?|What helps you learn difficult topics?
Personal Life & Well-Being
School support|Look at the cards and talk about them.|Peer group: social connection;Movement club: activity;Quiet space: rest|What activities can students choose?;Which would help you feel better?;What other activity would you add?|How can friends support each other?
A demanding week|Look at the cards and talk about them.|Project deadlines;Sports rehearsal;Free evening: rest or hobbies|What is making the student busy?;What could they do first?;How could a friend help them?|What helps you manage a busy week?
Family Life & Home
Sharing a home|Look at the cards and talk about them.|Teen: study at night;Sibling: early bedtime;Parent: shared chores|What do the family members need?;Why might they disagree?;What could they agree on together?|What house rule would you suggest?
Family traditions|Look at the cards and talk about them.|Grandparent: traditional music;Parent: family meal;Teen: films / sports|What traditions can you see?;Which would you enjoy most?;How could the whole family join in?|What tradition is important to you?
Life in the Neighbourhood, City & Social Life
Sustainable city|Look at the cards and talk about them.|Centre: buses / cycle lanes;Outskirts: green spaces / fewer services|What services can you see?;Which area would you prefer to live in? Why?;What would you add to improve the area?|What makes a city a nice place to live?
Slow city project|Look at the cards and talk about them.|Local market;Pedestrian streets;Community events|What can people do in the town?;Which idea would you choose first?;How could it help the people who live there?|What do you like about your own town?
Life in the World & Culture
Arts and sport festival|Look at the cards and talk about them.|Music performances;Art workshops;Mixed-team sports|What events can you see?;Which would you enjoy most? Why?;How could students from other countries join in?|What activity would you add?
International competition|Look at the cards and talk about them.|Host city: local art festival;Teams: many countries;Audience: students / families|What could visitors do in the host city?;How could teams get to know one another?;What event would you suggest after the match?|What makes a sports event memorable?
Life in Nature & Global Problems
Global problem, local action|Look at the cards and talk about them.|Shops: packaging;School: paper waste;Homes: food waste|What types of waste can you see?;Which problem could your class help with?;What would you do to reduce waste?|How can families help?
Environmental debate|Look at the cards and talk about them.|Option A: repair and reuse centre;Option B: public transport campaign|How could each project help nature?;Which one would you choose for your town?;What might be difficult about it?|How could people support your idea?
Life in the Universe & Future
New invention|Look at the cards and talk about them.|Problem: long commutes;Idea: shared smart transport;Concern: access / privacy|What is the transport problem?;How would your new idea help?;What is one thing you would improve about it?|What would you invent?
Future lifestyles|Look at the cards and talk about them.|A: remote work / digital services;B: local workplaces / shared spaces|What is different about the two communities?;Which lifestyle suits you better? Why?;What would you combine from both communities?|What will daily life be like in the future?
`,
12: `
Music
Music survey|Look at the cards and talk about them.|Pop: 8;Rock: 5;Folk: 4;Jazz: 3|What music do you enjoy and why?;Which genre from the survey would you choose for a school party?;I prefer the least popular genre. Do you agree? Why?|What would you suggest for people with different tastes?
Festival programme|Look at the cards and talk about them.|Acoustic band: afternoon;Orchestra: evening;Folk group: closing|Which music event would you attend and why?;What would you add to the programme?;I prefer a different programme. How would you respond?|What music makes you feel happy?
Friendship
Friendship profiles|Look at the two fictional people and talk about them.|Ece: tall / wavy hair / reliable;Mert: short / glasses / patient|Describe Ece and Mert in detail.;What similarities and differences do you notice?;What would you ask a new friend about their personal features?|What is your own most important quality?
Friendship interview|Look at the cards and talk about them.|A: short / curly hair / supportive;B: tall / glasses / honest|Describe the two friends and their physical features.;Which qualities matter most to you and why?;Ask me two questions about a friend’s personal features.|How are you and your best friend similar?
Human Rights
Accessible school|Look at the cards and talk about them.|Entrance: stairs only;Information: small print;Activity: crowded room|What might be difficult for a visitor?;What would you change at the entrance?;How can everyone enjoy the school event?|How could students help?
Student rights forum|Look at the cards and talk about them.|Different languages;Different mobility needs;Different schedules|What might stop someone joining the forum?;How could organisers help them?;What would make the event welcoming?|How would you ask students for ideas?
Coming Soon
Future city|Look at the cards and talk about them.|Public transport: smart buses;Homes: energy saving;Communication: immersive calls|What can you see in the future city?;Which feature would you like to use?;How might it improve daily life?|What concern could people have?
Cyber future|Look at the cards and talk about them.|Virtual classroom;Personal learning assistant;Secure user account|What tools might students use in the future?;Which would help you learn, and why?;I think virtual classrooms will replace all lessons. Do you agree?|What would you do if technology stopped working?
Psychology
Managing a challenge|Look at the cards and talk about them.|Before: nervous;During: peer support;After: reflection|How does the student feel before speaking?;Imagine I am a school counsellor. Tell me how the student feels.;Role-play the conversation and ask for a suggestion.|How would you respond to encouragement?
Different perspectives|Look at the cards and talk about them.|A: disappointed;B: motivated;Teacher: offers examples|How do the students feel after feedback?;How could the teacher give the same instruction in two different moods?;Show how tone changes the message.|How would you encourage a disappointed friend?
Favors
Help at school|Imagine this situation. What would you say?|Task: arrange books;Task: make signs;Task: contact classes|Ask a classmate for help informally.;Ask a teacher for the same favour formally.;Show how you would accept or decline a request politely.|How would you thank a helper?
Neighbourhood favour|Imagine this situation. What would you say?|Library books: return today;Shopping list: later;You: available after school|Make a polite request to a neighbour.;How would you accept their request for help?;How would you decline politely if you were busy?|How would you thank them?
News Stories
School news|Look at the cards and talk about them.|10:00: science fair opened;12:00: projects judged;15:00: awards announced|What happened at the school fair?;Which event would you report first?;What question would you ask a winner?|What information would you check?
Community report|Look at the cards and talk about them.|Morning: volunteers arrived;Noon: garden planted;Afternoon: residents visited|What did people do in the morning?;What happened at noon?;How do you think the residents felt?|Who would you interview?
Alternative Energy
Energy proposals|Look at the cards and talk about them.|Solar panels: sunny roof;Wind project: windy site;Savings plan: reduce waste|What energy problem might the school have?;Which option would you recommend and why?;I disagree with your choice. How would you defend it?|What is one benefit of clean energy?
Community energy|Look at the cards and talk about them.|Option A: solar on public buildings;Option B: energy-efficient lighting|What energy problem would you complain about?;Which solution would you choose and why?;What might someone who disagrees say?|How can your town use less energy?
Technology
A useful device|Imagine that you are interviewing a classmate.|Phone: group chats;Tablet: shared learning;Watch: reminders|Which device interests you most and why?;Ask me a question about technology and social life.;Explain one way technology changes friendships.|How do you feel about new devices?
Digital upgrade|Look at the cards and talk about them.|Online catalogue;Self-service kiosk;Device loan system|Which new service interests or surprises you?;How might it change the way visitors interact?;Ask me a question about technology and social life.|What device makes you feel excited?
Manners
An awkward moment|Imagine this situation. What would you say?|Invitation missed;Message misunderstood;Friend wants to apologise|What happened to the friends?;Express a regret and apologise politely.;How could they make a new plan?|How do you accept an apology?
Visitor etiquette|Imagine this situation. What would you say?|Dinner invitation;Gift offered;Plans changed|What customs might be different when visiting another culture?;How would you thank your host?;What would you say if you made a mistake?|What polite custom do you use at home?
`
};
const split=s=>s.split(';').map(x=>x.trim());
export const grades=Object.keys(raw).map(Number);
export const programme=g=>[8,12].includes(Number(g))?'Mevcut öğretim programı':'Türkiye Yüzyılı Maarif Modeli';
export const themes=Object.fromEntries(grades.map(g=>{
 const lines=raw[g].trim().split('\n').map(s=>s.trim());
 if(lines.length%3)throw Error('Invalid speaking theme');
 const entries=[];
 const preparedLines=preparedRaw[g].trim().split('\n').map(s=>s.trim());
 if(preparedLines.length!==lines.length/3*2)throw Error('Invalid prepared bank: '+g);
 for(let i=0;i<lines.length;i+=3){
  const themeId=i/3+1;
  const source=themeSources(g,themeId,lines[i]);
  const tasks=lines.slice(i+1,i+3).map((line,j)=>{
   const [title,context,visual,prompts,follow]=line.split('|');
   if(!follow||split(prompts).length!==3)throw Error('Invalid speaking task: '+title);
   return {id:g+'-'+themeId+'-U'+(j+1),mode:'unprepared',title,context,visual:split(visual),prompts:split(prompts),follow,mapping:taskSources(g,themeId,'unprepared',j,source)};
  });
  const preparedTasks=preparedLines.slice((themeId-1)*2,themeId*2).map((line,j)=>{
   const [title,visual,prompts,follow]=line.split('|');
   if(!follow||split(prompts).length!==3)throw Error('Invalid prepared task: '+title);
   return {id:g+'-'+themeId+'-P'+(j+1),mode:'prepared',title,context:'Prepare a short talk. Use the pictures and your own ideas.',visual:split(visual),prompts:split(prompts),follow,mapping:taskSources(g,themeId,'prepared',j,source)};
  });
  entries.push({id:themeId,title:lines[i],tasks,preparedTasks,source});
 }
 return [g,entries];
}));
export function makeSpeakingExam({grade,theme,mode,count=2,variant=0,visual=true,seconds,term=1,language='tr'}){
 grade=Number(grade);theme=Number(theme);
 const item=themes[grade]?.find(t=>t.id===theme);
 if(![1,2].includes(Number(term))||!item||!['prepared','unprepared'].includes(mode)||![1,2].includes(Number(count)))throw Error('Sınıf, tema ve sınav türünü kontrol edin.');
 const time=Number(seconds??(mode==='prepared'?180:120));
 if(!Number.isInteger(time)||time<60||time>300||time%30)throw Error('Konuşma süresi geçersiz.');
 if(!['tr','en'].includes(language))throw Error('Belge dili geçersiz.');
 const pool=mode==='prepared'?item.preparedTasks:item.tasks;
 const ordered=variant%2?[...pool].reverse():pool;
 return {grade,term:Number(term),theme:item.title,themeId:theme,programme:programme(grade),source:item.source,language,mode,seconds:time,planning:mode==='unprepared'?60:null,visual:!!visual,tasks:ordered.slice(0,Number(count))};
}
export const rubric=[
 ['Etkileşim','Interaction',20,13,7,'Bağımsız ve ilgili yanıtlarla konuşmayı sürdürür.','Genelde uygun yanıt verir; ara sıra destek gerekir.','Yanıtlar kısa kalır; yoğun yönlendirme gerekir.'],
 ['Akıcılık','Fluency',20,13,7,'Uygun hızda, anlamı bozmadan konuşur.','Duraksamalara rağmen temel ileti devam eder.','Sık duraksama iletişimi belirgin biçimde keser.'],
 ['Tutarlılık','Coherence',20,13,7,'Fikirleri açık, mantıklı ve bağlı sunar.','Temel sıralama anlaşılır; bazı geçişler zayıftır.','Düşünceler arasındaki bağları takip etmek güçtür.'],
 ['Telaffuz','Pronunciation',15,10,5,'Vurgu ve tonlama anlaşılabilirliği destekler.','Genelde anlaşılır; zaman zaman dinleyici çabası gerekir.','Sık sesletim sorunları anlamayı güçleştirir.'],
 ['Sözcük bilgisi','Vocabulary',15,10,5,'Temaya uygun, çeşitli ve yerinde sözcükler kullanır.','Temel sözcükler yeterli; tekrar veya küçük hatalar vardır.','Sınırlı sözcük dağarcığı anlatımı zorlaştırır.'],
 ['Dil bilgisi','Grammar',10,7,3,'Uygun yapılarla anlamı açık biçimde aktarır.','Basit yapılarla anlaşılır; tekrarlayan hatalar olabilir.','Yapı hataları anlamı zaman zaman engeller.']
];
export const quickScores=rubric.map(r=>Array.from({length:5},(_,i)=>r[2]/5*(i+1)));
export const guideURL='https://odsgm.meb.gov.tr/www/uygulamali-sinavlar/icerik/1739';
export const planURL=g=>[8,12].includes(Number(g))?'https://mufredat.meb.gov.tr/':Number(g)<9?'https://tymm.meb.gov.tr/taslak-cerceve-planlari/temel-egitim':'https://tymm.meb.gov.tr/taslak-cerceve-planlari/ortaogretim';

