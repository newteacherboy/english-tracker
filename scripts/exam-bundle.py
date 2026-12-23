import re,pathlib
d=pathlib.Path('ingilizce')
s=(d/'teacher-exam.html').read_text()
s=re.sub('<script src="([^"]+)"></script>',lambda m:'<script>'+ (d/m[1]).read_text()+'</script>',s)
s=s.replace('ÖĞRETMEN PREMIUM PRO','ÇEVRİMDIŞI DENEME')
pathlib.Path('/mnt/data/DijiMedu-Akilli-Sinav.html').write_text(s)
