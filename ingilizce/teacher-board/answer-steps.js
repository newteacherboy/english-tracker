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
  '8/10': [{areaId:'10-0',steps:boxes([
    ['3',153,255],['1',330,255],['2',495,255]
  ],632,900)},{areaId:'10-1',steps:boxes([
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
// Bilim ve Kültür unit tests, matched to the student PDF.
Object.assign(answerSteps, {
  '8/23': [
    {"areaId": "23-test-1", "steps": [{"value": "C", "x": 0.140235, "y": 0.252655, "style": "ring"}]},
    {"areaId": "23-test-2", "steps": [{"value": "D", "x": 0.71055, "y": 0.470933, "style": "ring"}]},
    {"areaId": "23-test-3", "steps": [{"value": "A", "x": 0.14032, "y": 0.631378, "style": "ring"}]},
    {"areaId": "23-test-4", "steps": [{"value": "D", "x": 0.71055, "y": 0.889884, "style": "ring"}]},
  ],
  '8/24': [
    {"areaId": "24-test-5", "steps": [{"value": "C", "x": 0.158931, "y": 0.273725, "style": "ring"}]},
    {"areaId": "24-test-6", "steps": [{"value": "B", "x": 0.57841, "y": 0.515062, "style": "ring"}]},
    {"areaId": "24-test-7", "steps": [{"value": "B", "x": 0.57841, "y": 0.706986, "style": "ring"}]},
  ],
  '8/39': [
    {"areaId": "39-test-1", "steps": [{"value": "B", "x": 0.139908, "y": 0.210928, "style": "ring"}]},
    {"areaId": "39-test-2", "steps": [{"value": "B", "x": 0.326872, "y": 0.416182, "style": "ring"}]},
    {"areaId": "39-test-3", "steps": [{"value": "A", "x": 0.139573, "y": 0.57992, "style": "ring"}]},
    {"areaId": "39-test-4", "steps": [{"value": "C", "x": 0.524005, "y": 0.797643, "style": "ring"}]},
  ],
  '8/40': [
    {"areaId": "40-test-5", "steps": [{"value": "C", "x": 0.550513, "y": 0.200738, "style": "ring"}]},
    {"areaId": "40-test-6", "steps": [{"value": "A", "x": 0.165333, "y": 0.430848, "style": "ring"}]},
    {"areaId": "40-test-7", "steps": [{"value": "D", "x": 0.735563, "y": 0.686358, "style": "ring"}]},
  ],
  '8/55': [
    {"areaId": "55-test-1", "steps": [{"value": "D", "x": 0.55207, "y": 0.230025, "style": "ring"}]},
    {"areaId": "55-test-2", "steps": [{"value": "B", "x": 0.35763, "y": 0.329992, "style": "ring"}]},
    {"areaId": "55-test-3", "steps": [{"value": "A", "x": 0.138826, "y": 0.648382, "style": "ring"}]},
    {"areaId": "55-test-4", "steps": [{"value": "A", "x": 0.138826, "y": 0.840182, "style": "ring"}]},
  ],
  '8/56': [
    {"areaId": "56-test-5", "steps": [{"value": "C", "x": 0.165233, "y": 0.257489, "style": "ring"}]},
    {"areaId": "56-test-6", "steps": [{"value": "C", "x": 0.549761, "y": 0.464341, "style": "ring"}]},
    {"areaId": "56-test-7", "steps": [{"value": "B", "x": 0.577657, "y": 0.646845, "style": "ring"}]},
  ],
  '8/71': [
    {"areaId": "71-test-1", "steps": [{"value": "C", "x": 0.14511, "y": 0.296777, "style": "ring"}]},
    {"areaId": "71-test-2", "steps": [{"value": "A", "x": 0.144457, "y": 0.469056, "style": "ring"}]},
    {"areaId": "71-test-3", "steps": [{"value": "C", "x": 0.529638, "y": 0.668815, "style": "ring"}]},
    {"areaId": "71-test-4", "steps": [{"value": "D", "x": 0.140826, "y": 0.877092, "style": "ring"}]},
  ],
  '8/72': [
    {"areaId": "72-test-5", "steps": [{"value": "D", "x": 0.734811, "y": 0.257028, "style": "ring"}]},
    {"areaId": "72-test-6", "steps": [{"value": "A", "x": 0.164581, "y": 0.45748, "style": "ring"}]},
    {"areaId": "72-test-7", "steps": [{"value": "B", "x": 0.351879, "y": 0.714673, "style": "ring"}]},
  ],
  '8/87': [
    {"areaId": "87-test-1", "steps": [{"value": "C", "x": 0.140238, "y": 0.266349, "style": "ring"}]},
    {"areaId": "87-test-2", "steps": [{"value": "B", "x": 0.139911, "y": 0.584233, "style": "ring"}]},
    {"areaId": "87-test-3", "steps": [{"value": "C", "x": 0.528258, "y": 0.843135, "style": "ring"}]},
  ],
  '8/88': [
    {"areaId": "88-test-4", "steps": [{"value": "D", "x": 0.578579, "y": 0.238796, "style": "ring"}]},
    {"areaId": "88-test-5", "steps": [{"value": "A", "x": 0.165335, "y": 0.416286, "style": "ring"}]},
    {"areaId": "88-test-6", "steps": [{"value": "A", "x": 0.165333, "y": 0.677023, "style": "ring"}]},
  ],
  '8/103': [
    {"areaId": "103-test-1", "steps": [{"value": "B", "x": 0.326885, "y": 0.223835, "style": "ring"}]},
    {"areaId": "103-test-2", "steps": [{"value": "D", "x": 0.709061, "y": 0.523232, "style": "ring"}]},
    {"areaId": "103-test-3", "steps": [{"value": "D", "x": 0.139325, "y": 0.854434, "style": "ring"}]},
  ],
  '8/104': [
    {"areaId": "104-test-4", "steps": [{"value": "A", "x": 0.16457, "y": 0.275594, "style": "ring"}]},
    {"areaId": "104-test-5", "steps": [{"value": "C", "x": 0.165223, "y": 0.515582, "style": "ring"}]},
    {"areaId": "104-test-6", "steps": [{"value": "B", "x": 0.351869, "y": 0.698729, "style": "ring"}]},
  ],
  '8/119': [
    {"areaId": "119-test-1", "steps": [{"value": "D", "x": 0.552073, "y": 0.22674, "style": "ring"}]},
    {"areaId": "119-test-2", "steps": [{"value": "B", "x": 0.139155, "y": 0.443234, "style": "ring"}]},
    {"areaId": "119-test-3", "steps": [{"value": "C", "x": 0.139481, "y": 0.689028, "style": "ring"}]},
    {"areaId": "119-test-4", "steps": [{"value": "A", "x": 0.138829, "y": 0.896969, "style": "ring"}]},
  ],
  '8/120': [
    {"areaId": "120-test-5", "steps": [{"value": "B", "x": 0.164908, "y": 0.210142, "style": "ring"}]},
    {"areaId": "120-test-6", "steps": [{"value": "A", "x": 0.164578, "y": 0.435949, "style": "ring"}]},
    {"areaId": "120-test-7", "steps": [{"value": "C", "x": 0.165231, "y": 0.614393, "style": "ring"}]},
  ],
  '8/135': [
    {"areaId": "135-test-1", "steps": [{"value": "B", "x": 0.552657, "y": 0.208289, "style": "ring"}]},
    {"areaId": "135-test-2", "steps": [{"value": "C", "x": 0.524761, "y": 0.401128, "style": "ring"}]},
    {"areaId": "135-test-3", "steps": [{"value": "B", "x": 0.326885, "y": 0.61339, "style": "ring"}]},
    {"areaId": "135-test-4", "steps": [{"value": "C", "x": 0.140233, "y": 0.886835, "style": "ring"}]},
  ],
  '8/136': [
    {"areaId": "136-test-5", "steps": [{"value": "D", "x": 0.735567, "y": 0.203214, "style": "ring"}]},
    {"areaId": "136-test-6", "steps": [{"value": "A", "x": 0.164588, "y": 0.492678, "style": "ring"}]},
    {"areaId": "136-test-7", "steps": [{"value": "B", "x": 0.351886, "y": 0.702835, "style": "ring"}]},
  ],
  '8/151': [
    {"areaId": "151-test-1", "steps": [{"value": "B", "x": 0.552657, "y": 0.225975, "style": "ring"}]},
    {"areaId": "151-test-2", "steps": [{"value": "D", "x": 0.143567, "y": 0.534562, "style": "ring"}]},
    {"areaId": "151-test-3", "steps": [{"value": "D", "x": 0.556317, "y": 0.710617, "style": "ring"}]},
    {"areaId": "151-test-4", "steps": [{"value": "B", "x": 0.330372, "y": 0.902491, "style": "ring"}]},
  ],
  '8/152': [
    {"areaId": "152-test-5", "steps": [{"value": "C", "x": 0.550573, "y": 0.240773, "style": "ring"}]},
    {"areaId": "152-test-6", "steps": [{"value": "C", "x": 0.166045, "y": 0.479511, "style": "ring"}]},
    {"areaId": "152-test-7", "steps": [{"value": "B", "x": 0.5784, "y": 0.69907, "style": "ring"}]},
  ],
  '8/167': [
    {"areaId": "167-test-1", "steps": [{"value": "A", "x": 0.13884, "y": 0.229669, "style": "ring"}]},
    {"areaId": "167-test-2", "steps": [{"value": "D", "x": 0.70907, "y": 0.481416, "style": "ring"}]},
    {"areaId": "167-test-3", "steps": [{"value": "A", "x": 0.13884, "y": 0.66668, "style": "ring"}]},
    {"areaId": "167-test-4", "steps": [{"value": "C", "x": 0.525517, "y": 0.831284, "style": "ring"}]},
  ],
  '8/168': [
    {"areaId": "168-test-5", "steps": [{"value": "C", "x": 0.165987, "y": 0.309679, "style": "ring"}]},
    {"areaId": "168-test-6", "steps": [{"value": "B", "x": 0.165661, "y": 0.505947, "style": "ring"}]},
    {"areaId": "168-test-7", "steps": [{"value": "B", "x": 0.352633, "y": 0.715584, "style": "ring"}]},
  ],
});
