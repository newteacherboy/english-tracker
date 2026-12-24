// Build a private, reproducible development seed. Only the approved table is curated.
const fs=require('node:fs');
const {catalog,candidates}=Function(['scripts/exam-private/teacher-exam-bank','ingilizce/exam-catalog','scripts/exam-private/exam-tasks'].map(x=>fs.readFileSync(x+'.js','utf8')).join('\n')+';return {catalog,candidates}')();
const pool={};
for(const [grade,dist] of Object.entries(catalog)){
 pool[grade]={};
 for(const [code,[,counts]] of Object.entries(dist)){
  const tasks=candidates(grade,code);
  if(new Set(tasks.map(q=>q[0])).size<2*Math.max(...counts))throw Error(code);
  pool[grade][code]=tasks;
 }
}
if(process.argv.includes('--json'))process.stdout.write(JSON.stringify(pool));
else{
 const json=JSON.stringify(pool);if(json.includes('$pool$'))throw Error('Invalid delimiter');
 const sql=`-- Generated with node scripts/exam-seed.cjs. Development candidates, never auto-approved.
create table dm_private.exam_practice(id boolean primary key check(id),bank jsonb not null);
alter table dm_private.exam_practice enable row level security;
revoke all on dm_private.exam_practice from public,anon,authenticated;
insert into dm_private.exam_practice values(true,$pool$${json}$pool$);
`;
 fs.writeFileSync('supabase/migrations/20261224140000_exam_practice.sql',sql);
}
