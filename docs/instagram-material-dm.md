# Instagram materyal DM (DijiMedu)

DijiMedu yönetici konsolu → Instagram Otomatik DM. Sunucu: `instagram-material-dm` Edge Function. Meta hesabı bağlı değilken API ayarları eksik görünür; hiçbir DM gönderilmez.

## Meta bağlantısı

1. Meta for Developers'ta DijiMedu adına uygulama oluşturun; Instagram API with Instagram Login kullanımını ekleyin. Kendi profesyonel Instagram hesabınızı yetkilendirin. Meta'nın ilgili erişim seviyesini/inceleme sürecini tamamlayın.
2. Yalnızca gerekli izinler: `instagram_business_basic`, `instagram_business_manage_comments`. Mesajlaşma kullanım durumunun panelde gerektirdiği izinleri de onaylayın (`instagram_business_manage_messages` gerekiyorsa). Gönderi yayınlama izinlerine ihtiyaç yoktur.
3. Edge Function secrets bölümünde aşağıdaki değerleri girin. Token/secret değerlerini Git, sohbet, log veya istemci koduna yazmayın.
   - IG_DM_ACCOUNT_ID — yetkilendirilen profesyonel hesabın Instagram ID'si
   - IG_DM_APP_SECRET — Meta uygulamasının webhook imza sırrı
   - IG_DM_VERIFY_TOKEN — iki panelde aynı güçlü rastgele doğrulama dizesi
   - IG_DM_ACCESS_TOKEN — Instagram User erişim token'ı (geçerli, gereken izinler verilmiş)
   - IG_DM_API_VERSION — uygulama panelinin desteklediği API sürümü, ör. v27.0
   - IG_DM_ENABLED — başlangıçta false; sadece test ve izinler doğrulandıktan sonra true
4. Meta webhook callback: https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/instagram-material-dm. Verify token ile doğrulayın, Instagram comments alanına abone olun; profesyonel hesabın app webhook aboneliğini de Meta'nın resmi API/paneli üzerinden etkinleştirin.
5. Yönetici konsolundan gönderileri getirip gönderi, anahtar kelime, materyal adı, DijiMedu indirme sayfası ve mesajı eşleştirin. Gönderi varsayılan olarak kapalıdır; etkinleştirmek için kutuyu açıkça seçin.
6. Önce izinli test hesabıyla yorum, tek DM, yanlış anahtar kelime, yanlış gönderi, tekrarlanan yorum ve kapatma senaryolarını doğrulayın. Genel gönderimi yalnızca izinler ve kontrollü test başarılı olduğunda açın.
7. Erişim token'ının süresini takip edin; resmi token yenileme sürecini zamanında uygulayın. İlk sürümde otomatik token yenilemesi yoktur. Geçersiz token durumunda DM gönderilmeyecektir.

## Güvenlik

Webhook'un ham gövdesi HMAC-SHA256 Meta imzasıyla doğrulanır. Yönetici uç noktası mevcut DijiMedu yönetici oturumu kapısından geçer. Tablolar özel şemadadır; anon/authenticated erişimi kapalıdır. Yalnızca DijiMedu bağlantıları kabul edilir. Yorum içeriği, kullanıcı adı, ham yorum ve kullanıcı kimliği kalıcı olarak tutulmaz; HMAC kimlikleri, gönderi eşleştirmesi ve teslim durumu saklanır. Aynı kişiye aynı gönderi için tekrar DM gönderilmez. Belirsiz API sonucu otomatik tekrar edilmez. Hesap başına saatte en fazla 300 kayıt alınır; limit aşımında kayıt gönderilmez. Son 50 gönderi yönetici ekranında listelenir. Bu kod DM veya yorum içeriğini üçüncü taraf pazarlama sistemine iletmez.

Üretim açılmadan önce gizlilik bildirimine Instagram yorum tetikleyicisinin amacı, saklanan takma adlı teslim kayıtları ve veri silme süreci eklenmelidir. HMAC kayıtları tekrar mesaj engellemek için süreli/sınırlı saklama gereksinimi değerlendirilmelidir.

## Kaynak

Meta official Private Replies: https://www.postman.com/meta/instagram/request/swd3blx/private-replies
Instagram API changelog: https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/
