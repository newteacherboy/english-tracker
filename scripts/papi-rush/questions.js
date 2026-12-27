import words from './words.json'

// Refill only after every question has been seen. Keep upcoming gates out of history.
export function questions(owner){
 const key='dm:rush:words:v1:'+owner
 let history=[],deck=[],served=new Set()
 try{const stored=JSON.parse(localStorage.getItem(key));if(Array.isArray(stored))history=stored.filter(w=>words.some(a=>a[0]===w))}catch{}
 function reset(){
  served.clear()
  deck=words.filter(([w])=>!history.includes(w))
 }
 function take(){
  if(!deck.length)deck=words.filter(([w])=>!served.has(w)&&!history.slice(-30).includes(w))
  const i=Math.floor(Math.random()*deck.length),item=deck[i]
  deck[i]=deck.at(-1);deck.pop()
  served.add(item[0])
  return item
 }
 function row(answer){
  const correct=take(),options=[correct]
  while(options.length<3){
   const option=words[Math.floor(Math.random()*words.length)]
   if(!options.includes(option))options.push(option)
  }
  options[0]=options[answer+1];options[answer+1]=correct
  return {correct,options}
 }
 function seen(w){
  if(history.length>=words.length)history=[]
  if(!history.includes(w))history.push(w)
  try{localStorage.setItem(key,JSON.stringify(history))}catch{}
 }
 return {row,reset,seen}
}
