import re,pathlib,subprocess
d=pathlib.Path('ingilizce')
s=(d/'teacher-exam.html').read_text()
s=s.replace('<script src="exam-catalog.js">','<script>window.demoPractice='+subprocess.check_output(['node','scripts/exam-seed.cjs','--json']).decode()+'</script><script src="exam-catalog.js">')
s=re.sub('<script src="([^"]+)"></script>',lambda m:'<script>'+ (d/m[1]).read_text()+'</script>',s)
s=s.replace('ÖĞRETMEN PREMIUM PRO','ÇEVRİMDIŞI DENEME')
pathlib.Path('/mnt/data/DijiMedu-Akilli-Sinav.html').write_text(s)
