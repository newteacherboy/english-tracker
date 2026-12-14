// Positions are normalized to the original page so they also work when zooming
// into an activity. Each entry is one response; a response may fill two blanks.
const steps = (width, height, values) => values.map(([label, ...marks]) => ({
  label,
  marks: marks.map(([text, x, y, w, h]) => ({
    text,
    rect: [x / width, y / height, w / width, h / height]
  }))
}));

export const answerPlacements = {
  // English Year 3 Pupil's Book, MEB, ISBN 978-975-11-9835-8, activity 8.
  '3/24': {
    answers: steps(639, 900, [
      ['a', ['11', 185, 376, 23, 25]],
      ['b', ['8', 361, 377, 23, 24]],
      ['d', ['10', 185, 528, 23, 24]],
      ['e', ['3', 363, 531, 23, 24]],
      ['f', ['7', 542, 531, 23, 24]],
      ['g', ['9', 185, 681, 23, 24]],
      ['h', ['5', 363, 681, 23, 23]],
      ['i', ['6', 542, 681, 23, 23]],
      ['j', ['4', 186, 831, 23, 24]],
      ['k · Fazladan resim', ['—', 363, 832, 23, 22]],
      ['l', ['2', 543, 832, 22, 22]]
    ]),
    examples: steps(639, 900, [['c · Kitaptaki örnek', ['1', 542, 376, 23, 25]]])
  },
  // English Grade 8, Bilim ve Kültür, ISBN 978-605-267-244-0.
  '8/10': {
    answers: steps(632, 900, [
      ['1 · Resim 1', ['3', 135, 241, 36, 27]],
      ['1 · Resim 2', ['1', 312, 241, 36, 27]],
      ['1 · Resim 3', ['2', 477, 241, 36, 27]],
      ['2 · Resim 1', ['d', 336, 442, 30, 29]],
      ['2 · Resim 2', ['a', 484, 442, 30, 29]],
      ['2 · Resim 3', ['b', 336, 628, 30, 29]],
      ['2 · Resim 4', ['c', 484, 628, 30, 29]]
    ]),
    examples: steps(632, 900, [
      ['3 · Örnek', ['I like riding bikes with my friends.', 141, 709, 350, 21]]
    ])
  },
  '8/11': {
    answers: steps(632, 900, [
      ['Dinleme 1 · 1', ['true', 263, 134, 58, 14]],
      ['Dinleme 1 · 2', ['count on', 290, 155, 58, 14]],
      ['Dinleme 1 · 3', ['back up', 260, 174, 60, 14]],
      ['Dinleme 1 · 4', ['friendship', 202, 195, 61, 14]],
      ['Dinleme 1 · 5', ['honest', 381, 195, 58, 14]],
      ['Dinleme 1 · 6', ['fair', 467, 195, 58, 14]],
      ['Dinleme 1 · 7', ['patient', 243, 215, 56, 14]],
      ['Dinleme 1 · 8', ['respect', 457, 215, 59, 14]],
      ['Dinleme 2 · 1', ['a', 127, 361, 16, 16]],
      ['Dinleme 2 · 2', ['a', 127, 481, 16, 16]],
      ['Dinleme 2 · 3', ['b', 369, 395, 16, 16]],
      ['Dinleme 2 · 4', ['c', 369, 506, 16, 16]]
    ]),
    examples: steps(632, 900, [
      ['Konuşma 1 · Örnek', ['Close friends can feel like family.', 105, 652, 420, 17]],
      ['Konuşma 2 · Örnek', ['A good friend keeps promises and helps when you need it.', 125, 687, 380, 18]]
    ])
  },
  '8/12': {
    answers: steps(632, 900, [
      ['1', ['F', 298, 648, 24, 25]], ['2', ['T', 557, 648, 24, 25]],
      ['3', ['T', 298, 714, 24, 25]], ['4', ['F', 557, 714, 24, 25]],
      ['5', ['T', 298, 780, 24, 25]], ['6', ['F', 557, 780, 24, 25]]
    ])
  },
  '8/13': {
    answers: steps(632, 900, [
      ['a · 1', ['her cousin is coming', 310, 438, 210, 16]],
      ['a · 2', ['Saturday', 266, 464, 254, 16]],
      ['a · 3', ['invite him to the cinema', 222, 490, 298, 16]],
      ['a · 4', ['cinema', 298, 516, 105, 16], ['seven o’clock', 419, 516, 101, 16]],
      ['a · 5', ['have a drink and some cake', 212, 542, 308, 16]]
    ]),
    examples: steps(632, 900, [
      ['b · Örnek', ['Would you like to go skating on Sunday? — Sure. Let’s meet at three.', 81, 626, 481, 21]]
    ])
  },
  '8/14': {
    answers: steps(719, 1024, [
      ['Dinleme 1 · 1', ['✓', 71, 341, 16, 16]],
      ['Dinleme 1 · 2', ['✓', 229, 313, 16, 16]],
      ['Dinleme 1 · 3', ['✓', 373, 313, 16, 16]],
      ['Dinleme 1 · 4', ['✓', 514, 341, 16, 16]],
      ['Dinleme 2 · 1', ['going to the cinema', 139, 521, 110, 17], ['my sister', 133, 541, 82, 17]],
      ['Dinleme 2 · 2', ['love to', 327, 426, 65, 17], ['visiting', 344, 443, 63, 17], ['grandparents', 328, 461, 99, 17]],
      ['Dinleme 2 · 3', ['afraid', 535, 458, 52, 17], ['looking after', 567, 481, 82, 17], ['little brother', 528, 501, 89, 17]]
    ])
  }
};

export function stepsInArea(steps, area) {
  if (!area) return steps;
  const [left, top, width, height] = area.rect;
  return steps.filter(step => step.marks.some(({rect: [x, y, w, h]}) =>
    x + w / 2 >= left && x + w / 2 <= left + width &&
    y + h / 2 >= top && y + h / 2 <= top + height));
}
