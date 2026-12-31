# Hazır Yazılılar
Öğretmen paneli > Akıllı Sınav Üretici > Hazır Yazılılar. Senaryolu yazılı ekranının üstünden de açılır.

- 2–12. sınıf, 1/2. dönem ve 1/2. yazılı senaryo (1–5 veya senaryosuz) ve program (Standart, BEP, Seçmeli, ÇYD) filtreleri. Mevcut Premium Pro/yönetici yetkisi kullanılır.
- İlk yayın: 5–8. sınıflarda dört program, toplam 16 özgün yazılı ve 64 dosya. BEP taslakları öğrenciye göre uyarlanabilir.
- Öğrenci PDF'i zorunlu; cevap anahtarı PDF'i ve düzenlenebilir öğrenci/cevap anahtarı DOCX dosyaları isteğe bağlıdır.
- Belgeler `dm_private.ready_written_exam_files` tablosunda özel olarak saklanır, GitHub'a veya herkese açık dosya yollarına yüklenmez.
- Yayınlama: izinli kaynak dosyadan kazanım, soru türü, zorluk ve puan dağılımı korunarak DijiMedu için özgün belge hazırlanır. Soru/cevap eşleşmesi kontrol edilir. Katalog kaydı `dm_private.ready_written_exams` tablosunda `published=false` ile oluşturulur. Her dosya için `exam_id`, `kind`, `filename`, `content` alanları eklenir. Dosya türleri: student_pdf, student_docx, key_pdf, key_docx. PDF ve DOCX dosya başlıkları, ad uzantıları ve 8 MiB sınırı veritabanında doğrulanır. Son kontrolden sonra kayıt yayımlanır.
- İstemciye sadece yayımlanmış, öğrenci PDF'i bulunan kayıtlar listelenir. Her dosya talebinde sunucu yetkiyi yeniden kontrol eder. Taslaklar hiçbir öğretmene listelenmez.
- Mobil paylaşım menüsü için dosya hazırlandıktan sonra ikinci dokunuş gerekebilir. Masaüstünde indirme doğrudan başlar.
