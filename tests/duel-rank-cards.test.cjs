const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('ingilizce/friends-ui.js','utf8');
test('full duel ranking renders a dedicated card, name and XP cell, preserving actual XP and player click target',()=>{
 const fn=src.slice(src.indexOf('  function paintDuelRanking(state)'),src.indexOf('  // Player sheet:'));
 const leaders=Array.from({length:5},(_,i)=>({place:i+1,player_name:i===3?'A <B> long name':'User '+i,duel_xp:i===3?11100000:100-i,wins:1,losses:0}));
 const state={session:'token',data:{leaders}},full={innerHTML:''},refresh={};
 const esc=s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;');
 vm.runInNewContext(fn+'\npaintDuelRanking(duelRank);',{duelRank:state,rankSession:()=> 'token',who:()=>'',ownDuelRow:()=>'',rankStatus:()=>'',xp:n=>Number(n).toLocaleString('tr-TR'),esc,avatar:()=>'<span class="fr-avatar"></span>',document:{querySelector:s=>s.includes('ranking-full')?full:s.includes('rank-refresh')?refresh:null}});
 assert.equal((full.innerHTML.match(/class="dm-duel-rank-card dm-rank-player-button"/g)||[]).length,2);
 assert.match(full.innerHTML,/data-rank-player="A &lt;B&gt; long name" data-place="4"/);
 assert.match(full.innerHTML,/<span class="dm-duel-card-xp"><b>11\.100\.000<\/b><small>XP<\/small><\/span>/);
 assert.match(full.innerHTML,/dm-duel-podium/);
 const css=fs.readFileSync('ingilizce/friends-ui.css','utf8');
 assert.match(css,/button\.dm-duel-rank-card\{[^}]*grid-template-columns:[^}]*minmax\(0,1fr\)[^}]*box-shadow:/);
 assert.match(css,/\.dm-duel-card-xp\{[^}]*max-width:100%[^}]*box-sizing:border-box/);
});
