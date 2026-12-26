# DijiMedu konuşma sınavı stüdyosu (2026–2027)
 
## Kullanım
Öğretmen paneli > Akıllı Sınav Üretici > Konuşma sınavı. Mevcut yetkili öğretmen erişimi kullanılır. Sınıf, dönem, işlenen tema/ünite, hazırlıklı/hazırlıksız tür, süre ve tek/iki alternatif kart seçilir. Önizleme üzerindeki düzenleyiciyle kendi görevleri de yazılabilir. Bir öğrenciye bir kart verilir. Üç belge ayrı ayrı veya tek birleşik A4 PDF olarak indirilir. Mobilde mevcut yazılı PDF paylaşma mekanizması yeniden kullanılır.
 
## Program kapsamı
- Standart İngilizce 5, 6 ve 7. sınıflar ile 9, 10, 11. sınıflar: TYMM (her sınıfta 8 tema). 
- 8 ve 12. sınıflar: yürürlükteki önceki öğretim programı (10 ünite/tema).
- 68 tema/ünite ve 136 özgün, paralel görev şablonu. Her kartın bir bağlamı, konuşmayı destekleyen bilgi kartları, üç sözel görev hedefi ve öğretmene özel takip sorusu bulunur. Görsel kartlar özgün, çizgisel ve yazıcı dostu resimler içerir; sayısal veri olan kartlarda grafik çubukları çizilir. Sorular kısa, günlük yaşamdan, basitten kişisel tercih ve gerekçeye ilerleyen orta düzey konuşma sorularıdır. Görseller temel tematik ipuçlarıdır; fotoğraf veya ayrıntılı resimli sahne değildir.
- Sınıf/tema sıralaması ve alt tema içerik çerçevesi esas alınmıştır. Haftalık zümre planı, ders kitabı sayfa ve resmî kazanım kodu bazında tam doğrulama iddiası yoktur. Öğretmen işlenen temayı ve alt temayı denetler. ÇYD ile 2–4. sınıflar bu sürümde yoktur.
- Görevler yeni, özgün oluşturma şablonlarıdır (resmî MEB soruları değildir). Öğretmen kendi görevini düzenleyebilir. Şablonlar statik kaynakta bulunur; sınav kartı önceden öğrenciye paylaşılmamalı, gerçek kapalı soru bankası gerekiyorsa özel sunucuya taşınmalıdır.
 
## Puanlama ve sınav uygulaması
Kaynak İngilizce öğretmen kılavuzu, Table 3, 7 ve A/B uygulama örnekleri: Interaction (20), Fluency (20), Coherence (20), Pronunciation (15), Vocabulary (15), Grammar (10). Analitik düzey puanları: 20/13/7, 15/10/5, 10/7/3. Hazırlıksız hızlı ölçek seçildiğinde: 4/8/12/16/20, 3/6/9/12/15, 2/4/6/8/10. Ölçüt açıklamaları Türkçe ve özgün uyarlamadır. Hazırlıklı örnekte 3 dakika, hazırlıksız örnekte 1 dakika düşünme ve 2 dakika konuşma; öğretmen konuşma süresini ayarlayabilir. Önceden paylaşılabilir yönerge/rubrik belgesinde hazırlıksız görev konusu ve takip sorusu bulunmaz. Gözlem ve gelişim, öğretmen kayıt formunda ayrı izlenir.
 
## Kaynaklar
- MEB 24.12.2026 haber duyurusu: https://www.meb.gov.tr/dinlemeizleme-ve-konusma-sinavlarina-yonelik-uygulama-kilavuzlari-ile-ornek-uygulama-videolari-yayimlandi//haber/42950/tr
- MEB ÖDSGM uygulamalı sınav materyalleri: https://odsgm.meb.gov.tr/www/uygulamali-sinavlar/icerik/1739
- Güncel temel öğretim yıllık plan çerçevesi: https://tymm.meb.gov.tr/taslak-cerceve-planlari/temel-egitim
- Güncel ortaöğretim yıllık plan çerçevesi: https://tymm.meb.gov.tr/taslak-cerceve-planlari/ortaogretim
- TYMM 5/6/7. sınıf tema ve içerik sayfaları: https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/6 ; https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/7 ; https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/8
- TYMM 9/10/11. sınıf tema ve içerik sayfaları: https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-9-12/11 ; https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-9-12/12 ; https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-9-12/13
- 8. sınıf ünite listesi https://odsgm.meb.gov.tr/www/8-sinif-ingilizce-unitelendirilmis-ornek-sorular/icerik/673
- Mevcut program: https://mufredat.meb.gov.tr/
 
## Test
`node --test tests/exam-speaking.test.mjs tests/exam-dashboard.test.mjs`. Testler tema kapsamını, puan değerlerini, belge ayrımını, PDF yapısını, yetki ve yönlendirmeyi kontrol eder. Ayrıca gerçek canvas tabanlı yerel render testinde 68 tema × tür × görsel seçeneği × geçerli puanlama ölçeği kombinasyonlarının sayfaları üretildi. Mevcut PDF mekanizması kullanılır; üretim ortamında öğretmen oturumunda mobil/masaüstü indirme ayrıca denenmelidir.
