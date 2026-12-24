import openpyxl,json,re
D={}
for f in 'mh':
 for s in openpyxl.load_workbook(f+'.xlsx'):
  g=s.title.split('.')[0];d=D[g]={}
  for a,b,*counts in list(s.values)[6:]:
   if a:theme=' '.join(a.split())
   if not any(counts):continue
   c=re.match(r'(E(?:NG\.)?\d+\.\d+\.[A-Z]\d+)',b.strip()).group()
   assert c not in d
   d[c]=[theme,[int(n or 0) for n in counts]]
  print(g,len(d),[sum(x) for x in zip(*(q[1] for q in d.values()))],list(d) if g in ['9','10'] else '')
old=json.loads(open('ingilizce/teacher-exam-bank.js').read().split(' = ')[1].strip()[:-1])
print([(k,v) for k,(t,v) in D['5'].items() if v!=sum([a.get(k[6:],[0]*5) for a in old['distributions']],[])])
open('ingilizce/exam-catalog.js','w').write('const catalog='+json.dumps(D,ensure_ascii=False)+';\n')
