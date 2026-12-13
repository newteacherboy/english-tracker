// Book-specific answer resources. Printed page numbers, not PDF offsets.
const officialKeys = {
  "3": [
    "155",
    "6a70376e67563b3329a5f6838d64e382"
  ],
  "4": [
    "190",
    "4702b06f1503dda04d53cd16cbba9c5f"
  ],
  "5": [
    "171",
    "269af91d94f1a9faca99b69f55674a02"
  ],
  "6": [
    "165",
    "0b0b0c72160637ff8cbb22b285321061"
  ],
  "7": [
    "190",
    "a499a7a2b2d493f40a276297dab3300f"
  ],
  "8": [
    "172",
    "e611b48091c65edae1f816e40ed7e612"
  ],
  "9": [
    "159",
    "905a98aebc2a126267a34f4f6afc1e38"
  ],
  "10": [
    "162",
    "4d92664d4ddbdee50a96e8104fca1696"
  ],
  "5a": [
    "201",
    "81fe016dc669c1477507e3fb722d175d"
  ],
  "5b": [
    "180",
    "af2baa8a492a7f33b17a9c43391e0219"
  ]
};
const pages = {
  "3": {
    "15": {
      "lines": [
        "4 · A-3, B-1, C-2",
        "5 · 1. She is seven years old.",
        "5 · 2. Yes, she is.",
        "5 · 3. She has got blue eyes.",
        "5 · 4. Yes, she has.",
        "5 · 5. It is sunny."
      ]
    },
    "16": {
      "lines": [
        "7 · 1. ✗ (mother)",
        "7 · 2. ✓",
        "7 · 3. ✓",
        "7 · 4. ✗ (She is beautiful.)"
      ]
    }
  },
  "4": {
    "11": {
      "examples": [
        "4 · A: May I come in? B: Of course. A: Can I borrow your eraser? B: Here you are."
      ]
    },
    "13": {
      "examples": [
        "6 · A: May I go out? B: Sure. A: Close the door, please. B: OK."
      ]
    },
    "15": {
      "examples": [
        "7 · A: May I leave now? B: Yes, you may.",
        "8 · A: Can I use your pencil? B: Of course."
      ]
    }
  },
  "5": {
    "16": {
      "lines": [
        "1 · 1-e",
        "1 · 2-g",
        "1 · 3-f",
        "1 · 4-b",
        "1 · 5-a",
        "1 · 6-c"
      ]
    },
    "17": {
      "lines": [
        "2 · Emily: club meetings; drama lesson; learning new words; Art.",
        "2 · Nick: school plays and the 19 May celebration; talent show; reading, speaking and writing stories; Science."
      ]
    },
    "18": {
      "lines": [
        "4 · 1. Look at the screen, please!",
        "4 · 2. Listen carefully, please!",
        "4 · 3. Talk with your peers, please!",
        "4 · 4. Write this down, please!",
        "4 · 5. Read this, please!",
        "4 · 6. Check your answers, please!"
      ]
    }
  },
  "6": {
    "17": {
      "lines": [
        "5 · 1-b (is)",
        "5 · 2-a (has got)",
        "5 · 3-b (decorating)",
        "5 · 4-c (making)",
        "5 · 5-a (sees)"
      ],
      "examples": [
        "4 · A: Where does the science club meet? B: In the lab.",
        "6 · A: What is Kate's mother doing? B: She is making the birthday cake."
      ]
    },
    "18": {
      "lines": [
        "7 · 1-a",
        "7 · 2-b",
        "7 · 3-b",
        "7 · 4-a",
        "7 · 5-c",
        "7 · 6-b",
        "8 · a. Yes, he is.",
        "8 · b. Sandwiches and snacks.",
        "8 · c. Joy.",
        "8 · d. A T-shirt, jeans and sneakers.",
        "8 · e. In case it rains.",
        "9 · a-T, b-F, c-F, d-T, e-F, f-T, g-T, h-T"
      ]
    }
  },
  "7": {
    "10": {
      "lines": [
        "Vocabulary 1 · 1-e, 2-d, 3-b, 4-a, 5-c",
        "Vocabulary 2 · 1. honest",
        "2. smart",
        "3. generous",
        "4. outgoing",
        "5. easy-going",
        "6. stubborn"
      ],
      "examples": [
        "Get ready · I am tall and slim. My best friend is helpful and patient."
      ]
    },
    "12": {
      "examples": [
        "Speaking 1 · My friend Deniz has short black hair. He is honest and punctual.",
        "Speaking 2 · A: Are you helpful? B: Yes, I am. I often help my classmates."
      ]
    }
  },
  "8": {
    "12": {
      "lines": [
        "Reading 1 · 1-F",
        "2-T",
        "3-T",
        "4-F",
        "5-T",
        "6-F"
      ]
    },
    "13": {
      "lines": [
        "2a · 1. her cousin is coming and she promised to help him.",
        "2. Saturday.",
        "3. invite him to the cinema.",
        "4. cinema; seven o'clock.",
        "5. have a drink and cake at the café."
      ],
      "examples": [
        "2b · A: Would you like to go cycling on Sunday? B: That sounds great. A: Let's meet at ten. B: Sure."
      ]
    }
  },
  "9": {
    "15": {
      "lines": [
        "a · 2",
        "b · 1-d, 2-a, 3-f, 4-b, 5-c",
        "c · 1. A short musical play.",
        "2. Elif.",
        "3. Present their environmental project.",
        "4. They collected survey data and prepared a diagram and a short lecture.",
        "5. Planting trees."
      ]
    },
    "16": {
      "lines": [
        "d · 1-d, 2-c, 3-e, 4-f, 5-a"
      ],
      "examples": [
        "e · A: Does Ali need to bring his costume? B: Yes, he does.",
        "f · I practised my lines and prepared our project. I felt nervous but excited. I hope the performance goes well tomorrow."
      ]
    },
    "18": {
      "lines": [
        "h · 1-B, 2-A, 3-C, 4-B, 5-A, 6-C",
        "i · 1-F, 2-T, 3-F, 4-T, 5-F, 6-F, 7-T"
      ],
      "examples": [
        "j · She used to look at her phone. Last Saturday, she talked with her brother."
      ]
    }
  },
  "10": {
    "18": {
      "lines": [
        "g · She is slim and of medium height with wavy dark hair.",
        "g · She is cheerful and sometimes forgetful.",
        "g · She walks to school, attends classes and checks emails.",
        "g · She watches documentaries and reads books."
      ],
      "examples": [
        "h · I'm Deniz from Türkiye. I speak Turkish and English. I like reading and playing basketball.",
        "i · A: What do you do in your free time? B: I read novels."
      ]
    },
    "19": {
      "lines": [
        "k · 1-b, 2-d, 3-a, 4-e, 5-c"
      ]
    },
    "20": {
      "lines": [
        "l · India—New Delhi—Hindi; Japan—Tokyo; Spain—Barcelona—Spanish. English is Priya's school language.",
        "m · 1-T, 2-F, 3-T, 4-T, 5-T, 6-F, 7-T",
        "n · 1, 3, 4",
        "o · 1. New Delhi; Indian.",
        "2. India Gate and Lotus Temple.",
        "3. English and history, because she is good at them.",
        "4. Colourful and enjoyable."
      ],
      "examples": [
        "p · My aunt is a nurse. She works at a hospital. She enjoys hiking and reading adventure novels.",
        "q · I get up at seven, have breakfast and walk to school. I enjoy science lessons. After school, I do my homework and play football."
      ]
    }
  },
  "5a": {
    "16": {
      "lines": [
        "1 · 1-e",
        "1 · 2-g",
        "1 · 3-f",
        "1 · 4-b",
        "1 · 5-a",
        "1 · 6-c"
      ]
    },
    "17": {
      "lines": [
        "2 · Emily: club meetings; drama lesson; learning new words; Art.",
        "2 · Nick: school plays and the 19 May celebration; talent show; reading, speaking and writing stories; Science."
      ]
    },
    "18": {
      "lines": [
        "4 · 1. Look at the screen, please!",
        "4 · 2. Listen carefully, please!",
        "4 · 3. Talk with your peers, please!",
        "4 · 4. Write this down, please!",
        "4 · 5. Read this, please!",
        "4 · 6. Check your answers, please!"
      ]
    }
  },
  "5b": {
    "19": {
      "examples": [
        "2 · There are public, private and international schools."
      ]
    }
  }
};
export function getAnswerSupport(book, page) {
  const key = String(book);
  const entry = pages[key]?.[String(page)];
  const official = officialKeys[key];
  return {
    lines: [...(entry?.lines ?? [])],
    examples: [...(entry?.examples ?? [])],
    source: official ? 'https://ders.eba.gov.tr/ders/redirectContent.jsp?resourceId=' + official[1] + '&resourceType=1&resourceLocation=2' : '',
    sourcePage: official?.[0] ?? '',
    partial: true
  };
}
