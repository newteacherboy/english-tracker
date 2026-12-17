# Papi Zirveden Kaçış

İstemci ve sunucu aynı 90 Hz kayak simülasyonunu kullanır. Oyun dosyası yalnızca doğrulanmış öğrenci oturumuyla harita açıldığında yüklenir. Oyun kartı ve paket bağlantısı ingilizce/zirve-launch.js içindedir.

## Derleme ve test

Bu dizinde Node 24 ile çalıştırılır.

```sh
npm ci
npm test
npm run build
```

Derlenen ingilizce/papi-zirve/index.html dağıtıma girer. Aynı klasördeki iki manzara ve kapak görseli ayrıca saklanır. Yerel olarak üretilen qa.html yalnızca denemeler içindir. Linux ortamında tarayıcı testi için Playwright da kurulu olmalıdır.

```sh
npm install --no-save playwright
npm run check
```

Tarayıcı denemesi ağ isteklerini yerelde karşılar. Ödeme yapmaz. Doğrulayıcı tüm kontrol akışını yeniden oynatır. Varsayılan 50 rota ve 150 farklı sürüş ayrıca sınanır.

## Sunucu

papi-zirve Edge Function dosyaları supabase/functions/papi-zirve dizinindedir. Özel uygulama oturumları kullandığı için ağ geçidindeki JWT kontrolü kapalıdır. Sadece açılış saatini döndüren clock işlemi herkese açıktır. Öğrenci kimliği portal_sessions kaydından alınır. dm_zirve_play RPC yalnızca sunucu rolüne açıktır.

Lansman için dm_private.zirve_launch tablosundaki tek kaydın starts_at değeri kullanılır. Genel açılış tam 168 saat sonradır. Yeni dağıtımda bu satır sıfırlanmaz. Erken erişim ve kota her tur başlarken sunucuda doğrulanır. Aynı tur kimliği ile yeniden istek göndermek ikinci kez hak veya ödül yazmaz. Başka bir tur başlatılması önceki açık turun yerini alır.

Lig puanları dm_game_reward_runs kaydından mevcut günlük lig sınırlarıyla hesaplanır. Tamamlanan her turun yıldız sayısına göre XP ve altın öğrenci hesabına eklenir. Kayak ekipmanı oyunda kazanılan toplam altına göre açılır ve bakiyeden harcama yapmaz.

Sıralama her pist için ayrı tutulur. Bir öğrenci tek kayıtta yer alır. Öncelik yüksek yıldız sayısı, sonra düşük süre ve tam eşitlikte erken bitiriş zamanıdır. Görünen veriler ilk beş oyuncu, yıldız, süre ve öğrencinin kendi satırını tanıması için bir işaretten oluşur. Hesap kimlikleri listeye eklenmez. tests/zirve-rollback.sql yalnızca boş bir test sıralaması üzerinde çalıştırılmak üzere hazırlanmıştır ve deneme verilerini geri alır.
