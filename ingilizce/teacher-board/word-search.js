// Word-search answer overlays, in full-page coordinates (308 × 435).
// Register only positions verified against the exact book edition and page.
const puzzles = {
  '2/35/0': {
    origin:[41,188], cell:[15.2,17.55], columns:16, rows:11,
    // The printed GLUE example is already answered, so it isn't a reveal step.
    paths:[
      ['sharpener',0,11,8,11], ['whiteboard',3,3,3,12],
      ['rubber',7,0,7,5], ['scissors',1,5,8,5],
      ['notebook',3,14,10,14], ['chalk',10,4,10,8],
      ['computer',0,0,7,0], ['bookcase',1,9,8,9],
      ['crayon',8,10,8,15], ['pencil',2,7,7,7],
      ['chair',1,13,5,13], ['desk',10,11,10,14],
      ['tablet',5,2,10,2], ['book',0,15,3,15]
    ]
  }
};

export function wordSearchSteps(book, page, areaIndex) {
  const puzzle=puzzles[book+'/'+page+'/'+areaIndex];
  if(!puzzle)return [];
  const {origin:[x,y],cell:[dx,dy],paths}=puzzle;
  return paths.map(([value,r1,c1,r2,c2])=>({
    value,style:'word-search',
    path:[x+c1*dx,y+r1*dy,x+c2*dx,y+r2*dy]
  }));
}

export function wordSearchInk(step) {
  const [x1,y1,x2,y2]=step.path;
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#008957" stroke-opacity=".48" stroke-width="11" stroke-linecap="round" pointer-events="none"/>';
}
