// Original DijiMedu Listening Exam Bank (Grades 5-12, Term 1 & Term 2, 4 distinct sets per term = 64 exams).
// Aligned with MEB ODSGM English Listening Exam Guidelines (100 points: Part 1 = 50 pts, Part 2 = 50 pts).

export const LISTENING_GRADES = [5, 6, 7, 8, 9, 10, 11, 12];
export const MEB_GUIDE_URL = 'https://odsgm.meb.gov.tr/';

const V = {
  f1: 'en-GB-SoniaNeural',
  m1: 'en-GB-RyanNeural',
  f2: 'en-US-EmmaNeural',
  m2: 'en-US-AndrewNeural',
  f3: 'en-US-JennyNeural',
  m3: 'en-US-GuyNeural'
};

function mk(id, grade, term, setNo, theme, title, outcome, speed, script, part1, part2) {
  const examNo = setNo <= 2 ? 1 : 2;
  const variant = setNo % 2 === 1 ? 'A' : 'B';
  return {
    id, grade, term, examNo, variant, setNo, theme, title, outcome, speed,
    audio: `exam-listening-audio/${id}.mp3`,
    script: script.map(([speaker, voiceKey, text]) => ({ speaker, voice: V[voiceKey] || V.f1, text })),
    part1, part2
  };
}

