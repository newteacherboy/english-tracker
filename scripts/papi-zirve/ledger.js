export const plans={free:{name:'Free',limit:1},pro:{name:'Pro',limit:3},premium_pro:{name:'Premium Pro',limit:Infinity}}
export const prizes=[{xp:0,gold:0},{xp:100,gold:25},{xp:200,gold:50},{xp:300,gold:100}]
export const rights=save=>save.plan==='premium_pro'?Infinity:save.remaining
export function accept(save,server){
 if(!server||!plans[server.plan])throw Error('Kişisel hesabın doğrulanamadı.')
 save.plan=server.plan
 save.remaining=Math.max(0,Number(server.remaining)||0)
 save.day=server.day
 save.league=Number(server.earnedXp)||0
 save.wallet=Number(server.earnedGold)||0
 save.n=server.selected||1
 save.bests=Object.fromEntries(Object.entries(server.bests||{}).map(([stage,b])=>[stage,{time:Number(b.time),stars:[1,2,3].map(i=>i<=b.score)}]))
}
