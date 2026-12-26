// Shared by the game and authoritative replay. 0 grunt, 1 runner, 2 armor,
// 3 flyer, 4 healer, 5 dragon. Formation order matters at lane junctions.
const formations=[
 '00100100',
 '011001101',
 '2001200110',
 '30312033101',
 '204120412001',
 '2310332310331',
 '24112341234112',
 '332431332431332',
 '2243122431224312',
 '243125243123421321'
]
export const waveCount=formations.length
export const tips=[
 'Öncüler • Virajlara kule kur',
 'Hızlı sürü • Buzla yavaşlat',
 'Zırhlılar • Ateş veya büyü kullan',
 'Hava akını • Şimşek kur',
 'Şifacılar • Gruba alan hasarı ver',
 'Kanatlı birlik • Hava savunmasını artır',
 'Zırhlı konvoy • Buz ve ateşi birleştir',
 'Hava sürüsü • Şimşeği yükselt',
 'Kuşatma • Alan hasarını artır',
 'Ejderhayı durdur • Kaçarsa kaybedersin'
]
export function formation(stage,wave){
 const base=formations[wave-1]
 const extra=Math.floor(stage*wave/120)
 return base+base.slice(base.length-extra)
}
export function strength(stage,wave,kind,lane){
 const level=(stage-1)%10, world=Math.floor((stage-1)/10)
 const ramp=(wave-1)/9
 const scale=1+(stage%10===0?.105*ramp:0)+(.014*level+.14*world)*(.35+.65*ramp)
 return [57,49,115,62,83,395][kind]*scale*(1+1.8*ramp+.74*ramp*ramp)*[1,.89,.64][lane]
}
export const interval=(stage,wave)=>1.14-.052*(wave-1)-.002*stage
