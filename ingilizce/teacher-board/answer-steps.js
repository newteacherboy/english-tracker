// Coordinates are relative to the unscaled page image for the named edition.
const boxes = (items, width, height) => items.map(([value,x,y,style])=>({
  value:String(value), x:x/width, y:y/height, style
}));
export const answerSteps = {
  '3/24': [{
    areaNumber:8,
    steps:boxes([
      [11,187,370],[8,355,370],
      [10,187,515],[3,356,517],[7,527,517],
      [9,187,659],[5,356,659],[6,527,659],
      [4,187,803],[2,528,803]
    ],609,858)
  }],
  '5a/24': [{areaNumber:4,steps:boxes([
    ['a bakery',114,128,'blank'],['a park',114,167,'blank'],['a cinema',114,193,'blank'],
    ['a museum',114,219,'blank'],['a chemist’s',114,245,'blank']
  ],395,558)}],
  '5b/20': [
    {areaNumber:'3b',steps:boxes([
      ['c',93,158],['a',168,158],['d',241,158],
      ['h',93,203],['f',167,203],['b',241,203]
    ],395,558)},
    {areaNumber:'3d',steps:boxes([
      [6,113,300],[4,113,322],[2,113,356],[3,113,373]
    ],395,558)}
  ],
  '5b/22': [{areaNumber:'5b',steps:boxes([
    ['is held',133,350,'underline'],['attends',145,360,'underline'],
    ['includes',136,400,'underline'],['are',145,430,'underline'],['given',47,440,'underline'],
    ['are taught',80,460,'underline'],['attends',94,470,'underline'],['joins',108,480,'underline']
  ],395,558)}],
  '6c/33': [
    {areaNumber:6,steps:boxes([
      ['c',121,159],['d',121,174],['e',121,188],['b',121,202],['a',121,217]
    ],395,558)},
    {areaNumber:8,steps:boxes([
      ['festive',164,279,'blank'],['inspire',149,291,'blank'],['innovate',172,304,'blank'],
      ['redesign',143,316,'blank'],['mission',215,329,'blank']
    ],395,558)}
  ],
  '6c/35': [{areaNumber:9,steps:boxes([
    ['are thinking',249,448,'underline'],['think',282,465,'underline'],['are enjoying',264,482,'underline'],
    ['take',258,490,'underline'],['always goes',278,508,'underline']
  ],395,558)}],
  '9/15': [
    {areaNumber:'a',steps:boxes([[2,164,76,'ring']],395,553)},
    {areaNumber:'b',steps:boxes([
      ['d',151,207],['a',196,231],['f',151,302],['b',270,313],['c',187,362]
    ],395,553)}
  ],
  '8/10': [{areaId:'10-1',steps:boxes([
    ['d',268,349],['a',381,349],['b',268,491],['c',381,491]
  ],482,687)}],
  '8/11': [
    {areaId:'11-0',steps:boxes([
      ['best',224,109],['trust',242,124],['support',219,140],['friendship',180,154],
      ['honest',308,155],['kind',380,155],['patient',207,170],['care for',368,170]
    ],482,687)},
    {areaId:'11-1',steps:boxes([
      ['c',103,312,'ring'],['a',103,372,'ring'],['b',287,308,'ring'],['c',287,394,'ring']
    ],482,687)}
  ],
  '8/12': [{areaId:'12-0',steps:boxes([
    ['F',236,504],['T',434,504],['T',236,554],['F',434,554],['T',236,604],['F',434,604]
  ],482,687)}],
  '8/13': [{areaId:'13-0',steps:[
    ...boxes([
      ['she promised to help her cousin',317,343,'blank'],
      ['Saturday',254,363,'blank'],
      ['invite him to the cinema',275,382,'blank']
    ],482,687),
    {parts:boxes([
      ['cinema',267,402,'blank'],["seven o’clock",357,402,'blank']
    ],482,687)},
    ...boxes([['have a drink and some cake',253,422,'blank']],482,687)
  ]}],
  '8/14': [{areaId:'14-0',steps:boxes([
    ['b',63,234,'ring'],['a',170,210,'ring'],['a',263,216,'ring'],['b',352,234,'ring']
  ],482,687)}],
  '8/19': [
    {areaId:'19-0',steps:boxes(['d','h','f','a','e','c','b'].map((letter,i)=>[letter,182,[90,114,139,163,187,212,236][i]]),482,687)},
    {areaId:'19-1',steps:boxes([
      ['are playing basketball',111,452,'blank'],['is swimming',239,452,'blank'],['is fishing',371,452,'blank'],
      ['are watching a movie',111,619,'blank'],['is hiking',239,619,'blank'],['is watching TV',371,619,'blank']
    ],482,687)}
  ],
  '8/21': [{areaId:'21-0',steps:boxes([
    [2,387,225],[3,387,126],[4,387,145],[5,387,204],[6,387,184],[7,387,245],[8,387,106]
  ],482,687)}],
  '8/22': [
    {areaId:'22-0',steps:boxes([
      ['along',274,122],['support',398,136],['personality',239,165],['easy-going',319,193],
      ['different',361,236],['good',252,251],['Friendship',328,251],['supporting',279,266]
    ],482,687)},
    {areaId:'22-a',steps:boxes([
      ['T',391,330],['F',391,358],['T',391,387],['F',391,415],['T',391,442]
    ],482,687)},
    {areaId:'22-b',steps:boxes([
      ['Jim',223,508,'blank'],
      ['He is outgoing, laid-back and good at tennis.',223,537,'blank'],
      ['Loving, caring and supporting each other.',223,567,'blank']
    ],482,687)}
  ],
  '8/37': [{areaId:'37-1',steps:boxes([
    ['reading',86,368],['playing basketball',193,353],['meeting friends',304,364],
    ['using a computer',306,474],['shopping',193,513],['watching TV',86,474]
  ],397,566)}],
  '8/52': [{areaId:'52-0',steps:boxes([
    ['spoon',323,70],['oven',323,93],['grater',323,116],['frying pan',323,138],['knife',323,160],
    ['c',148,258],['e',240,258],['b',332,258],['a',192,343],['d',287,343]
  ],397,566)}],
  '8/68': [{areaId:'68-0',steps:boxes([
    ['c',190,95],['d',190,109],['a',190,123],['b',190,137],
    ['b',313,311],['d',313,325],['a',313,340],['c',313,354]
  ],397,566)}],
  '8/83': [{areaId:'83-1',steps:boxes([
    ['d',121,357],['e',121,384],['b',121,411],['f',121,437],['c',121,464],['a',121,491]
  ],397,566)}],
  '8/101': [{areaId:'101-0',steps:boxes([
    ['g · rock climbing',93,274],['d · hang gliding',202,274],['a · scuba diving',315,274],
    ['f · bungee jumping',93,354],['b · rafting',202,354],['c · caving',315,354]
  ],397,566)}],
  '8/115': [{areaId:'115-0',steps:boxes([
    ['e',115,259],['h',143,259],['a',170,259],['b',198,259],
    ['g',226,259],['d',254,259],['c',281,259]
  ],397,566)}],
  '8/131': [{areaId:'131-0',steps:boxes([
    ['load the dishwasher',94,188],['wash the dishes',199,188],['mop the floor',306,188],
    ['iron the clothes',94,282],['set the table',199,282],['do the laundry',306,282]
  ],397,566)}],
  '8/149': [{areaId:'149-0',steps:boxes([
    ['walkman',123,165],['record',123,222],['telegram',123,275],['typewriter',123,322],
    ['b',261,143],['d',321,185],['a',321,272],['c',261,315]
  ],397,566)}],
  '8/163': [{areaId:'163-1',steps:boxes([
    ['g',126,418],['e',126,437],['a',126,455],['f',126,475],['b',126,494],['c',126,513]
  ],397,566)}]
};