export const LISTENING_EXAMS = [
  // ===================== GRADE 5 — TERM 1 (4 SETS) =====================
  mk('g5-t1-s1', 5, 1, 1, 'School Life', 'After-School Clubs', 'ENG.5.1.L1', '-8%', [
    ['Narrator', 'f1', 'Hello! Listen to four students talking about their school clubs.'],
    ['Elif', 'f2', 'Hi, I am Elif. I love painting, so I go to the art club on Tuesday in the art room.'],
    ['Kerem', 'm2', 'Hello, I am Kerem. I play chess every Thursday afternoon in the school library.'],
    ['Maya', 'f1', 'My name is Maya. I enjoy songs, and my music club meets on Friday in the music hall.'],
    ['Bora', 'm1', 'Hi, I am Bora. I run and play basketball in the sports club on Wednesday on the sports field.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete the sentences with ONE word from the recording.',
    items: [
      { prompt: '1. Elif goes to the __________ club on Tuesday.', answer: 'art', points: 10 },
      { prompt: '2. Kerem plays chess in the school __________.', answer: 'library', points: 10 },
      { prompt: '3. Maya’s music club meets on __________.', answer: 'Friday', points: 10 },
      { prompt: '4. Bora plays __________ in the sports club.', answer: 'basketball', points: 10 },
      { prompt: '5. Bora’s club meets on the sports __________.', answer: 'field', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark the sentences as True (T) or False (F).',
    items: [
      { prompt: '1. Elif meets her club in the art room.', answer: 'T', points: 10 },
      { prompt: '2. Kerem goes to the chess club on Monday.', answer: 'F', points: 10 },
      { prompt: '3. Maya enjoys singing and music.', answer: 'T', points: 10 },
      { prompt: '4. Bora’s club meets on Wednesday.', answer: 'T', points: 10 },
      { prompt: '5. All four students are in the same club.', answer: 'F', points: 10 }
    ]
  }),

  mk('g5-t1-s2', 5, 1, 2, 'Classroom Life', 'Monday Timetable', 'ENG.5.2.L1', '-8%', [
    ['Teacher', 'f1', 'Good morning, class! Let’s check our Monday timetable together.'],
    ['Emir', 'm2', 'What is our first lesson, Miss Clark?'],
    ['Teacher', 'f1', 'Your first lesson is English at nine o’clock. Please bring your blue notebooks.'],
    ['Emir', 'm2', 'Great! What do we have at ten o’clock?'],
    ['Teacher', 'f1', 'At ten o’clock you have Maths. Then, after the lunch break, you have Science at one thirty and P.E. at two thirty.'],
    ['Emir', 'm2', 'Awesome! I have my trainers in my bag for P.E.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen to the conversation and circle the correct option.',
    items: [
      { prompt: '1. They are checking the (Monday / Friday) timetable.', answer: 'Monday', points: 10 },
      { prompt: '2. The first lesson is (Maths / English) at nine o’clock.', answer: 'English', points: 10 },
      { prompt: '3. Students need to bring their (blue / green) notebooks.', answer: 'blue', points: 10 },
      { prompt: '4. Science starts at (1:30 / 2:30).', answer: '1:30', points: 10 },
      { prompt: '5. Emir has his (trainers / ruler) in his bag.', answer: 'trainers', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark the sentences as True (T) or False (F).',
    items: [
      { prompt: '1. The teacher’s name is Miss Clark.', answer: 'T', points: 10 },
      { prompt: '2. Maths is the first lesson of the day.', answer: 'F', points: 10 },
      { prompt: '3. Science is after the lunch break.', answer: 'T', points: 10 },
      { prompt: '4. P.E. starts at half past two.', answer: 'T', points: 10 },
      { prompt: '5. Emir forgot his trainers at home.', answer: 'F', points: 10 }
    ]
  }),

  mk('g5-t1-s3', 5, 1, 3, 'Personal Life', 'Describing Friends', 'ENG.5.3.L1', '-8%', [
    ['Narrator', 'm1', 'Listen to the descriptions of four friends at the park.'],
    ['Narrator', 'f2', 'One. This is Deniz. She is tall with curly brown hair. She is wearing a yellow jacket and jeans.'],
    ['Narrator', 'f2', 'Two. This is Leo. He is short and has straight blonde hair. He is wearing a blue T-shirt and trainers.'],
    ['Narrator', 'f2', 'Three. This is Ada. She has wavy dark hair and green eyes. She is wearing a red dress and a white hat.'],
    ['Narrator', 'f2', 'Four. This is Mert. He is tall with short black hair. He is wearing a green sweater and black shorts.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete the sentences with ONE word.',
    items: [
      { prompt: '1. Deniz has curly __________ hair.', answer: 'brown', points: 10 },
      { prompt: '2. Leo is wearing a blue __________ and trainers.', answer: 'T-shirt', points: 10 },
      { prompt: '3. Ada has wavy dark hair and __________ eyes.', answer: 'green', points: 10 },
      { prompt: '4. Ada is wearing a red __________.', answer: 'dress', points: 10 },
      { prompt: '5. Mert is wearing a green __________.', answer: 'sweater', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark the sentences as True (T) or False (F).',
    items: [
      { prompt: '1. Deniz is wearing a yellow jacket.', answer: 'T', points: 10 },
      { prompt: '2. Leo is tall and has curly hair.', answer: 'F', points: 10 },
      { prompt: '3. Ada has a white hat.', answer: 'T', points: 10 },
      { prompt: '4. Mert has short black hair.', answer: 'T', points: 10 },
      { prompt: '5. Mert is wearing jeans.', answer: 'F', points: 10 }
    ]
  }),

  mk('g5-t1-s4', 5, 1, 4, 'Family Life', 'Sunday Picnic', 'ENG.5.4.L1', '-8%', [
    ['Sena', 'f2', 'Hi, Tom! What does your family do on Sundays?'],
    ['Tom', 'm2', 'We love going to the city park for a picnic when it is sunny.'],
    ['Sena', 'f2', 'Who prepares the food?'],
    ['Tom', 'm2', 'My mum makes cheese sandwiches and my dad brings fresh apples and orange juice.'],
    ['Sena', 'f2', 'What do you and your sister do there?'],
    ['Tom', 'm2', 'My sister reads a comic book under a tree, and I ride my bike with my cousin.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Tom’s family goes to the (city park / beach) on Sundays.', answer: 'city park', points: 10 },
      { prompt: '2. His mum makes (cheese / chicken) sandwiches.', answer: 'cheese', points: 10 },
      { prompt: '3. His dad brings fresh (apples / bananas) and orange juice.', answer: 'apples', points: 10 },
      { prompt: '4. Tom’s sister reads a (comic book / magazine).', answer: 'comic book', points: 10 },
      { prompt: '5. Tom rides his (bike / scooter) with his cousin.', answer: 'bike', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark the sentences as True (T) or False (F).',
    items: [
      { prompt: '1. Tom’s family has a picnic when it is sunny.', answer: 'T', points: 10 },
      { prompt: '2. Tom’s dad makes the sandwiches.', answer: 'F', points: 10 },
      { prompt: '3. They drink orange juice at the picnic.', answer: 'T', points: 10 },
      { prompt: '4. Tom’s sister plays football.', answer: 'F', points: 10 },
      { prompt: '5. Tom spends time with his cousin at the park.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 5 — TERM 2 (4 SETS) =====================
  mk('g5-t2-s1', 5, 2, 1, 'Neighbourhood & City', 'Finding Places', 'ENG.5.5.L1', '-8%', [
    ['Visitor', 'm1', 'Excuse me! Is there a bakery near here?'],
    ['Lina', 'f1', 'Yes! Go straight ahead and turn left at the library. The bakery is next to the park.'],
    ['Visitor', 'm1', 'Thank you! And where is the post office?'],
    ['Lina', 'f1', 'The post office is opposite the bakery, right behind the bus stop.'],
    ['Visitor', 'm1', 'Is it far from here?'],
    ['Lina', 'f1', 'No, it takes only five minutes on foot.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and fill in each blank with ONE word.',
    items: [
      { prompt: '1. The visitor is looking for a __________.', answer: 'bakery', points: 10 },
      { prompt: '2. Turn __________ at the library.', answer: 'left', points: 10 },
      { prompt: '3. The bakery is next to the __________.', answer: 'park', points: 10 },
      { prompt: '4. The post office is behind the bus __________.', answer: 'stop', points: 10 },
      { prompt: '5. Walking there takes only __________ minutes.', answer: 'five', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. There is no bakery near Lina.', answer: 'F', points: 10 },
      { prompt: '2. The visitor should go straight ahead first.', answer: 'T', points: 10 },
      { prompt: '3. The post office is opposite the bakery.', answer: 'T', points: 10 },
      { prompt: '4. The visitor needs to take a taxi.', answer: 'F', points: 10 },
      { prompt: '5. Lina gives directions politely.', answer: 'T', points: 10 }
    ]
  }),

  mk('g5-t2-s2', 5, 2, 2, 'Life in the World', 'Ordering at the Café', 'ENG.5.6.L1', '-8%', [
    ['Waiter', 'm2', 'Welcome to Sunny Café! What would you like to eat today?'],
    ['Nehir', 'f2', 'Hello! I would like a bowl of tomato soup and a chicken sandwich, please.'],
    ['Waiter', 'm2', 'Sure! Would you like something to drink?'],
    ['Nehir', 'f2', 'Yes, a glass of lemonade, please. No ice.'],
    ['Waiter', 'm2', 'Anything else? We have fresh chocolate cake today.'],
    ['Nehir', 'f2', 'No, thank you. How much is it all together?'],
    ['Waiter', 'm2', 'That is ninety liras, please.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Nehir is at (Sunny / Happy) Café.', answer: 'Sunny', points: 10 },
      { prompt: '2. She orders (tomato / lentil) soup.', answer: 'tomato', points: 10 },
      { prompt: '3. She wants a (cheese / chicken) sandwich.', answer: 'chicken', points: 10 },
      { prompt: '4. Her drink is (lemonade / apple juice).', answer: 'lemonade', points: 10 },
      { prompt: '5. The total price is (ninety / seventy) liras.', answer: 'ninety', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Nehir wants ice in her drink.', answer: 'F', points: 10 },
      { prompt: '2. The café has fresh chocolate cake today.', answer: 'T', points: 10 },
      { prompt: '3. Nehir orders a slice of cake.', answer: 'F', points: 10 },
      { prompt: '4. Nehir asks for the price.', answer: 'T', points: 10 },
      { prompt: '5. The waiter is polite and helpful.', answer: 'T', points: 10 }
    ]
  }),

  mk('g5-t2-s3', 5, 2, 3, 'Life in Nature', 'Amazing Animals', 'ENG.5.7.L1', '-8%', [
    ['Guide', 'f1', 'Welcome to the Nature Museum! Today we are learning about three amazing animals.'],
    ['Guide', 'f1', 'First, the dolphin. Dolphins live in the sea. They are very smart and can swim fast. They eat small fish.'],
    ['Guide', 'f1', 'Second, the elephant. Elephants live on land in Africa and Asia. They are huge and eat grass and leaves.'],
    ['Guide', 'f1', 'Third, the owl. Owls live in forests. They sleep during the day and hunt at night.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete the sentences with ONE word.',
    items: [
      { prompt: '1. The guide is at the __________ Museum.', answer: 'Nature', points: 10 },
      { prompt: '2. Dolphins live in the __________ and eat fish.', answer: 'sea', points: 10 },
      { prompt: '3. Elephants eat __________ and leaves.', answer: 'grass', points: 10 },
      { prompt: '4. Owls live in __________.', answer: 'forests', points: 10 },
      { prompt: '5. Owls hunt at __________.', answer: 'night', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Dolphins are very smart animals.', answer: 'T', points: 10 },
      { prompt: '2. Elephants live in the ocean.', answer: 'F', points: 10 },
      { prompt: '3. Elephants live in Africa and Asia.', answer: 'T', points: 10 },
      { prompt: '4. Owls sleep at night.', answer: 'F', points: 10 },
      { prompt: '5. The guide talks about three animals.', answer: 'T', points: 10 }
    ]
  }),

  mk('g5-t2-s4', 5, 2, 4, 'Universe & Future', 'Summer Holiday Plans', 'ENG.5.8.L1', '-8%', [
    ['Can', 'm2', 'Hi, Zeynep! Where are you going to go this summer?'],
    ['Zeynep', 'f2', 'We are going to visit my grandparents in a small village near Antalya.'],
    ['Can', 'm2', 'That sounds lovely! What are you going to do there?'],
    ['Zeynep', 'f2', 'I am going to swim in the morning and pick fresh fruit in the garden.'],
    ['Can', 'm2', 'Are you going to travel by plane?'],
    ['Zeynep', 'f2', 'No, we are going to drive by car on Saturday morning.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Zeynep is going to visit her (grandparents / aunt).', answer: 'grandparents', points: 10 },
      { prompt: '2. They live in a small (village / city) near Antalya.', answer: 'village', points: 10 },
      { prompt: '3. She is going to (swim / ski) in the morning.', answer: 'swim', points: 10 },
      { prompt: '4. She will pick fresh (fruit / flowers) in the garden.', answer: 'fruit', points: 10 },
      { prompt: '5. They are travelling by (car / plane).', answer: 'car', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Zeynep is talking about her winter holiday.', answer: 'F', points: 10 },
      { prompt: '2. The village is near Antalya.', answer: 'T', points: 10 },
      { prompt: '3. Zeynep is going to stay in a big hotel.', answer: 'F', points: 10 },
      { prompt: '4. They are leaving on Saturday morning.', answer: 'T', points: 10 },
      { prompt: '5. Can thinks her holiday plan sounds nice.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 6 — TERM 1 (4 SETS) =====================
  mk('g6-t1-s1', 6, 1, 1, 'School Life', 'Daily Study Habits', 'ENG.6.1.L1', '-8%', [
    ['Ece', 'f1', 'Hey, Arda! You got full marks on the English quiz! How do you study?'],
    ['Arda', 'm1', 'Thanks, Ece! I have a simple daily routine. I wake up at seven and eat a healthy breakfast.'],
    ['Ece', 'f1', 'What do you do after school?'],
    ['Arda', 'm1', 'I rest for thirty minutes, then I review my notes and learn five new English words every afternoon.'],
    ['Ece', 'f1', 'Do you watch TV before bed?'],
    ['Arda', 'm1', 'Not on school days. I read a short story and go to bed at half past nine.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen to the dialogue and complete each blank with ONE word.',
    items: [
      { prompt: '1. Arda got full marks on the __________ quiz.', answer: 'English', points: 10 },
      { prompt: '2. He wakes up at __________ every morning.', answer: 'seven', points: 10 },
      { prompt: '3. After school, he rests for __________ minutes.', answer: 'thirty', points: 10 },
      { prompt: '4. He learns __________ new English words every afternoon.', answer: 'five', points: 10 },
      { prompt: '5. Before bed, he reads a short __________.', answer: 'story', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Arda skips breakfast in the morning.', answer: 'F', points: 10 },
      { prompt: '2. He reviews his notes after resting.', answer: 'T', points: 10 },
      { prompt: '3. He watches TV every school night.', answer: 'F', points: 10 },
      { prompt: '4. He goes to bed at 9:30.', answer: 'T', points: 10 },
      { prompt: '5. Ece wants to know his study routine.', answer: 'T', points: 10 }
    ]
  }),

  mk('g6-t1-s2', 6, 1, 2, 'Classroom Life', 'Group Poster Project', 'ENG.6.2.L1', '-8%', [
    ['Selin', 'f2', 'Look, our science poster is almost ready! What is everyone doing right now?'],
    ['Kaan', 'm2', 'I am writing the main headings with a black marker.'],
    ['Selin', 'f2', 'Great! And what is Deniz doing?'],
    ['Kaan', 'm2', 'She is drawing the planets and colouring the sun.'],
    ['Selin', 'f2', 'What about Yusuf?'],
    ['Kaan', 'm2', 'He is checking the facts on the classroom tablet. We will finish before the bell at three o’clock.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The students are making a (science / history) poster.', answer: 'science', points: 10 },
      { prompt: '2. Kaan is writing headings with a (black / red) marker.', answer: 'black', points: 10 },
      { prompt: '3. Deniz is drawing the (planets / animals).', answer: 'planets', points: 10 },
      { prompt: '4. Yusuf is using the classroom (tablet / printer).', answer: 'tablet', points: 10 },
      { prompt: '5. The bell rings at (three / four) o’clock.', answer: 'three', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The poster is almost finished.', answer: 'T', points: 10 },
      { prompt: '2. Kaan is colouring the sun.', answer: 'F', points: 10 },
      { prompt: '3. Deniz is helping with the drawings.', answer: 'T', points: 10 },
      { prompt: '4. Yusuf is checking facts.', answer: 'T', points: 10 },
      { prompt: '5. They are working individually without talking.', answer: 'F', points: 10 }
    ]
  }),

  mk('g6-t1-s3', 6, 1, 3, 'Personal Life', 'Lost Property Desk', 'ENG.6.3.L1', '-8%', [
    ['Clerk', 'm1', 'Hello! Welcome to the school lost property desk. How can I help you?'],
    ['Duru', 'f1', 'Hi! I lost my backpack after gym class this morning.'],
    ['Clerk', 'm1', 'Let’s see. We have two bags here. Is yours small and black?'],
    ['Duru', 'f1', 'No, mine is larger and dark blue. It has a white star on the front pocket.'],
    ['Clerk', 'm1', 'Aha! Here is a dark blue bag with a white star. What is inside?'],
    ['Duru', 'f1', 'My green water bottle and my English dictionary. Thank you so much!']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and fill in each blank with ONE word.',
    items: [
      { prompt: '1. Duru lost her __________ after gym class.', answer: 'backpack', points: 10 },
      { prompt: '2. The clerk has __________ bags at the desk.', answer: 'two', points: 10 },
      { prompt: '3. Duru’s bag is dark __________.', answer: 'blue', points: 10 },
      { prompt: '4. There is a white __________ on the front pocket.', answer: 'star', points: 10 },
      { prompt: '5. Inside the bag are a water bottle and a __________.', answer: 'dictionary', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Duru lost her bag yesterday evening.', answer: 'F', points: 10 },
      { prompt: '2. Her bag is small and black.', answer: 'F', points: 10 },
      { prompt: '3. Her bag is larger than the black bag.', answer: 'T', points: 10 },
      { prompt: '4. Her water bottle is green.', answer: 'T', points: 10 },
      { prompt: '5. Duru finds her bag at the desk.', answer: 'T', points: 10 }
    ]
  }),

  mk('g6-t1-s4', 6, 1, 4, 'Family Life', 'Family Jobs', 'ENG.6.4.L1', '-8%', [
    ['Omar', 'm2', 'Tell me about your family, Clara. What do your parents do?'],
    ['Clara', 'f2', 'My mother is a nurse at the central hospital. She helps patients every day.'],
    ['Omar', 'm2', 'That is a wonderful job! What about your father?'],
    ['Clara', 'f2', 'My father is an architect. He designs green schools and libraries.'],
    ['Omar', 'm2', 'And do you have an older brother?'],
    ['Clara', 'f2', 'Yes, he is a mechanic. He repairs cars at his garage near the station.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Clara’s mother works at a (hospital / school).', answer: 'hospital', points: 10 },
      { prompt: '2. Her mother is a (doctor / nurse).', answer: 'nurse', points: 10 },
      { prompt: '3. Her father is an (architect / engineer).', answer: 'architect', points: 10 },
      { prompt: '4. Her father designs green schools and (libraries / malls).', answer: 'libraries', points: 10 },
      { prompt: '5. Her brother repairs (cars / planes) at his garage.', answer: 'cars', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Clara’s mother helps patients every day.', answer: 'T', points: 10 },
      { prompt: '2. Clara’s father works in a garage.', answer: 'F', points: 10 },
      { prompt: '3. Clara has an older brother.', answer: 'T', points: 10 },
      { prompt: '4. Her brother’s garage is near the station.', answer: 'T', points: 10 },
      { prompt: '5. Clara wants to be a pilot.', answer: 'F', points: 10 }
    ]
  }),

  // ===================== GRADE 6 — TERM 2 (4 SETS) =====================
  mk('g6-t2-s1', 6, 2, 1, 'Neighbourhood & City', 'A Day in the City', 'ENG.6.5.L1', '-8%', [
    ['Mina', 'f1', 'Hi, Leo! How was your Saturday trip to the city centre?'],
    ['Leo', 'm1', 'It was awesome! We took the tram at nine o’clock because it is faster than the bus.'],
    ['Mina', 'f1', 'Where did you go first?'],
    ['Leo', 'm1', 'We visited the toy museum and saw old wooden trains. Then we had lunch at twelve.'],
    ['Mina', 'f1', 'Did you buy anything?'],
    ['Leo', 'm1', 'Yes, I bought a postcard for my grandpa before we walked through the riverside park.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Leo went to the city centre on __________.', answer: 'Saturday', points: 10 },
      { prompt: '2. They took the __________ at nine o’clock.', answer: 'tram', points: 10 },
      { prompt: '3. First, they visited the __________ museum.', answer: 'toy', points: 10 },
      { prompt: '4. They had lunch at __________ o’clock.', answer: 'twelve', points: 10 },
      { prompt: '5. Leo bought a __________ for his grandpa.', answer: 'postcard', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Leo thinks the tram is faster than the bus.', answer: 'T', points: 10 },
      { prompt: '2. They saw old wooden trains at the museum.', answer: 'T', points: 10 },
      { prompt: '3. Leo did not buy anything.', answer: 'F', points: 10 },
      { prompt: '4. They walked through a riverside park.', answer: 'T', points: 10 },
      { prompt: '5. Leo disliked the trip.', answer: 'F', points: 10 }
    ]
  }),

  mk('g6-t2-s2', 6, 2, 2, 'World & Culture', 'International Food Fair', 'ENG.6.6.L1', '-8%', [
    ['Host', 'f2', 'Welcome to our School Culture Fair! Let’s meet two guests from different countries.'],
    ['Kenji', 'm2', 'Hello! I am Kenji from Japan. People speak Japanese in my country. Today I brought rice balls and green tea.'],
    ['Sofia', 'f1', 'Hi everyone! I am Sofia from Italy. We speak Italian. At my table you can taste tomato pasta and fresh bread.'],
    ['Host', 'f2', 'Thank you both! Visitors can try dishes from twelve countries until four o’clock.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The event is a School (Culture / Science) Fair.', answer: 'Culture', points: 10 },
      { prompt: '2. Kenji is from (Japan / Spain).', answer: 'Japan', points: 10 },
      { prompt: '3. Kenji brought rice balls and (green tea / lemonade).', answer: 'green tea', points: 10 },
      { prompt: '4. Sofia brought tomato (pasta / soup) and bread.', answer: 'pasta', points: 10 },
      { prompt: '5. There are dishes from (twelve / twenty) countries.', answer: 'twelve', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Kenji speaks Japanese.', answer: 'T', points: 10 },
      { prompt: '2. Sofia is from France.', answer: 'F', points: 10 },
      { prompt: '3. Visitors can taste tomato pasta at Sofia’s table.', answer: 'T', points: 10 },
      { prompt: '4. The fair ends at four o’clock.', answer: 'T', points: 10 },
      { prompt: '5. Only two countries have tables at the fair.', answer: 'F', points: 10 }
    ]
  }),

  mk('g6-t2-s3', 6, 2, 3, 'Nature & Global Problems', 'Clean River Campaign', 'ENG.6.7.L1', '-8%', [
    ['Teacher', 'm1', 'Students, tomorrow is our Clean River Day! Let’s review the rules together.'],
    ['Eda', 'f2', 'What should we bring, Mr Demir?'],
    ['Teacher', 'm1', 'Please bring reusable water bottles and gardening gloves. We will meet at the school gate at eight thirty.'],
    ['Eda', 'f2', 'Where do we put the plastic bottles we collect?'],
    ['Teacher', 'm1', 'Put plastic in the yellow bags and paper in the blue bags. Remember, we must never throw rubbish into the river.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and fill in each blank with ONE word.',
    items: [
      { prompt: '1. Tomorrow is Clean __________ Day.', answer: 'River', points: 10 },
      { prompt: '2. Students should bring reusable water __________.', answer: 'bottles', points: 10 },
      { prompt: '3. They will meet at the school __________ at 8:30.', answer: 'gate', points: 10 },
      { prompt: '4. Plastic goes into the __________ bags.', answer: 'yellow', points: 10 },
      { prompt: '5. Paper goes into the __________ bags.', answer: 'blue', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The teacher’s name is Mr Demir.', answer: 'T', points: 10 },
      { prompt: '2. Students should bring gardening gloves.', answer: 'T', points: 10 },
      { prompt: '3. They are meeting at ten o’clock.', answer: 'F', points: 10 },
      { prompt: '4. Plastic and paper go in the same bag.', answer: 'F', points: 10 },
      { prompt: '5. People must keep the river clean.', answer: 'T', points: 10 }
    ]
  }),

  mk('g6-t2-s4', 6, 2, 4, 'Universe & Future', 'Schools in 2050', 'ENG.6.8.L1', '-8%', [
    ['Host', 'f1', 'Today our young reporter Ali shares his ideas about schools in the year 2050.'],
    ['Ali', 'm2', 'I think schools in 2050 will be very green. Every roof will have solar panels for clean electricity.'],
    ['Host', 'f1', 'Will there still be human teachers?'],
    ['Ali', 'm2', 'Yes, of course! Human teachers will guide us, and small robots will carry heavy books and clean the boards.'],
    ['Host', 'f1', 'What about school trips?'],
    ['Ali', 'm2', 'Students will wear smart glasses to visit ancient cities or even Mars from their desks!']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Ali talks about schools in (2050 / 2030).', answer: '2050', points: 10 },
      { prompt: '2. School roofs will have (solar panels / swimming pools).', answer: 'solar panels', points: 10 },
      { prompt: '3. (Robots / Drones) will carry heavy books.', answer: 'Robots', points: 10 },
      { prompt: '4. Human teachers will still (guide / replace) students.', answer: 'guide', points: 10 },
      { prompt: '5. Smart glasses will take students on trips to (Mars / trains).', answer: 'Mars', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Ali believes future schools will use clean electricity.', answer: 'T', points: 10 },
      { prompt: '2. Ali thinks there will be no human teachers.', answer: 'F', points: 10 },
      { prompt: '3. Robots will help clean the boards.', answer: 'T', points: 10 },
      { prompt: '4. Students will visit ancient cities with smart glasses.', answer: 'T', points: 10 },
      { prompt: '5. Ali is talking about schools in the past.', answer: 'F', points: 10 }
    ]
  }),

  // ===================== GRADE 7 — TERM 1 (4 SETS) =====================
  mk('g7-t1-s1', 7, 1, 1, 'Appearance & Personality', 'New Classmate', 'E7.1.L1', '-4%', [
    ['Mert', 'm1', 'Have you met our new classmate, Hannah?'],
    ['Zeynep', 'f1', 'Not yet! What does she look like?'],
    ['Mert', 'm1', 'She is medium height with long wavy red hair and freckles. She wears round glasses.'],
    ['Zeynep', 'f1', 'What is she like?'],
    ['Mert', 'm1', 'She is very outgoing and punctual. She arrived ten minutes early today and helped me carry my science project.'],
    ['Zeynep', 'f1', 'She sounds really thoughtful! Let’s invite her to sit with us at lunch.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen to the dialogue and circle the correct option.',
    items: [
      { prompt: '1. Hannah is their new (classmate / neighbour).', answer: 'classmate', points: 10 },
      { prompt: '2. She has long wavy (red / blonde) hair.', answer: 'red', points: 10 },
      { prompt: '3. She wears (round / square) glasses.', answer: 'round', points: 10 },
      { prompt: '4. She arrived (ten / twenty) minutes early.', answer: 'ten', points: 10 },
      { prompt: '5. She helped Mert carry his (science / art) project.', answer: 'science', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Zeynep already knows Hannah well.', answer: 'F', points: 10 },
      { prompt: '2. Hannah has freckles.', answer: 'T', points: 10 },
      { prompt: '3. Hannah is shy and always late.', answer: 'F', points: 10 },
      { prompt: '4. Zeynep thinks Hannah sounds thoughtful.', answer: 'T', points: 10 },
      { prompt: '5. They plan to invite her to lunch.', answer: 'T', points: 10 }
    ]
  }),

  mk('g7-t1-s2', 7, 1, 2, 'Sports', 'Training Schedule', 'E7.2.L1', '-4%', [
    ['Reporter', 'f2', 'Welcome, Lucas! You won the regional swimming medal last week. How often do you train?'],
    ['Lucas', 'm2', 'Thank you! I swim five times a week, usually early in the morning before school.'],
    ['Reporter', 'f2', 'Do you do any other sports?'],
    ['Lucas', 'm2', 'Yes, I sometimes play table tennis on Saturdays, and I go jogging in the park on Sundays.'],
    ['Reporter', 'f2', 'What equipment do you always carry?'],
    ['Lucas', 'm2', 'I always pack my goggles, swim cap and a big towel. I never eat fast food before a race.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Lucas won a regional __________ medal last week.', answer: 'swimming', points: 10 },
      { prompt: '2. He swims __________ times a week.', answer: 'five', points: 10 },
      { prompt: '3. On Saturdays, he sometimes plays table __________.', answer: 'tennis', points: 10 },
      { prompt: '4. On Sundays, he goes __________ in the park.', answer: 'jogging', points: 10 },
      { prompt: '5. He always packs goggles, a swim cap and a __________.', answer: 'towel', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Lucas usually trains after midnight.', answer: 'F', points: 10 },
      { prompt: '2. He swims before school.', answer: 'T', points: 10 },
      { prompt: '3. He plays football every Sunday.', answer: 'F', points: 10 },
      { prompt: '4. He never eats fast food before a race.', answer: 'T', points: 10 },
      { prompt: '5. He won his medal last week.', answer: 'T', points: 10 }
    ]
  }),

  mk('g7-t1-s3', 7, 1, 3, 'Biographies', 'A Brilliant Inventor', 'E7.3.L1', '-4%', [
    ['Narrator', 'f1', 'Listen to a short biography of Dr Clara Lind, a clean-water inventor.'],
    ['Narrator', 'f1', 'Clara Lind was born in Oslo in 1962. As a child, she loved fixing clocks and building small machines.'],
    ['Narrator', 'f1', 'She moved to London in 1981 to study engineering. After she graduated in 1985, she invented a solar water filter.'],
    ['Narrator', 'f1', 'Her invention helped thousands of villages get clean drinking water, and she won an international science prize in 1998.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Clara Lind was born in (Oslo / Paris) in 1962.', answer: 'Oslo', points: 10 },
      { prompt: '2. As a child, she loved fixing (clocks / bicycles).', answer: 'clocks', points: 10 },
      { prompt: '3. She moved to London in (1981 / 1991).', answer: '1981', points: 10 },
      { prompt: '4. She invented a solar water (filter / heater).', answer: 'filter', points: 10 },
      { prompt: '5. She won an international prize in (1998 / 1985).', answer: '1998', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Clara studied engineering in London.', answer: 'T', points: 10 },
      { prompt: '2. She graduated from university in 1985.', answer: 'T', points: 10 },
      { prompt: '3. Her invention only worked in one city.', answer: 'F', points: 10 },
      { prompt: '4. She helped villages get clean drinking water.', answer: 'T', points: 10 },
      { prompt: '5. She never won any awards.', answer: 'F', points: 10 }
    ]
  }),

  mk('g7-t1-s4', 7, 1, 4, 'Wild Animals', 'Protecting Sea Turtles', 'E7.4.L1', '-4%', [
    ['Assistant', 'f2', 'Hello! Mediterranean Wildlife Desk. This is Maya speaking. How can I help you?'],
    ['Deniz', 'm2', 'Hi, Maya! I am doing a school project on sea turtles. Where do they lay their eggs?'],
    ['Assistant', 'f2', 'They travel long distances and lay their eggs on warm sandy beaches at night.'],
    ['Deniz', 'm2', 'Why are sea turtles in danger today?'],
    ['Assistant', 'f2', 'Plastic pollution in the sea and bright lights near beaches harm them. They can mistake plastic bags for jellyfish.'],
    ['Deniz', 'm2', 'How can students help?'],
    ['Assistant', 'f2', 'Never leave rubbish on beaches and use fewer single-use plastics.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen to the phone call and circle the correct option.',
    items: [
      { prompt: '1. Deniz is doing a project on (sea turtles / penguins).', answer: 'sea turtles', points: 10 },
      { prompt: '2. Sea turtles lay eggs on warm (sandy / rocky) beaches.', answer: 'sandy', points: 10 },
      { prompt: '3. They lay their eggs at (night / noon).', answer: 'night', points: 10 },
      { prompt: '4. Turtles mistake plastic bags for (jellyfish / crabs).', answer: 'jellyfish', points: 10 },
      { prompt: '5. Maya advises using fewer single-use (plastics / notebooks).', answer: 'plastics', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Deniz calls the Mediterranean Wildlife Desk.', answer: 'T', points: 10 },
      { prompt: '2. Sea turtles never travel long distances.', answer: 'F', points: 10 },
      { prompt: '3. Bright lights near beaches can harm sea turtles.', answer: 'T', points: 10 },
      { prompt: '4. Plastic pollution is good for sea turtles.', answer: 'F', points: 10 },
      { prompt: '5. Keeping beaches clean helps protect them.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 7 — TERM 2 (4 SETS) =====================
  mk('g7-t2-s1', 7, 2, 1, 'Television', 'TV Preferences', 'E7.5.L1', '-4%', [
    ['Efe', 'm1', 'What did you watch on TV last night, Nora?'],
    ['Nora', 'f1', 'I watched a wildlife documentary about snow leopards. It was fascinating!'],
    ['Efe', 'm1', 'I prefer quiz shows because I like testing my general knowledge. Did you watch the comedy series at nine?'],
    ['Nora', 'f1', 'No, I think sitcoms are a bit repetitive. I usually watch documentaries or the evening news for thirty minutes.'],
    ['Efe', 'm1', 'We should watch the science quiz together on Friday!']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Nora watched a wildlife __________ last night.', answer: 'documentary', points: 10 },
      { prompt: '2. The programme was about snow __________.', answer: 'leopards', points: 10 },
      { prompt: '3. Efe prefers __________ shows.', answer: 'quiz', points: 10 },
      { prompt: '4. Nora watches the evening news for __________ minutes.', answer: 'thirty', points: 10 },
      { prompt: '5. They plan to watch a science quiz on __________.', answer: 'Friday', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Nora thought the documentary was boring.', answer: 'F', points: 10 },
      { prompt: '2. Efe likes testing his general knowledge.', answer: 'T', points: 10 },
      { prompt: '3. Nora watched the comedy series at nine.', answer: 'F', points: 10 },
      { prompt: '4. Nora finds sitcoms repetitive.', answer: 'T', points: 10 },
      { prompt: '5. Efe invites Nora to watch a quiz show.', answer: 'T', points: 10 }
    ]
  }),

  mk('g7-t2-s2', 7, 2, 2, 'Celebrations', 'Planning a Surprise Party', 'E7.6.L1', '-4%', [
    ['Asya', 'f2', 'Hey, Kerim! Are we ready for Defne’s birthday party on Saturday?'],
    ['Kerim', 'm2', 'Almost! First, we need to decorate the garden with colourful balloons.'],
    ['Asya', 'f2', 'I already ordered a strawberry cake from the bakery. How many guests are coming?'],
    ['Kerim', 'm2', 'Fifteen friends accepted the invitation. Could you bring some paper cups and apple juice?'],
    ['Asya', 'f2', 'Of course! Let’s meet at two o’clock so everything is ready before Defne arrives at four.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The party is on (Saturday / Sunday).', answer: 'Saturday', points: 10 },
      { prompt: '2. They will decorate the (garden / kitchen) with balloons.', answer: 'garden', points: 10 },
      { prompt: '3. Asya ordered a (strawberry / chocolate) cake.', answer: 'strawberry', points: 10 },
      { prompt: '4. (Fifteen / Fifty) friends accepted the invitation.', answer: 'Fifteen', points: 10 },
      { prompt: '5. Defne will arrive at (four / two) o’clock.', answer: 'four', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The party is for Kerim’s birthday.', answer: 'F', points: 10 },
      { prompt: '2. Asya ordered the cake from a bakery.', answer: 'T', points: 10 },
      { prompt: '3. Kerim asks Asya to bring paper cups and apple juice.', answer: 'T', points: 10 },
      { prompt: '4. They will meet at two o’clock to prepare.', answer: 'T', points: 10 },
      { prompt: '5. Nobody accepted the invitation.', answer: 'F', points: 10 }
    ]
  }),

  mk('g7-t2-s3', 7, 2, 3, 'Environment', 'Green School Rules', 'E7.9.L1', '-4%', [
    ['Principal', 'm1', 'Good morning, students! This month our school is joining the Eco-Friendly Schools Project.'],
    ['Principal', 'm1', 'To save energy, we must turn off classroom lights and smart boards during breaks.'],
    ['Principal', 'm1', 'We should also use both sides of every sheet of paper and plant twenty young trees in the school yard on Thursday.'],
    ['Principal', 'm1', 'If everyone takes small steps, we can reduce waste and protect our planet.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and fill in each blank with ONE word.',
    items: [
      { prompt: '1. The school is joining the Eco-Friendly __________ Project.', answer: 'Schools', points: 10 },
      { prompt: '2. Students must turn off lights during __________.', answer: 'breaks', points: 10 },
      { prompt: '3. They should use both sides of every sheet of __________.', answer: 'paper', points: 10 },
      { prompt: '4. They will plant __________ young trees.', answer: 'twenty', points: 10 },
      { prompt: '5. Tree planting is on __________.', answer: 'Thursday', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Smart boards should stay on during breaks.', answer: 'F', points: 10 },
      { prompt: '2. The trees will be planted in the school yard.', answer: 'T', points: 10 },
      { prompt: '3. The project aims to reduce waste.', answer: 'T', points: 10 },
      { prompt: '4. The announcement is made by the principal.', answer: 'T', points: 10 },
      { prompt: '5. Small steps cannot help the planet.', answer: 'F', points: 10 }
    ]
  }),

  mk('g7-t2-s4', 7, 2, 4, 'Planets', 'Our Solar System', 'E7.10.L1', '-4%', [
    ['Guide', 'f2', 'Welcome to the Planetarium! Let’s compare three planets in our solar system.'],
    ['Guide', 'f2', 'Mercury is the closest planet to the Sun and the smallest one.'],
    ['Guide', 'f2', 'Jupiter is much larger than Earth. In fact, it is the largest planet in our solar system.'],
    ['Guide', 'f2', 'Mars is known as the Red Planet. Scientists sent rovers to Mars to search for signs of ancient water.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The speaker is a guide at a (Planetarium / Library).', answer: 'Planetarium', points: 10 },
      { prompt: '2. (Mercury / Mars) is the closest planet to the Sun.', answer: 'Mercury', points: 10 },
      { prompt: '3. (Jupiter / Earth) is the largest planet.', answer: 'Jupiter', points: 10 },
      { prompt: '4. Mars is called the (Red / Blue) Planet.', answer: 'Red', points: 10 },
      { prompt: '5. Rovers on Mars look for signs of ancient (water / forests).', answer: 'water', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Mercury is the smallest planet in the solar system.', answer: 'T', points: 10 },
      { prompt: '2. Earth is larger than Jupiter.', answer: 'F', points: 10 },
      { prompt: '3. Scientists sent rovers to Mars.', answer: 'T', points: 10 },
      { prompt: '4. The guide talks about three planets.', answer: 'T', points: 10 },
      { prompt: '5. Jupiter is closer to the Sun than Mercury.', answer: 'F', points: 10 }
    ]
  }),

  // ===================== GRADE 8 — TERM 1 (4 SETS) =====================
  mk('g8-t1-s1', 8, 1, 1, 'Friendship', 'Weekend Book Fair', 'E8.1.L1', '-4%', [
    ['Berke', 'm1', 'Hi, Lara! There is a youth book fair at the cultural centre on Sunday. Would you like to come with me?'],
    ['Lara', 'f1', 'I would love to, Berke, because I enjoy meeting authors. What time does it start?'],
    ['Berke', 'm1', 'It opens at ten thirty. I am going to pick up my cousin first, so we can meet at the entrance at eleven.'],
    ['Lara', 'f1', 'Sounds great! Should we invite Tuna too?'],
    ['Berke', 'm1', 'I asked him yesterday, but he has to visit his grandparents in Bursa this weekend.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Berke invites Lara to a (book fair / concert).', answer: 'book fair', points: 10 },
      { prompt: '2. The event is at the (cultural centre / stadium) on Sunday.', answer: 'cultural centre', points: 10 },
      { prompt: '3. The fair opens at (10:30 / 11:30).', answer: '10:30', points: 10 },
      { prompt: '4. Berke and Lara will meet at the entrance at (eleven / ten).', answer: 'eleven', points: 10 },
      { prompt: '5. Tuna cannot join because he is visiting his grandparents in (Bursa / Izmir).', answer: 'Bursa', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Lara refuses Berke’s invitation.', answer: 'F', points: 10 },
      { prompt: '2. Lara enjoys meeting authors.', answer: 'T', points: 10 },
      { prompt: '3. Berke is going to pick up his cousin first.', answer: 'T', points: 10 },
      { prompt: '4. Tuna is coming to the book fair with them.', answer: 'F', points: 10 },
      { prompt: '5. Berke asked Tuna yesterday.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t1-s2', 8, 1, 2, 'Teen Life', 'Free-Time Routines', 'E8.2.L1', '-4%', [
    ['Interviewer', 'f2', 'Hi, Ethan! What do you usually do in your free time?'],
    ['Ethan', 'm2', 'I am really fond of music, so I practise the guitar for forty minutes every evening.'],
    ['Interviewer', 'f2', 'What kind of music do you prefer?'],
    ['Ethan', 'm2', 'I prefer acoustic and folk music because I find them relaxing. I can’t stand loud heavy metal.'],
    ['Interviewer', 'f2', 'What about weekends?'],
    ['Ethan', 'm2', 'On Saturday mornings I go cycling with my club, and on Sunday afternoons I read detective novels.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each blank with ONE word.',
    items: [
      { prompt: '1. Ethan practises the __________ every evening.', answer: 'guitar', points: 10 },
      { prompt: '2. He practises for __________ minutes a day.', answer: 'forty', points: 10 },
      { prompt: '3. He finds acoustic and folk music __________.', answer: 'relaxing', points: 10 },
      { prompt: '4. On Saturday mornings, he goes __________.', answer: 'cycling', points: 10 },
      { prompt: '5. On Sunday afternoons, he reads __________ novels.', answer: 'detective', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Ethan is fond of music.', answer: 'T', points: 10 },
      { prompt: '2. He loves listening to heavy metal.', answer: 'F', points: 10 },
      { prompt: '3. He cycles alone every Saturday.', answer: 'F', points: 10 },
      { prompt: '4. He reads novels on Sunday afternoons.', answer: 'T', points: 10 },
      { prompt: '5. He practises his instrument in the evenings.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t1-s3', 8, 1, 3, 'In the Kitchen', 'Quick Pasta Sauce', 'E8.3.L1', '-4%', [
    ['Chef', 'f1', 'Hello, everyone! Today we are making a fresh tomato pasta sauce in fifteen minutes.'],
    ['Chef', 'f1', 'First, heat two tablespoons of olive oil in a large pan.'],
    ['Chef', 'f1', 'Second, chop one onion and two cloves of garlic, and fry them gently for three minutes.'],
    ['Chef', 'f1', 'Next, add four grated tomatoes, a pinch of salt and some fresh basil.'],
    ['Chef', 'f1', 'Simmer the sauce for ten minutes, then pour it over boiled pasta and serve warm.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen to the recipe and circle the correct option.',
    items: [
      { prompt: '1. The sauce takes (fifteen / fifty) minutes to make.', answer: 'fifteen', points: 10 },
      { prompt: '2. First, heat two tablespoons of (olive oil / butter).', answer: 'olive oil', points: 10 },
      { prompt: '3. Fry the onion and garlic for (three / ten) minutes.', answer: 'three', points: 10 },
      { prompt: '4. Add four (grated / baked) tomatoes and fresh basil.', answer: 'grated', points: 10 },
      { prompt: '5. Simmer the sauce for (ten / twenty) minutes.', answer: 'ten', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. You need a large pan for this recipe.', answer: 'T', points: 10 },
      { prompt: '2. The recipe uses three onions.', answer: 'F', points: 10 },
      { prompt: '3. You should add a pinch of salt.', answer: 'T', points: 10 },
      { prompt: '4. The sauce is served cold with bread.', answer: 'F', points: 10 },
      { prompt: '5. You pour the sauce over boiled pasta.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t1-s4', 8, 1, 4, 'On the Phone', 'Dental Appointment', 'E8.4.L1', '-4%', [
    ['Receptionist', 'f2', 'Good morning, Bright Smile Dental Clinic. How may I help you?'],
    ['Daniel', 'm2', 'Hello! This is Daniel Kaya. May I speak to Dr Aksoy, please?'],
    ['Receptionist', 'f2', 'I am afraid she is with a patient at the moment. Would you like to leave a message?'],
    ['Daniel', 'm2', 'No, thanks. I would like to book a check-up for three p.m. next Wednesday.'],
    ['Receptionist', 'f2', 'Hold on a moment, please. I am sorry, she is booked at three. Can you come at eleven thirty that morning?'],
    ['Daniel', 'm2', 'Yes, eleven thirty works for me. Thank you very much!']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen to the phone conversation and circle the correct option.',
    items: [
      { prompt: '1. Daniel calls a (dental clinic / travel agency).', answer: 'dental clinic', points: 10 },
      { prompt: '2. Dr Aksoy is (with a patient / on holiday) right now.', answer: 'with a patient', points: 10 },
      { prompt: '3. Daniel wants to book a (check-up / class).', answer: 'check-up', points: 10 },
      { prompt: '4. He first asks for (3:00 p.m. / 1:00 p.m.) next Wednesday.', answer: '3:00 p.m.', points: 10 },
      { prompt: '5. His final appointment is at (11:30 / 10:30).', answer: '11:30', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Daniel leaves a message for Dr Aksoy.', answer: 'F', points: 10 },
      { prompt: '2. The receptionist asks Daniel to hold on.', answer: 'T', points: 10 },
      { prompt: '3. Dr Aksoy is free at three p.m. on Wednesday.', answer: 'F', points: 10 },
      { prompt: '4. Daniel accepts the morning appointment.', answer: 'T', points: 10 },
      { prompt: '5. The appointment is for next Wednesday.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 8 — TERM 2 (4 SETS) =====================
  mk('g8-t2-s1', 8, 2, 1, 'The Internet', 'Safe Online Habits', 'E8.5.L1', '-4%', [
    ['Teacher', 'f1', 'Before we start our online research task, let’s check our internet safety rules.'],
    ['Emre', 'm1', 'Should we share our school email on public forums?'],
    ['Teacher', 'f1', 'Never! Keep your personal details private and use a strong password with letters and numbers.'],
    ['Emre', 'm1', 'What if we get an attachment from an unknown sender?'],
    ['Teacher', 'f1', 'Do not click or download unknown files. Always check reliable educational websites for your homework.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The class is starting an online __________ task.', answer: 'research', points: 10 },
      { prompt: '2. Students must keep personal details __________.', answer: 'private', points: 10 },
      { prompt: '3. A strong password uses letters and __________.', answer: 'numbers', points: 10 },
      { prompt: '4. Never download unknown __________.', answer: 'files', points: 10 },
      { prompt: '5. Use reliable __________ websites for homework.', answer: 'educational', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. It is safe to post your email on public forums.', answer: 'F', points: 10 },
      { prompt: '2. Students should open attachments from strangers.', answer: 'F', points: 10 },
      { prompt: '3. The teacher recommends strong passwords.', answer: 'T', points: 10 },
      { prompt: '4. Emre asks two safety questions.', answer: 'T', points: 10 },
      { prompt: '5. Reliable websites are useful for homework.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t2-s2', 8, 2, 2, 'Adventures', 'Outdoor Sports Camp', 'E8.6.L1', '-4%', [
    ['Instructor', 'm2', 'Welcome to Pine Valley Camp! Here are our two main weekend adventures.'],
    ['Instructor', 'm2', 'On Saturday, we offer kayaking on the lake. You must wear a life jacket and a helmet. It is exciting and safe for beginners.'],
    ['Instructor', 'm2', 'On Sunday, experienced campers can try rock climbing on the east cliff, while beginners can join a forest trekking tour.'],
    ['Instructor', 'm2', 'Personally, I think kayaking is more enjoyable than climbing because the lake view is unforgettable.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Saturday’s activity is (kayaking / caving) on the lake.', answer: 'kayaking', points: 10 },
      { prompt: '2. Campers must wear a life jacket and a (helmet / scarf).', answer: 'helmet', points: 10 },
      { prompt: '3. Experienced campers can try rock climbing on (Sunday / Friday).', answer: 'Sunday', points: 10 },
      { prompt: '4. Beginners on Sunday can join a forest (trekking / skiing) tour.', answer: 'trekking', points: 10 },
      { prompt: '5. The instructor prefers (kayaking / climbing).', answer: 'kayaking', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Kayaking is safe for beginners.', answer: 'T', points: 10 },
      { prompt: '2. Rock climbing takes place on the west cliff.', answer: 'F', points: 10 },
      { prompt: '3. Beginners must do rock climbing on Sunday.', answer: 'F', points: 10 },
      { prompt: '4. The instructor loves the lake view.', answer: 'T', points: 10 },
      { prompt: '5. The camp is called Pine Valley Camp.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t2-s3', 8, 2, 3, 'Tourism', 'Visiting Cappadocia', 'E8.7.L1', '-4%', [
    ['Defne', 'f2', 'Have you ever been to Cappadocia, Oliver?'],
    ['Oliver', 'm1', 'Yes! I visited Cappadocia with my family last spring. It was truly breathtaking.'],
    ['Defne', 'f2', 'Where did you stay and what did you see?'],
    ['Oliver', 'm1', 'We stayed in a small stone hotel in Göreme. We explored underground cities and watched hot-air balloons at sunrise.'],
    ['Defne', 'f2', 'Did you try any local food?'],
    ['Oliver', 'm1', 'Of course! We tasted pottery kebab and bought hand-painted ceramic bowls as souvenirs.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Oliver visited Cappadocia last __________.', answer: 'spring', points: 10 },
      { prompt: '2. They stayed in a small __________ hotel in Göreme.', answer: 'stone', points: 10 },
      { prompt: '3. They watched hot-air balloons at __________.', answer: 'sunrise', points: 10 },
      { prompt: '4. They tasted pottery __________.', answer: 'kebab', points: 10 },
      { prompt: '5. They bought ceramic __________ as souvenirs.', answer: 'bowls', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Oliver has never been to Cappadocia.', answer: 'F', points: 10 },
      { prompt: '2. He travelled there with his family.', answer: 'T', points: 10 },
      { prompt: '3. They explored underground cities.', answer: 'T', points: 10 },
      { prompt: '4. Oliver thought the trip was boring.', answer: 'F', points: 10 },
      { prompt: '5. The ceramic bowls were hand-painted.', answer: 'T', points: 10 }
    ]
  }),

  mk('g8-t2-s4', 8, 2, 4, 'Chores & Science', 'Sharing Responsibilities', 'E8.8.L1', '-4%', [
    ['Selma', 'f1', 'In our house, everyone shares the chores so nobody feels tired.'],
    ['Selma', 'f1', 'My responsibility is setting the table and loading the dishwasher after dinner.'],
    ['Selma', 'f1', 'My brother takes out the rubbish and waters the balcony plants every evening.'],
    ['Selma', 'f1', 'On Saturdays, my parents do the grocery shopping and vacuum the carpets while we tidy our rooms.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Selma loads the (dishwasher / washing machine) after dinner.', answer: 'dishwasher', points: 10 },
      { prompt: '2. She is also responsible for (setting / painting) the table.', answer: 'setting', points: 10 },
      { prompt: '3. Her brother waters the (balcony / kitchen) plants.', answer: 'balcony', points: 10 },
      { prompt: '4. Her parents do the grocery shopping on (Saturdays / Mondays).', answer: 'Saturdays', points: 10 },
      { prompt: '5. Selma and her brother tidy their (rooms / garage).', answer: 'rooms', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Only Selma’s parents do the chores.', answer: 'F', points: 10 },
      { prompt: '2. Her brother takes out the rubbish.', answer: 'T', points: 10 },
      { prompt: '3. Her parents vacuum the carpets on Saturdays.', answer: 'T', points: 10 },
      { prompt: '4. Sharing chores helps prevent tiredness.', answer: 'T', points: 10 },
      { prompt: '5. Selma cooks dinner every night.', answer: 'F', points: 10 }
    ]
  }),

  // ===================== GRADE 9 — TERM 1 (4 SETS) =====================
  mk('g9-t1-s1', 9, 1, 1, 'School Life', 'Exchange Student Orientation', 'ENG.9.1.L1', '0%', [
    ['Coordinator', 'f1', 'Welcome to Anadolu High School! Let me explain how our first orientation week works.'],
    ['Coordinator', 'f1', 'Every morning starts at eight thirty. New exchange students receive a buddy who shows them the labs and library.'],
    ['Marco', 'm2', 'Where do we sign up for clubs like robotics or debate?'],
    ['Coordinator', 'f1', 'The club fair takes place in the main courtyard on Thursday during lunch break. You can join up to two clubs.'],
    ['Marco', 'm2', 'Great! I will definitely sign up for the school podcast team.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Classes start at eight __________ every morning.', answer: 'thirty', points: 10 },
      { prompt: '2. Each exchange student gets a __________ to help them.', answer: 'buddy', points: 10 },
      { prompt: '3. The club fair is in the main __________.', answer: 'courtyard', points: 10 },
      { prompt: '4. Students can join up to __________ clubs.', answer: 'two', points: 10 },
      { prompt: '5. Marco wants to join the school __________ team.', answer: 'podcast', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Marco is a new exchange student.', answer: 'T', points: 10 },
      { prompt: '2. The club fair is held on Monday evening.', answer: 'F', points: 10 },
      { prompt: '3. Buddies show new students the labs and library.', answer: 'T', points: 10 },
      { prompt: '4. Students are allowed to join five clubs.', answer: 'F', points: 10 },
      { prompt: '5. The club fair happens during lunch break.', answer: 'T', points: 10 }
    ]
  }),

  mk('g9-t1-s2', 9, 1, 2, 'Classroom & Learning', 'Smart Study Techniques', 'ENG.9.2.L1', '0%', [
    ['Elif', 'f2', 'You always seem calm before exams, Liam. What is your secret?'],
    ['Liam', 'm1', 'I stopped rereading whole chapters the night before. Instead, I use twenty-five-minute focus blocks with five-minute breaks.'],
    ['Elif', 'f2', 'Does that really improve memory?'],
    ['Liam', 'm1', 'Definitely! After each block, I close the book and write three key questions to test myself.'],
    ['Elif', 'f2', 'I will try self-testing for our biology exam next week.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Liam uses (25-minute / 60-minute) focus blocks.', answer: '25-minute', points: 10 },
      { prompt: '2. Each break lasts (five / fifteen) minutes.', answer: 'five', points: 10 },
      { prompt: '3. After each block, he writes (three / ten) key questions.', answer: 'three', points: 10 },
      { prompt: '4. He stopped (rereading / skipping) whole chapters the night before.', answer: 'rereading', points: 10 },
      { prompt: '5. Elif will try this method for her (biology / geography) exam.', answer: 'biology', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Liam feels nervous before every exam.', answer: 'F', points: 10 },
      { prompt: '2. Liam tests himself with his book closed.', answer: 'T', points: 10 },
      { prompt: '3. Liam thinks self-testing improves memory.', answer: 'T', points: 10 },
      { prompt: '4. Elif rejects Liam’s advice.', answer: 'F', points: 10 },
      { prompt: '5. Elif has an exam next week.', answer: 'T', points: 10 }
    ]
  }),

  mk('g9-t1-s3', 9, 1, 3, 'Personal Life & Hobbies', 'Youth Photography Club', 'ENG.9.3.L1', '0%', [
    ['Host', 'm2', 'Today we are interviewing Deniz, winner of the National Youth Photography Contest.'],
    ['Deniz', 'f1', 'Thanks for having me! I started taking photos three years ago with my father’s old camera.'],
    ['Host', 'm2', 'What was the subject of your winning photograph?'],
    ['Deniz', 'f1', 'It showed early morning fishermen by the Bosphorus in soft golden mist. I waited for two hours to catch the right light.'],
    ['Host', 'm2', 'What advice would you give beginners?'],
    ['Deniz', 'f1', 'Notice everyday details around you—you do not need expensive equipment to tell a great story.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Deniz won a national youth __________ contest.', answer: 'photography', points: 10 },
      { prompt: '2. She started three years ago with her father’s old __________.', answer: 'camera', points: 10 },
      { prompt: '3. Her photo showed early morning __________ by the Bosphorus.', answer: 'fishermen', points: 10 },
      { prompt: '4. She waited for __________ hours for the right light.', answer: 'two', points: 10 },
      { prompt: '5. Beginners do not need __________ equipment.', answer: 'expensive', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Deniz took her winning photo at midnight.', answer: 'F', points: 10 },
      { prompt: '2. There was golden mist in the photograph.', answer: 'T', points: 10 },
      { prompt: '3. Deniz has been a photographer for ten years.', answer: 'F', points: 10 },
      { prompt: '4. She encourages beginners to notice everyday details.', answer: 'T', points: 10 },
      { prompt: '5. She believes only costly gear creates good stories.', answer: 'F', points: 10 }
    ]
  }),

  mk('g9-t1-s4', 9, 1, 4, 'Family & Daily Life', 'Weekend Volunteering', 'ENG.9.4.L1', '0%', [
    ['Sarp', 'm1', 'What did your family do over the weekend, Maya?'],
    ['Maya', 'f2', 'We volunteered at the local animal shelter on Saturday morning.'],
    ['Sarp', 'm1', 'What kind of tasks did you do there?'],
    ['Maya', 'f2', 'My dad repaired two wooden kennels, my mum organised donated blankets, and I walked three friendly dogs.'],
    ['Sarp', 'm1', 'Can high school students volunteer regularly?'],
    ['Maya', 'f2', 'Yes! They welcome volunteers aged fourteen and over every weekend.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Maya’s family volunteered at an (animal shelter / art gallery).', answer: 'animal shelter', points: 10 },
      { prompt: '2. They went on (Saturday / Sunday) morning.', answer: 'Saturday', points: 10 },
      { prompt: '3. Her dad repaired two wooden (kennels / benches).', answer: 'kennels', points: 10 },
      { prompt: '4. Her mum organised donated (blankets / books).', answer: 'blankets', points: 10 },
      { prompt: '5. Volunteers must be aged (fourteen / eighteen) and over.', answer: 'fourteen', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Maya walked three dogs at the shelter.', answer: 'T', points: 10 },
      { prompt: '2. Only Maya went to the shelter.', answer: 'F', points: 10 },
      { prompt: '3. High school students are welcome on weekends.', answer: 'T', points: 10 },
      { prompt: '4. Her dad organised the blankets.', answer: 'F', points: 10 },
      { prompt: '5. Sarp shows interest in volunteering.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 9 — TERM 2 (4 SETS) =====================
  mk('g9-t2-s1', 9, 2, 1, 'City & Travel', 'Train Station Announcement', 'ENG.9.5.L1', '0%', [
    ['Announcer', 'f1', 'Attention, passengers! The high-speed train to Eskişehir and Ankara will depart from Platform four at eleven fifteen.'],
    ['Announcer', 'f1', 'Please note that boarding begins fifteen minutes before departure. Keep your digital ticket and ID card ready.'],
    ['Announcer', 'f1', 'Passengers needing assistance may contact the information desk near the north entrance.'],
    ['Announcer', 'f1', 'The café car is located in Coach three. We wish you a pleasant journey.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen to the announcement and fill in each blank with ONE word.',
    items: [
      { prompt: '1. The train goes to Eskişehir and __________.', answer: 'Ankara', points: 10 },
      { prompt: '2. It departs from Platform __________.', answer: 'four', points: 10 },
      { prompt: '3. Boarding begins __________ minutes before departure.', answer: 'fifteen', points: 10 },
      { prompt: '4. The information desk is near the __________ entrance.', answer: 'north', points: 10 },
      { prompt: '5. The café car is in Coach __________.', answer: 'three', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The train departs at 11:15.', answer: 'T', points: 10 },
      { prompt: '2. Passengers do not need an ID card.', answer: 'F', points: 10 },
      { prompt: '3. It is a high-speed train.', answer: 'T', points: 10 },
      { prompt: '4. There is no café car on the train.', answer: 'F', points: 10 },
      { prompt: '5. Assistance is available at the information desk.', answer: 'T', points: 10 }
    ]
  }),

  mk('g9-t2-s2', 9, 2, 2, 'World Heritage', 'Ancient Ephesus', 'ENG.9.6.L1', '0%', [
    ['Guide', 'm1', 'Welcome to Ephesus, one of the best-preserved ancient cities in the Mediterranean!'],
    ['Guide', 'm1', 'Ahead of us stands the Library of Celsus, built in the second century to hold around twelve thousand scrolls.'],
    ['Visitor', 'f2', 'How many people could sit in the Great Theatre?'],
    ['Guide', 'm1', 'The Great Theatre held about twenty-five thousand spectators for plays, music and public meetings.'],
    ['Guide', 'm1', 'Please stay on the marble paths and do not touch the carved columns so we can preserve them for future generations.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The Library of Celsus was built in the (second / fifth) century.', answer: 'second', points: 10 },
      { prompt: '2. It held around (12,000 / 2,000) scrolls.', answer: '12,000', points: 10 },
      { prompt: '3. The Great Theatre held about (25,000 / 5,000) spectators.', answer: '25,000', points: 10 },
      { prompt: '4. Visitors should stay on the (marble / wooden) paths.', answer: 'marble', points: 10 },
      { prompt: '5. Visitors must not touch the carved (columns / tickets).', answer: 'columns', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Ephesus is located in the Mediterranean region.', answer: 'T', points: 10 },
      { prompt: '2. The theatre was used only for sports.', answer: 'F', points: 10 },
      { prompt: '3. Public meetings were held in the Great Theatre.', answer: 'T', points: 10 },
      { prompt: '4. The guide asks visitors to help preserve the site.', answer: 'T', points: 10 },
      { prompt: '5. Visitors are encouraged to climb the columns.', answer: 'F', points: 10 }
    ]
  }),

  mk('g9-t2-s3', 9, 2, 3, 'Health & Nature', 'Digital Detox Challenge', 'ENG.9.7.L1', '0%', [
    ['Ece', 'f1', 'Our class tried a seven-day screen-free evening challenge last week.'],
    ['Kaan', 'm2', 'How did it work? Did you turn off your phones completely?'],
    ['Ece', 'f1', 'Yes, after eight p.m. we left our phones in the living room. The first two nights felt strange, but by day four I slept much deeper.'],
    ['Kaan', 'm2', 'What did you do instead of scrolling?'],
    ['Ece', 'f1', 'I played board games with my brother and finished a novel I started two months ago!']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The challenge lasted for __________ days.', answer: 'seven', points: 10 },
      { prompt: '2. Students left their phones in the __________ room after 8 p.m.', answer: 'living', points: 10 },
      { prompt: '3. By day __________, Ece slept much deeper.', answer: 'four', points: 10 },
      { prompt: '4. She played __________ games with her brother.', answer: 'board', points: 10 },
      { prompt: '5. She finally finished reading a __________.', answer: 'novel', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The first two nights felt easy right away.', answer: 'F', points: 10 },
      { prompt: '2. Ece kept her phone under her pillow.', answer: 'F', points: 10 },
      { prompt: '3. Her sleep quality improved during the challenge.', answer: 'T', points: 10 },
      { prompt: '4. She started the novel two months earlier.', answer: 'T', points: 10 },
      { prompt: '5. The challenge only lasted one evening.', answer: 'F', points: 10 }
    ]
  }),

  mk('g9-t2-s4', 9, 2, 4, 'Future & Innovation', 'Smart City Bikes', 'ENG.9.8.L1', '0%', [
    ['Reporter', 'f2', 'Izmir has just expanded its public bike-sharing network with five hundred new electric bicycles.'],
    ['Official', 'm1', 'That’s right. Students and residents can unlock a bike using their city transport card at over sixty stations.'],
    ['Reporter', 'f2', 'How much does a short ride cost?'],
    ['Official', 'm1', 'The first thirty minutes are free for students. Our goal is to cut traffic and lower carbon emissions across the city.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The city added (500 / 50) new electric bicycles.', answer: '500', points: 10 },
      { prompt: '2. Users unlock bikes with their city (transport / credit) card.', answer: 'transport', points: 10 },
      { prompt: '3. There are over (sixty / sixteen) bike stations.', answer: 'sixty', points: 10 },
      { prompt: '4. The first (thirty / ten) minutes are free for students.', answer: 'thirty', points: 10 },
      { prompt: '5. The project aims to lower carbon (emissions / prices).', answer: 'emissions', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The new bicycles are electric.', answer: 'T', points: 10 },
      { prompt: '2. Only tourists can use the bike network.', answer: 'F', points: 10 },
      { prompt: '3. Students pay extra for the first half hour.', answer: 'F', points: 10 },
      { prompt: '4. Reducing traffic is one of the goals.', answer: 'T', points: 10 },
      { prompt: '5. The report is about Izmir.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 10 — TERM 1 (4 SETS) =====================
  mk('g10-t1-s1', 10, 1, 1, 'School & Future Plans', 'Career Fair Podcast', 'E10.1.L1', '0%', [
    ['Host', 'f1', 'Welcome back to Campus Voices! Next Tuesday, our high school is hosting its annual Career Fair in the main hall.'],
    ['Guest', 'm1', 'We have invited fourteen professionals, including software engineers, chefs, pilots and environmental scientists.'],
    ['Host', 'f1', 'How should tenth-grade students prepare?'],
    ['Guest', 'm1', 'Bring a notebook with two thoughtful questions about daily work routines and required university degrees.'],
    ['Host', 'f1', 'Registration closes on Friday at four p.m. on the school portal.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The Career Fair is next __________ in the main hall.', answer: 'Tuesday', points: 10 },
      { prompt: '2. The school invited __________ professionals.', answer: 'fourteen', points: 10 },
      { prompt: '3. Students should bring a __________ with two questions.', answer: 'notebook', points: 10 },
      { prompt: '4. Questions can focus on work routines and university __________.', answer: 'degrees', points: 10 },
      { prompt: '5. Registration closes on __________ at 4 p.m.', answer: 'Friday', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The podcast is called Campus Voices.', answer: 'T', points: 10 },
      { prompt: '2. Only software engineers are invited.', answer: 'F', points: 10 },
      { prompt: '3. Students register through the school portal.', answer: 'T', points: 10 },
      { prompt: '4. The fair happens once a year.', answer: 'T', points: 10 },
      { prompt: '5. Students do not need to prepare any questions.', answer: 'F', points: 10 }
    ]
  }),

  mk('g10-t1-s2', 10, 1, 2, 'Legendary Figures', 'A Pioneering Aviator', 'E10.3.L1', '0%', [
    ['Narrator', 'm2', 'In the early twentieth century, aviation was a daring new frontier.'],
    ['Narrator', 'm2', 'Sabiha Gökçen became one of the world’s first female combat pilots after training in Türkiye and abroad.'],
    ['Narrator', 'm2', 'During her remarkable career, she flew twenty-two different types of aircraft and logged over eight thousand flight hours.'],
    ['Narrator', 'm2', 'Today, an international airport in Istanbul carries her name, inspiring young people to pursue ambitious goals.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Aviation was a new frontier in the early (twentieth / nineteenth) century.', answer: 'twentieth', points: 10 },
      { prompt: '2. Sabiha Gökçen flew (22 / 12) different types of aircraft.', answer: '22', points: 10 },
      { prompt: '3. She logged over (8,000 / 800) flight hours.', answer: '8,000', points: 10 },
      { prompt: '4. An international (airport / museum) in Istanbul carries her name.', answer: 'airport', points: 10 },
      { prompt: '5. Her story inspires young people to pursue (ambitious / easy) goals.', answer: 'ambitious', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Sabiha Gökçen trained only inside one small town.', answer: 'F', points: 10 },
      { prompt: '2. She was one of the world’s first female combat pilots.', answer: 'T', points: 10 },
      { prompt: '3. She flew only one model of aircraft.', answer: 'F', points: 10 },
      { prompt: '4. An airport in Istanbul is named after her.', answer: 'T', points: 10 },
      { prompt: '5. She had more than eight thousand flight hours.', answer: 'T', points: 10 }
    ]
  }),

  mk('g10-t1-s3', 10, 1, 3, 'Traditions', 'Changing Neighbourhoods', 'E10.4.L1', '0%', [
    ['Grandpa', 'm1', 'When I was your age, we used to play street games until sunset and buy warm bread from the corner oven.'],
    ['Yaren', 'f2', 'Did people have smartphones or supermarkets back then?'],
    ['Grandpa', 'm1', 'No! We used to visit the weekly open-air market for fresh vegetables and write letters to relatives in other cities.'],
    ['Yaren', 'f2', 'Life sounds slower, though technology today helps us stay in touch instantly.'],
    ['Grandpa', 'm1', 'True! The best approach is keeping strong family traditions while enjoying modern tools wisely.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Grandpa used to play street games until __________.', answer: 'sunset', points: 10 },
      { prompt: '2. They bought warm __________ from the corner oven.', answer: 'bread', points: 10 },
      { prompt: '3. Families bought fresh vegetables at the open-air __________.', answer: 'market', points: 10 },
      { prompt: '4. People wrote __________ to relatives in other cities.', answer: 'letters', points: 10 },
      { prompt: '5. Grandpa advises using modern tools __________.', answer: 'wisely', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Grandpa had a smartphone as a teenager.', answer: 'F', points: 10 },
      { prompt: '2. Yaren thinks technology helps people stay in touch quickly.', answer: 'T', points: 10 },
      { prompt: '3. Grandpa hates all modern technology.', answer: 'F', points: 10 },
      { prompt: '4. The open-air market was held weekly.', answer: 'T', points: 10 },
      { prompt: '5. Grandpa values keeping family traditions.', answer: 'T', points: 10 }
    ]
  }),

  mk('g10-t1-s4', 10, 1, 4, 'Travel', 'Airport Check-In', 'E10.5.L1', '0%', [
    ['Agent', 'f1', 'Good morning! May I see your passport and booking reference, please?'],
    ['Kerem', 'm2', 'Here you are. I am flying to Vienna on the noon flight.'],
    ['Agent', 'f1', 'Thank you. Would you prefer a window seat or an aisle seat?'],
    ['Kerem', 'm2', 'A window seat, please. Also, is my backpack small enough for cabin baggage?'],
    ['Agent', 'f1', 'Yes, it weighs six kilos, which is under the eight-kilo limit. Your gate is B12, and boarding starts at eleven twenty.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Kerem is flying to (Vienna / Rome).', answer: 'Vienna', points: 10 },
      { prompt: '2. He requests a (window / aisle) seat.', answer: 'window', points: 10 },
      { prompt: '3. His backpack weighs (six / ten) kilos.', answer: 'six', points: 10 },
      { prompt: '4. The cabin baggage limit is (eight / twelve) kilos.', answer: 'eight', points: 10 },
      { prompt: '5. Boarding starts at (11:20 / 12:20) at Gate B12.', answer: '11:20', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The flight departs at noon.', answer: 'T', points: 10 },
      { prompt: '2. Kerem’s backpack is too heavy for the cabin.', answer: 'F', points: 10 },
      { prompt: '3. The agent asks for his passport.', answer: 'T', points: 10 },
      { prompt: '4. His departure gate is B12.', answer: 'T', points: 10 },
      { prompt: '5. Kerem wants to sit in the middle seat.', answer: 'F', points: 10 }
    ]
  }),

  // ===================== GRADE 10 — TERM 2 (4 SETS) =====================
  mk('g10-t2-s1', 10, 2, 1, 'Helpful Tips', 'Managing Exam Stress', 'E10.6.L1', '0%', [
    ['Counsellor', 'f2', 'If you feel overwhelmed before finals, you should start with a realistic weekly checklist.'],
    ['Counsellor', 'f2', 'Never sacrifice sleep for last-minute cramming; eight hours of rest helps your brain store information.'],
    ['Counsellor', 'f2', 'When you feel anxious, step outside for a ten-minute walk or take slow, deep breaths.'],
    ['Counsellor', 'f2', 'Finally, talk to a teacher or friend if a topic seems unclear instead of worrying alone.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Start with a realistic weekly __________.', answer: 'checklist', points: 10 },
      { prompt: '2. Never sacrifice __________ for cramming.', answer: 'sleep', points: 10 },
      { prompt: '3. Getting __________ hours of rest helps memory.', answer: 'eight', points: 10 },
      { prompt: '4. Take a ten-minute __________ when feeling anxious.', answer: 'walk', points: 10 },
      { prompt: '5. Ask a __________ or friend if a topic is unclear.', answer: 'teacher', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Last-minute cramming is recommended.', answer: 'F', points: 10 },
      { prompt: '2. Sleep helps the brain store information.', answer: 'T', points: 10 },
      { prompt: '3. Slow breathing can reduce anxiety.', answer: 'T', points: 10 },
      { prompt: '4. Students should worry alone about hard topics.', answer: 'F', points: 10 },
      { prompt: '5. The speaker is a school counsellor.', answer: 'T', points: 10 }
    ]
  }),

  mk('g10-t2-s2', 10, 2, 2, 'Food & Festivals', 'Harvest Festival', 'E10.7.L1', '0%', [
    ['Reporter', 'm1', 'Every October, the town of Urla celebrates its traditional Harvest Festival for three lively days.'],
    ['Reporter', 'm1', 'Local farmers set up wooden stalls along the square to display organic olives, figs and handmade jams.'],
    ['Reporter', 'm1', 'In the evening, folk musicians perform in the open air while families share warm flatbread cooked on stone ovens.'],
    ['Reporter', 'm1', 'Admission is completely free, and proceeds from craft workshops support the village library.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The Harvest Festival is celebrated every (October / March).', answer: 'October', points: 10 },
      { prompt: '2. The festival lasts for (three / seven) days.', answer: 'three', points: 10 },
      { prompt: '3. Farmers display olives, figs and handmade (jams / shoes).', answer: 'jams', points: 10 },
      { prompt: '4. Flatbread is cooked on (stone / electric) ovens.', answer: 'stone', points: 10 },
      { prompt: '5. Craft workshop proceeds support the village (library / stadium).', answer: 'library', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The festival takes place in Urla.', answer: 'T', points: 10 },
      { prompt: '2. Visitors must buy expensive tickets to enter.', answer: 'F', points: 10 },
      { prompt: '3. Folk musicians perform in the evening.', answer: 'T', points: 10 },
      { prompt: '4. Only imported food is sold at the stalls.', answer: 'F', points: 10 },
      { prompt: '5. Admission to the festival is free.', answer: 'T', points: 10 }
    ]
  }),

  mk('g10-t2-s3', 10, 2, 3, 'Digital Era', 'Spotting Misinformation', 'E10.8.L1', '0%', [
    ['Host', 'f1', 'How can teenagers tell if a viral news post is reliable, Professor Kaya?'],
    ['Professor', 'm2', 'First, check the author and the publication date. Old photos are often recycled with misleading headlines.'],
    ['Host', 'f1', 'What is the second step?'],
    ['Professor', 'm2', 'Compare the claim across at least two trusted news outlets before sharing it with friends.'],
    ['Host', 'f1', 'So pausing for thirty seconds can stop false rumours from spreading!']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. First, check the __________ and publication date.', answer: 'author', points: 10 },
      { prompt: '2. Old photos are often recycled with misleading __________.', answer: 'headlines', points: 10 },
      { prompt: '3. Compare claims across at least __________ trusted outlets.', answer: 'two', points: 10 },
      { prompt: '4. Check facts before __________ a post with friends.', answer: 'sharing', points: 10 },
      { prompt: '5. Pausing for __________ seconds stops false rumours.', answer: 'thirty', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Viral posts are always accurate.', answer: 'F', points: 10 },
      { prompt: '2. Checking the date helps spot recycled stories.', answer: 'T', points: 10 },
      { prompt: '3. Professor Kaya advises cross-checking trusted outlets.', answer: 'T', points: 10 },
      { prompt: '4. Sharing immediately is the best habit.', answer: 'F', points: 10 },
      { prompt: '5. A short pause helps prevent misinformation.', answer: 'T', points: 10 }
    ]
  }),

  mk('g10-t2-s4', 10, 2, 4, 'Shopping & Choices', 'Smart Consumer Guide', 'E10.10.L1', '0%', [
    ['Ada', 'f2', 'I need a new jacket for winter, but online prices vary so much.'],
    ['Bora', 'm1', 'Before buying, I always compare fabric quality and read verified customer reviews rather than looking only at discounts.'],
    ['Ada', 'f2', 'Good point! A cheap coat that tears in one month actually costs more in the long run.'],
    ['Bora', 'm1', 'Exactly. Also check the return policy and keep your digital receipt in case the size does not fit.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Ada wants to buy a winter (jacket / tent).', answer: 'jacket', points: 10 },
      { prompt: '2. Bora compares (fabric / colour) quality before buying.', answer: 'fabric', points: 10 },
      { prompt: '3. He reads verified customer (reviews / ads).', answer: 'reviews', points: 10 },
      { prompt: '4. Bora advises checking the (return / delivery) policy.', answer: 'return', points: 10 },
      { prompt: '5. He recommends keeping the digital (receipt / password).', answer: 'receipt', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Bora only looks at big discount tags.', answer: 'F', points: 10 },
      { prompt: '2. Ada agrees that very cheap low-quality clothes can cost more later.', answer: 'T', points: 10 },
      { prompt: '3. Keeping the receipt helps if the size does not fit.', answer: 'T', points: 10 },
      { prompt: '4. Ada is shopping for summer sandals.', answer: 'F', points: 10 },
      { prompt: '5. Both speakers value smart shopping habits.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 11 — TERM 1 (4 SETS) =====================
  mk('g11-t1-s1', 11, 1, 1, 'Future Jobs', 'Accessible Architecture', 'E11.1.L1', '0%', [
    ['Interviewer', 'f1', 'Eren, you recently completed a summer internship at an architecture studio. What surprised you most?'],
    ['Eren', 'm1', 'I expected to spend all day drawing buildings, yet I spent half my time interviewing elderly residents about ramp access and lighting.'],
    ['Interviewer', 'f1', 'How did their feedback change the project?'],
    ['Eren', 'm1', 'Our team redesigned the library entrance with wider doors and clearer signage. That experience convinced me to specialise in inclusive urban design.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Eren did a summer __________ at an architecture studio.', answer: 'internship', points: 10 },
      { prompt: '2. He interviewed elderly __________ about building access.', answer: 'residents', points: 10 },
      { prompt: '3. The team redesigned the __________ entrance.', answer: 'library', points: 10 },
      { prompt: '4. They added wider doors and clearer __________.', answer: 'signage', points: 10 },
      { prompt: '5. Eren wants to specialise in inclusive urban __________.', answer: 'design', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Eren spent the whole internship only drawing.', answer: 'F', points: 10 },
      { prompt: '2. Resident feedback influenced the redesign.', answer: 'T', points: 10 },
      { prompt: '3. They ignored lighting and ramp access.', answer: 'F', points: 10 },
      { prompt: '4. The experience shaped Eren’s career goal.', answer: 'T', points: 10 },
      { prompt: '5. The internship took place in summer.', answer: 'T', points: 10 }
    ]
  }),

  mk('g11-t1-s2', 11, 1, 2, 'Hobbies & Skills', 'Learning a New Craft', 'E11.2.L1', '0%', [
    ['Nadia', 'f2', 'Have you ever tried pottery, Sam? I signed up for a community workshop last month.'],
    ['Sam', 'm2', 'Isn’t shaping clay on a spinning wheel really difficult?'],
    ['Nadia', 'f2', 'My first three bowls collapsed completely! However, once I learned to centre the clay patiently, I made two sturdy mugs.'],
    ['Sam', 'm2', 'That sounds therapeutic. When does the next beginner course open?'],
    ['Nadia', 'f2', 'Next Monday evening at six—there are still four spots left.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Nadia joined a (pottery / painting) workshop last month.', answer: 'pottery', points: 10 },
      { prompt: '2. Her first (three / ten) bowls collapsed.', answer: 'three', points: 10 },
      { prompt: '3. She eventually made two sturdy (mugs / plates).', answer: 'mugs', points: 10 },
      { prompt: '4. The next beginner course starts on (Monday / Friday) evening.', answer: 'Monday', points: 10 },
      { prompt: '5. There are (four / fourteen) spots left.', answer: 'four', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Nadia succeeded on her very first try.', answer: 'F', points: 10 },
      { prompt: '2. Patience helped her centre the clay.', answer: 'T', points: 10 },
      { prompt: '3. Sam thinks pottery sounds therapeutic.', answer: 'T', points: 10 },
      { prompt: '4. The beginner course is already full.', answer: 'F', points: 10 },
      { prompt: '5. Classes start at six in the evening.', answer: 'T', points: 10 }
    ]
  }),

  mk('g11-t1-s3', 11, 1, 3, 'Hard Times', 'Overcoming Setbacks', 'E11.3.L1', '0%', [
    ['Speaker', 'm1', 'Two years ago, our robotics team’s sensor failed twenty minutes before the regional finals.'],
    ['Speaker', 'm1', 'At first, everyone panicked because we had worked on that robot for six months.'],
    ['Speaker', 'm1', 'Instead of quitting, our mentor told us to divide the problem into small checks. We replaced a loose cable and recalibrated the code just in time.'],
    ['Speaker', 'm1', 'We finished second overall, and that stressful afternoon taught us far more about teamwork than any easy victory could.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The robot’s __________ failed before the regional finals.', answer: 'sensor', points: 10 },
      { prompt: '2. They had worked on the robot for __________ months.', answer: 'six', points: 10 },
      { prompt: '3. Their __________ told them to divide the problem.', answer: 'mentor', points: 10 },
      { prompt: '4. They replaced a loose __________ and fixed the code.', answer: 'cable', points: 10 },
      { prompt: '5. The team finished __________ overall.', answer: 'second', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The sensor failed twenty minutes before the finals.', answer: 'T', points: 10 },
      { prompt: '2. The team decided to quit immediately.', answer: 'F', points: 10 },
      { prompt: '3. They fixed the problem in time to compete.', answer: 'T', points: 10 },
      { prompt: '4. The speaker learned a valuable lesson about teamwork.', answer: 'T', points: 10 },
      { prompt: '5. They won first place easily.', answer: 'F', points: 10 }
    ]
  }),

  mk('g11-t1-s4', 11, 1, 4, 'What a Life', 'Discovering Old Letters', 'E11.4.L1', '0%', [
    ['Leyla', 'f1', 'While helping my aunt clean her attic, we discovered a wooden box full of handwritten letters from 1954.'],
    ['Mert', 'm2', 'Who wrote them?'],
    ['Leyla', 'f1', 'My great-grandfather wrote them while he was working as a railway engineer in Anatolia.'],
    ['Mert', 'm2', 'What did he write about?'],
    ['Leyla', 'f1', 'He described building bridges across mountain valleys and even sketched tiny maps in the margins. We plan to scan them for a family archive.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Leyla found the box while cleaning her aunt’s (attic / garden).', answer: 'attic', points: 10 },
      { prompt: '2. The letters were written in (1954 / 1984).', answer: '1954', points: 10 },
      { prompt: '3. Her great-grandfather was a (railway / marine) engineer.', answer: 'railway', points: 10 },
      { prompt: '4. He drew tiny (maps / portraits) in the margins.', answer: 'maps', points: 10 },
      { prompt: '5. They plan to (scan / sell) the letters for a family archive.', answer: 'scan', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The letters were typed on a computer.', answer: 'F', points: 10 },
      { prompt: '2. He worked in Anatolia.', answer: 'T', points: 10 },
      { prompt: '3. He wrote about building bridges across valleys.', answer: 'T', points: 10 },
      { prompt: '4. Leyla threw the wooden box away.', answer: 'F', points: 10 },
      { prompt: '5. The family wants to preserve the letters digitally.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 11 — TERM 2 (4 SETS) =====================
  mk('g11-t2-s1', 11, 2, 1, 'Back to the Past', 'Museum Audio Guide', 'E11.5.L1', '0%', [
    ['Guide', 'f2', 'Stop number four: the Bronze Age Merchant Ship. Archaeologists discovered this shipwreck off the southern coast in 1982.'],
    ['Guide', 'f2', 'The ship carried copper ingots, glass beads and amphorae filled with olive oil and spices from seven ancient ports.'],
    ['Guide', 'f2', 'If divers had not spotted the metal plates on the seabed, historians would have missed vital evidence of early Mediterranean trade.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. This exhibit is about a Bronze Age __________ ship.', answer: 'Merchant', points: 10 },
      { prompt: '2. It was discovered off the southern coast in __________.', answer: '1982', points: 10 },
      { prompt: '3. The ship carried copper, glass beads and olive __________.', answer: 'oil', points: 10 },
      { prompt: '4. The goods came from __________ ancient ports.', answer: 'seven', points: 10 },
      { prompt: '5. The wreck gave vital evidence of early Mediterranean __________.', answer: 'trade', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. This is stop number four on the audio guide.', answer: 'T', points: 10 },
      { prompt: '2. The ship carried spices as well as metal.', answer: 'T', points: 10 },
      { prompt: '3. Divers spotted the metal plates on the seabed.', answer: 'T', points: 10 },
      { prompt: '4. The shipwreck was found in the desert.', answer: 'F', points: 10 },
      { prompt: '5. Historians found the wreck unimportant.', answer: 'F', points: 10 }
    ]
  }),

  mk('g11-t2-s2', 11, 2, 2, 'Facts about Türkiye', 'Göbeklitepe Discovery', 'E11.7.L1', '0%', [
    ['Lecturer', 'm1', 'Located near Şanlıurfa, Göbeklitepe is widely regarded as the world’s oldest known monumental sanctuary.'],
    ['Lecturer', 'm1', 'Dating back roughly twelve thousand years, its T-shaped limestone pillars are carved with reliefs of foxes, cranes and wild boars.'],
    ['Lecturer', 'm1', 'Because it predates both pottery and metal tools, Göbeklitepe reshaped what archaeologists believed about early human communities.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Göbeklitepe is located near (Şanlıurfa / Trabzon).', answer: 'Şanlıurfa', points: 10 },
      { prompt: '2. It dates back roughly (12,000 / 2,000) years.', answer: '12,000', points: 10 },
      { prompt: '3. Its pillars are made of (limestone / brick).', answer: 'limestone', points: 10 },
      { prompt: '4. The reliefs depict foxes, cranes and wild (boars / whales).', answer: 'boars', points: 10 },
      { prompt: '5. The site predates both pottery and (metal / stone) tools.', answer: 'metal', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Göbeklitepe has T-shaped pillars.', answer: 'T', points: 10 },
      { prompt: '2. The site was built after metal tools were invented.', answer: 'F', points: 10 },
      { prompt: '3. It changed archaeologists’ views of early communities.', answer: 'T', points: 10 },
      { prompt: '4. There are no animal carvings on the pillars.', answer: 'F', points: 10 },
      { prompt: '5. It is considered the oldest known monumental sanctuary.', answer: 'T', points: 10 }
    ]
  }),

  mk('g11-t2-s3', 11, 2, 3, 'Sports & Health', 'Marathon Preparation', 'E11.8.L1', '0%', [
    ['Coach', 'f1', 'If you want to finish your first ten-kilometre run comfortably, increase your distance by no more than ten percent each week.'],
    ['Runner', 'm2', 'Should I run every single day?'],
    ['Coach', 'f1', 'Not at all! Rest days are when your muscles rebuild. Aim for three running days, two stretching sessions and plenty of water.'],
    ['Runner', 'm2', 'Got it! I will also replace my worn-out running shoes before next week.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The runner is training for a ten-kilometre __________.', answer: 'run', points: 10 },
      { prompt: '2. Increase distance by no more than __________ percent weekly.', answer: 'ten', points: 10 },
      { prompt: '3. Muscles rebuild during __________ days.', answer: 'rest', points: 10 },
      { prompt: '4. The coach recommends __________ running days a week.', answer: 'three', points: 10 },
      { prompt: '5. The runner will replace his worn-out __________.', answer: 'shoes', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The coach tells the runner to run every day.', answer: 'F', points: 10 },
      { prompt: '2. Two stretching sessions per week are suggested.', answer: 'T', points: 10 },
      { prompt: '3. Drinking plenty of water is important.', answer: 'T', points: 10 },
      { prompt: '4. Rapidly doubling distance every week is advised.', answer: 'F', points: 10 },
      { prompt: '5. The runner plans to buy new shoes.', answer: 'T', points: 10 }
    ]
  }),

  mk('g11-t2-s4', 11, 2, 4, 'Values & Norms', 'Community Book Box', 'E11.10.L1', '0%', [
    ['Reporter', 'f2', 'Residents on Çınar Street turned an unused phone booth into a free neighbourhood library.'],
    ['Organiser', 'm1', 'The idea is simple: take a book you want to read, and leave one you have already enjoyed.'],
    ['Reporter', 'f2', 'How has the community responded?'],
    ['Organiser', 'm1', 'In six months, over four hundred books have circulated, and neighbours who rarely spoke before now trade reading recommendations every morning.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Residents converted an unused (phone booth / bus) into a library.', answer: 'phone booth', points: 10 },
      { prompt: '2. Borrowing a book is (free / paid).', answer: 'free', points: 10 },
      { prompt: '3. Over (400 / 40) books circulated in six months.', answer: '400', points: 10 },
      { prompt: '4. The project is on (Çınar / Lale) Street.', answer: 'Çınar', points: 10 },
      { prompt: '5. Neighbours now trade reading (recommendations / tickets).', answer: 'recommendations', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Readers can leave a book they have finished.', answer: 'T', points: 10 },
      { prompt: '2. Nobody used the book box.', answer: 'F', points: 10 },
      { prompt: '3. The project helped neighbours connect with each other.', answer: 'T', points: 10 },
      { prompt: '4. The library has been open for six years.', answer: 'F', points: 10 },
      { prompt: '5. The report is about a community initiative.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 12 — TERM 1 (4 SETS) =====================
  mk('g12-t1-s1', 12, 1, 1, 'Music & Culture', 'Music and Focus', 'E12.1.L1', '0%', [
    ['Host', 'f1', 'Does listening to music while studying help or distract students, Dr Altan?'],
    ['Doctor', 'm1', 'It depends on the task. Instrumental music with a steady rhythm can improve mood during repetitive practice.'],
    ['Host', 'f1', 'What about songs with lyrics?'],
    ['Doctor', 'm1', 'When you are reading complex texts or memorising new vocabulary, lyrics compete with your brain’s language centre and lower comprehension.'],
    ['Host', 'f1', 'So silence or soft instrumental tracks are best for heavy reading!']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Instrumental music can improve __________ during repetitive tasks.', answer: 'mood', points: 10 },
      { prompt: '2. Songs with __________ can distract students while reading.', answer: 'lyrics', points: 10 },
      { prompt: '3. Lyrics compete with the brain’s __________ centre.', answer: 'language', points: 10 },
      { prompt: '4. This competition can lower reading __________.', answer: 'comprehension', points: 10 },
      { prompt: '5. Silence or soft __________ tracks work best for reading.', answer: 'instrumental', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Dr Altan says all music affects studying identically.', answer: 'F', points: 10 },
      { prompt: '2. Steady instrumental music can help during repetitive practice.', answer: 'T', points: 10 },
      { prompt: '3. Lyrics improve vocabulary memorisation.', answer: 'F', points: 10 },
      { prompt: '4. Silence is recommended for complex reading.', answer: 'T', points: 10 },
      { prompt: '5. The interview focuses on music and study focus.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t1-s2', 12, 1, 2, 'Human Rights', 'Inclusive Public Meetings', 'E12.3.L1', '0%', [
    ['Speaker', 'f2', 'Last spring, our town council advertised a public debate solely online, yet very few older residents attended.'],
    ['Speaker', 'f2', 'A follow-up survey revealed that many seniors had never seen the digital notice or lacked evening transport.'],
    ['Speaker', 'f2', 'For the next debate, organisers posted printed flyers in pharmacies and arranged a free shuttle bus.'],
    ['Speaker', 'f2', 'Attendance more than doubled, proving that accessible information is essential for fair public participation.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The first debate was advertised only (online / on radio).', answer: 'online', points: 10 },
      { prompt: '2. Very few (older / younger) residents attended the first meeting.', answer: 'older', points: 10 },
      { prompt: '3. Printed flyers were posted in (pharmacies / cinemas).', answer: 'pharmacies', points: 10 },
      { prompt: '4. Organisers arranged a free (shuttle bus / taxi).', answer: 'shuttle bus', points: 10 },
      { prompt: '5. Attendance at the second debate (doubled / dropped).', answer: 'doubled', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. A survey helped explain the low attendance.', answer: 'T', points: 10 },
      { prompt: '2. Evening transport was one barrier for seniors.', answer: 'T', points: 10 },
      { prompt: '3. Organisers stopped holding public debates.', answer: 'F', points: 10 },
      { prompt: '4. The shuttle bus charged a high fee.', answer: 'F', points: 10 },
      { prompt: '5. Accessible formats increased participation.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t1-s3', 12, 1, 3, 'Coming Soon', 'AI in Healthcare', 'E12.4.L1', '0%', [
    ['Reporter', 'm2', 'Researchers have developed an artificial intelligence tool that helps radiologists spot tiny fractures in X-ray scans within seconds.'],
    ['Doctor', 'f1', 'The software does not replace doctors; rather, it acts as a second pair of eyes during busy emergency shifts.'],
    ['Reporter', 'm2', 'What is the main challenge before hospitals adopt it widely?'],
    ['Doctor', 'f1', 'Protecting patient privacy and testing the system across diverse hospital equipment remain our top priorities.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. The AI tool helps radiologists spot tiny __________.', answer: 'fractures', points: 10 },
      { prompt: '2. It analyses X-ray scans within __________.', answer: 'seconds', points: 10 },
      { prompt: '3. The software does not __________ doctors.', answer: 'replace', points: 10 },
      { prompt: '4. It assists during busy __________ shifts.', answer: 'emergency', points: 10 },
      { prompt: '5. Protecting patient __________ is a top priority.', answer: 'privacy', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. The AI tool acts as a second pair of eyes.', answer: 'T', points: 10 },
      { prompt: '2. Hospitals no longer need radiologists.', answer: 'F', points: 10 },
      { prompt: '3. Testing across different equipment is still important.', answer: 'T', points: 10 },
      { prompt: '4. Patient privacy is ignored by the researchers.', answer: 'F', points: 10 },
      { prompt: '5. The report discusses AI in healthcare.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t1-s4', 12, 1, 4, 'Psychology', 'The Power of Gratitude', 'E12.5.L1', '0%', [
    ['Host', 'f1', 'Why do psychologists often recommend keeping a gratitude journal?'],
    ['Psychologist', 'm1', 'Writing down three specific positive moments each evening trains the brain to notice supportive experiences instead of focusing solely on stress.'],
    ['Host', 'f1', 'How long does it take to see benefits?'],
    ['Psychologist', 'm1', 'Studies show that after just three weeks, participants report better sleep and higher resilience during challenging periods.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Psychologists recommend keeping a (gratitude / travel) journal.', answer: 'gratitude', points: 10 },
      { prompt: '2. People write down (three / ten) positive moments each evening.', answer: 'three', points: 10 },
      { prompt: '3. Benefits often appear after (three weeks / three years).', answer: 'three weeks', points: 10 },
      { prompt: '4. Participants report better (sleep / eyesight).', answer: 'sleep', points: 10 },
      { prompt: '5. The habit supports higher (resilience / wealth).', answer: 'resilience', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. A gratitude journal must be written in the morning.', answer: 'F', points: 10 },
      { prompt: '2. It helps the brain notice positive experiences.', answer: 'T', points: 10 },
      { prompt: '3. Studies found no effect on sleep.', answer: 'F', points: 10 },
      { prompt: '4. Specificity is encouraged when writing entries.', answer: 'T', points: 10 },
      { prompt: '5. The habit can help during challenging periods.', answer: 'T', points: 10 }
    ]
  }),

  // ===================== GRADE 12 — TERM 2 (4 SETS) =====================
  mk('g12-t2-s1', 12, 2, 1, 'Favors & Communication', 'Academic Email Etiquette', 'E12.6.L1', '0%', [
    ['Advisor', 'f2', 'When emailing a university professor for a recommendation letter, always write a clear subject line that includes your full name.'],
    ['Advisor', 'f2', 'Give your professor at least two weeks’ notice and attach a short summary of your achievements and deadline.'],
    ['Advisor', 'f2', 'Avoid informal slang, proofread carefully, and remember to send a brief thank-you message once the letter is submitted.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Include your full __________ in the subject line.', answer: 'name', points: 10 },
      { prompt: '2. Give professors at least __________ weeks’ notice.', answer: 'two', points: 10 },
      { prompt: '3. Attach a short summary of your __________.', answer: 'achievements', points: 10 },
      { prompt: '4. Avoid informal __________ in academic emails.', answer: 'slang', points: 10 },
      { prompt: '5. Send a brief thank-you __________ afterwards.', answer: 'message', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Asking one day before the deadline is ideal.', answer: 'F', points: 10 },
      { prompt: '2. Mentioning the deadline is helpful.', answer: 'T', points: 10 },
      { prompt: '3. Proofreading is unnecessary for short emails.', answer: 'F', points: 10 },
      { prompt: '4. The advice is for requesting a recommendation letter.', answer: 'T', points: 10 },
      { prompt: '5. A clear subject line is recommended.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t2-s2', 12, 2, 2, 'Alternative Energy', 'Floating Solar Farms', 'E12.8.L1', '0%', [
    ['Reporter', 'm1', 'Engineers are increasingly installing floating solar panels on reservoirs and irrigation lakes rather than farmland.'],
    ['Engineer', 'f1', 'Floating panels offer a double advantage: the water keeps the panels cooler, boosting efficiency by up to ten percent, while the shade reduces water evaporation.'],
    ['Reporter', 'm1', 'Are they durable in stormy weather?'],
    ['Engineer', 'f1', 'Yes, flexible anchors allow the platforms to rise and fall safely with changing water levels.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. Floating solar panels are placed on (reservoirs / highways).', answer: 'reservoirs', points: 10 },
      { prompt: '2. Cooler water boosts panel efficiency by up to (10% / 50%).', answer: '10%', points: 10 },
      { prompt: '3. The shade from the panels reduces water (evaporation / freezing).', answer: 'evaporation', points: 10 },
      { prompt: '4. Flexible (anchors / sails) keep platforms safe.', answer: 'anchors', points: 10 },
      { prompt: '5. This approach saves valuable (farmland / airports).', answer: 'farmland', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Floating panels use up fertile farmland.', answer: 'F', points: 10 },
      { prompt: '2. Water cooling increases solar efficiency.', answer: 'T', points: 10 },
      { prompt: '3. The platforms cannot adjust to changing water levels.', answer: 'F', points: 10 },
      { prompt: '4. Reducing evaporation is a benefit in dry regions.', answer: 'T', points: 10 },
      { prompt: '5. The report discusses renewable energy.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t2-s3', 12, 2, 3, 'Technology & Ethics', 'Right to Repair', 'E12.9.L1', '0%', [
    ['Host', 'f2', 'Why is the "Right to Repair" movement gaining support across Europe?'],
    ['Analyst', 'm2', 'Because millions of phones and laptops are discarded every year simply because a battery or screen is glued shut and costly to fix.'],
    ['Host', 'f2', 'What do new regulations require?'],
    ['Analyst', 'm2', 'Manufacturers must design easily replaceable batteries and supply spare parts for at least five years, cutting electronic waste and saving consumers money.']
  ], {
    type: 'fill', points: 50,
    instruction: 'Listen and complete each sentence with ONE word.',
    items: [
      { prompt: '1. Many devices are discarded when a __________ or screen breaks.', answer: 'battery', points: 10 },
      { prompt: '2. New rules require easily replaceable __________. ', answer: 'batteries', points: 10 },
      { prompt: '3. Spare parts must be supplied for at least __________ years.', answer: 'five', points: 10 },
      { prompt: '4. The movement helps cut electronic __________.', answer: 'waste', points: 10 },
      { prompt: '5. It also saves consumers __________.', answer: 'money', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Glued components make repairs harder.', answer: 'T', points: 10 },
      { prompt: '2. The movement is losing support in Europe.', answer: 'F', points: 10 },
      { prompt: '3. Manufacturers are asked to supply spare parts.', answer: 'T', points: 10 },
      { prompt: '4. Repairing devices increases electronic waste.', answer: 'F', points: 10 },
      { prompt: '5. Consumers benefit financially from repairable tech.', answer: 'T', points: 10 }
    ]
  }),

  mk('g12-t2-s4', 12, 2, 4, 'Manners & Global Culture', 'Cross-Cultural Meetings', 'E12.10.L1', '0%', [
    ['Trainer', 'm1', 'When collaborating with international teams online, small communication habits make a big difference.'],
    ['Trainer', 'm1', 'Avoid local idioms that might confuse non-native speakers, and confirm key decisions in a brief written follow-up.'],
    ['Trainer', 'm1', 'Also respect time zones by rotating meeting hours so the same colleague is not always joining late at night.']
  ], {
    type: 'circle', points: 50,
    instruction: 'Listen and circle the correct option.',
    items: [
      { prompt: '1. The trainer gives advice on international (online / sports) meetings.', answer: 'online', points: 10 },
      { prompt: '2. Avoid local (idioms / names) that may confuse speakers.', answer: 'idioms', points: 10 },
      { prompt: '3. Confirm key decisions in a brief (written / musical) follow-up.', answer: 'written', points: 10 },
      { prompt: '4. Teams should respect different (time zones / outfits).', answer: 'time zones', points: 10 },
      { prompt: '5. Rotating hours prevents one colleague from always joining (late / early).', answer: 'late', points: 10 }
    ]
  }, {
    type: 'tf', points: 50,
    instruction: 'Listen again and mark True (T) or False (F).',
    items: [
      { prompt: '1. Local idioms are always easy for global teams.', answer: 'F', points: 10 },
      { prompt: '2. Written follow-ups help confirm decisions.', answer: 'T', points: 10 },
      { prompt: '3. Rotating meeting times shows fairness.', answer: 'T', points: 10 },
      { prompt: '4. Small communication habits rarely matter.', answer: 'F', points: 10 },
      { prompt: '5. The advice applies to cross-cultural teamwork.', answer: 'T', points: 10 }
    ]
  })
];

export function listListeningThemes(grade) {
  return LISTENING_EXAMS.filter(e => e.grade === Number(grade));
}

export function listListeningExams(grade, term, examNo = null) {
  return LISTENING_EXAMS.filter(
    e => e.grade === Number(grade) && e.term === Number(term) && (examNo === null || e.examNo === Number(examNo))
  );
}

export function findListeningExam(id) {
  return LISTENING_EXAMS.find(e => e.id === id) || LISTENING_EXAMS[0];
}

function renumberItem(prompt, idx, flipOptions = false) {
  let clean = String(prompt).replace(/^\s*\d+\.\s*/, '');
  if (flipOptions) {
    clean = clean.replace(/\(([^()\/]+?)\s*\/\s*([^()\/]+?)\)/g, '($2 / $1)');
  }
  return `${idx + 1}. ${clean}`;
}

// Builds Booklet A (standard order) or Booklet B (permuted question & option order for the same audio/theme).
export function buildListeningBooklet(baseExam, { term = baseExam.term, examNo = baseExam.examNo, variant = 'A' } = {}) {
  const v = variant === 'B' ? 'B' : 'A';
  const perm1 = [4, 2, 0, 3, 1];
  const perm2 = [3, 1, 4, 0, 2];
  const reorder = (items, perm, flip) => {
    const src = v === 'B' && items.length === perm.length ? perm.map(i => items[i]) : items;
    return src.map((it, idx) => ({ ...it, prompt: renumberItem(it.prompt, idx, v === 'B' && flip) }));
  };
  return {
    ...baseExam,
    term: Number(term) || baseExam.term,
    examNo: Number(examNo) || baseExam.examNo,
    variant: v,
    part1: { ...baseExam.part1, items: reorder(baseExam.part1.items, perm1, baseExam.part1.type === 'circle') },
    part2: { ...baseExam.part2, items: reorder(baseExam.part2.items, perm2, false) }
  };
}
