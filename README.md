# Duet OTP

React Native ve TypeScript ile hazırlanmış altı haneli e-posta doğrulama ekranı. Kod kutuları doğrulama sırasında dönen bir halkaya, başarı durumunda onay rozetine dönüşür. Yanlış kodda kutular tekrar açılır ve giriş temizlenir.

**[iPhone 16 Pro’da dene](https://snack.expo.dev/arIqSmphapU6OwolBs6H0?platform=ios) · [Pixel 9 Pro’da dene](https://snack.expo.dev/arIqSmphapU6OwolBs6H0?platform=android)**

Expo Snack'te **Tap to Start** seçeneğine basın. iOS'ta **Open** ile devam edin. Android’de Expo Go menüsü çıkarsa sağ üstten kapatın. **Send verification code** düğmesine basın. Önce `187594`, ardından `090810` girin. Demo ağ isteği yapmaz ve e-posta göndermez. Ekranlarda yalnızca örnek veri kullanın.

| Kullanım | Başlangıç noktası |
| --- | --- |
| Animasyonu yerelde çalıştırmak | [Demo uygulaması](App.tsx) |
| Mevcut uygulamaya eklemek | [OtpScreen](src/OtpScreen.tsx) ve [tam entegrasyon örneği](examples/EmailVerification.tsx) |
| API sözleşmesini değiştirmek | [HTTP istemcisi](src/client.ts) |
| Hızı, şekli veya renkleri ayarlamak | [Hareket hesapları](src/motion.ts), [kutular](src/Tiles.tsx) ve [vektör çizimler](src/Art.tsx) |
| Metinleri ve durumları düzenlemek | [Doğrulama akışı](src/Verification.tsx) |

## 1. Demo uygulamasını çalıştırma

Proje Expo SDK 58, React Native 0.88.2 ve React 19.3 kullanır. Node.js 24 LTS (24.3 veya üzeri 24.x) ile proje kökünde çalıştırın.

```bash
npm ci
npm start
```

SDK 58 ile uyumlu Expo Go kullanın. Tarayıcı için `npm run web`, yerel Android ve iOS derlemeleri için sırasıyla `npx expo run:android` ve `npx expo run:ios` çalıştırın. iOS için macOS ve Xcode, Android için Android SDK ve çalışan bir sanal cihaz gerekir.

**Sürümler** — Bulut önizlemesinde Expo Go uyumluluğu için SDK 54, JavaScript'e çevrilmiş kaynak ve sistem yazı tipi kullanıldı. Bu depodaki TypeScript uygulaması SDK 58 ile Outfit yazı tipini kullanır. Bulut oturumları geçicidir ve hizmetin kullanım sınırlarına tabidir.

## 2. Mevcut Expo uygulamasına ekleme

### Yerel npm paketini kullanma

Bu depoda `npm run pack:component` komutunu çalıştırın. Oluşan `react-native-duet-otp-1.0.0.tgz` dosyasını kendi uygulamanızın köküne kopyalayın. Paket npm kayıt sisteminde yayımlanmamıştır. SDK 58 kullanan hedef uygulamada aşağıdaki komutları çalıştırın.

```bash
npx expo install expo-font react-native-svg react-native-reanimated react-native-worklets
npm install @expo-google-fonts/outfit
npm install ./react-native-duet-otp-1.0.0.tgz
npx expo start --clear
```

Paket, Metro'nun derlediği TypeScript kaynaklarını içerir. Özel geliştirme istemcinize yeni bir native bağımlılık eklediyseniz istemciyi yeniden derleyin. CI kullanıyorsanız kurulumda başvurulan yerel paketin de erişilebilir olmasını sağlayın.

Alternatif olarak bu deponun `src` klasörünü tüm içeriğiyle kendi uygulamanızın `src/duet-otp` dizinine kopyalayabilirsiniz. Aynı bağımlılıkları kurup aşağıdaki import yolunu kendi dizininize göre değiştirin. Kopyalama yönteminde TGZ kurulumu gerekmez.

### Kendi servisinize bağlama

[EmailVerification.tsx](examples/EmailVerification.tsx) ilk gönderimi, bekleme durumunu, hata yönetimini ve iptali içerir. Bu dosyayı kendi uygulamanıza alırken `../src` importunu `react-native-duet-otp` olarak değiştirin. Kullanıcının adresini kendi formunuzdan alıyorsanız aşağıdaki daha kısa akış yeterlidir.

```tsx
import React, { useState } from 'react';
import { Button, Text, View } from 'react-native';
import { OtpScreen, createOtpClient, type OtpSession } from 'react-native-duet-otp';

const api = createOtpClient({ baseUrl: 'https://api.example.com/v1/otp' });

export function VerifyEmail({ email, onVerified }: {
  email: string;
  onVerified: (proof: string) => void;
}) {
  const [session, setSession] = useState<OtpSession | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      setSession(await api.start(email));
    } catch {
      setError('Kod gönderilemedi. Tekrar deneyin.');
    } finally {
      setPending(false);
    }
  }

  if (!session) return (
    <View>
      <Button disabled={pending} title="Kod gönder" onPress={send} />
      {!!error && <Text>{error}</Text>}
    </View>
  );

  return (
    <OtpScreen
      {...session}
      continueLabel="Devam et"
      onBack={() => setSession(null)}
      onContinue={proof => { if (proof) onVerified(proof); }}
    />
  );
}
```

Bileşeni tam ekran bir rota olarak açın. Her yeni doğrulama işleminde yeni bir oturum başlatın. Başarı animasyonu bittikten sonra kullanıcı devam düğmesine basınca `onVerified` çağrılır. Bu noktada `proof` değerini asıl işlemi tamamlayan sunucu uç noktasına gönderin. Gezinme ve oturum açma kararını o işlemin sonucuna göre verin.

## 3. Backend sözleşmesi

`baseUrl` sonuna aşağıdaki yollar eklenir. Tüm istekler HTTPS üzerinden JSON gövdeli POST istekleridir. Alan isimleri ASP.NET Core'un varsayılan web JSON biçimiyle kullanılabilir. C# tarafında kodu `string` olarak tanımlayın ki başındaki sıfır korunabilsin.

| Yol | Örnek istek | Örnek HTTP 200 yanıtı |
| --- | --- | --- |
| `/start` | `{"email":"demo@example.com"}` | `{"challengeId":"c1","retryAfterSeconds":30}` |
| `/resend` | `{"challengeId":"c1"}` | `{"challengeId":"c2","retryAfterSeconds":60}` |
| `/verify` | `{"challengeId":"c2","code":"090810"}` | `{"verified":true,"proof":"one-time-ticket"}` |
| `/verify` hatalı kod | `{"challengeId":"c2","code":"187594"}` | `{"verified":false}` |

- Yeniden gönderim başarılıysa yeni `challengeId` kullanılır. Başarısızsa önceki kimlik korunur. `retryAfterSeconds` verilmezse sayaç 30 saniye sürer.
- HTTP 429 yanıtında `Retry-After` başlığını saniye cinsinden verin. Doğrulama ve tekrar gönderme sırasında limit dolarsa alanlar süre boyunca devre dışı kalır. İlk gönderim hatasını çağıran ekran yönetir.
- HTTP 200 ve `verified: false` hatalı kod anlamına gelir. Başarılı yanıtta boş olmayan bir `proof` gerekir. Ağ hatası, eksik alan veya diğer başarısız HTTP yanıtları başarıya dönüşmez. İstek zaman aşımı 15 saniyedir.
- Ek başlıklar için `createOtpClient({ baseUrl, getHeaders: () => ({ 'X-Locale': 'tr' }) })` kullanın. Mevcut HTTP katmanınız için `fetchImpl` verebilirsiniz.
- API'niz örneğin hatalı kodu HTTP 422 ile bildiriyorsa yalnızca ilgili iş kuralını `false` değerine eşleyin. Ağ ve sunucu hatalarını yeniden fırlatın. Özel bir servis için aşağıdaki doğrudan bağlantı yöntemini kullanabilirsiniz.

### Hazır doğrulama servisiniz varsa

```tsx
<OtpScreen
  email={email}
  retryAfterSeconds={30}
  verify={async (code, signal) => {
    const result = await myApi.verifyCode({ email, code, signal });
    return result.valid === true;
  }}
  resend={async signal => {
    const result = await myApi.sendCode({ email, signal });
    return result.waitSeconds;
  }}
  onBack={() => navigation.goBack()}
  onContinue={() => navigation.replace('NextStep')}
/>
```

Burada `myApi` ve `navigation` uygulamanızın kendi servisleridir. Bu örnek, sunucunun doğrulanmış durumu kendisinin sakladığı bir akış içindir. Kodun süresi, tek kullanımı, hangi kullanıcı ve işlem için üretildiği ve deneme sınırı sunucuda kontrol edilmelidir. Gerçek kodları, kimlik bilgilerini veya doğrulama kanıtlarını loglara ve URL'lere yazmayın. Demo kodunu üretime taşımayın.

## 4. Testler

| Komut | Kapsam |
| --- | --- |
| `npm run typecheck` | Kaynaklar, entegrasyon örneği ve TypeScript testleri |
| `npm test` | Hareket testleri ve her iki Jest projesi |
| `npm run test:ios` | iOS ayarlarıyla bileşen ve API testleri |
| `npm run test:android` | Android ayarlarıyla bileşen ve API testleri |
| `npm run e2e:ios` | iOS Simulator üzerinde Maestro akışı |
| `npm run e2e:android` | Android Emulator üzerinde Maestro akışı |

Jest testleri yerel animasyon katmanını ve yazı tipi yüklemeyi taklit eder. Başında sıfır olan kod, yapıştırma, çift gönderim, yanlış kod sonrası tekrar giriş, başarı kanıtı, ağ hatası, yeniden gönderim, 429, zaman aşımı ve ekrandan çıkış kontrol edilir. API testleri sahte HTTP yanıtlarıyla çalışır. GitHub Actions yapılandırması iki platform için tür kontrolünü, testleri ve Expo paketlemeyi çalıştırır.

### Cihaz üzerinde Maestro

[Maestro CLI](https://docs.maestro.dev/get-started/installing-maestro) ile sanal cihazı hazırlayın. Expo Go yerine `dev.duetotp.demo` kimliğiyle örnek uygulamayı kurun. Her platformda ilk komut tamamlandıktan sonra aynı cihaz açıkken ikinci komutu çalıştırın.

```bash
# macOS ve iOS Simulator
npx expo run:ios --configuration Release
npm run e2e:ios

# Android Emulator
npx expo run:android --variant release
npm run e2e:android
```

[Ortak cihaz senaryosu](.maestro/verify.yaml) başlangıç ekranından hatalı kodu, ikinci girişte başarıyı, giriş ekranına dönüşü ve geri düğmesini dener. Maestro ayrı çalıştırılır. Bulut önizlemesinde elle yapılan testler ile otomatik testler ayrı kapsamlardır.

## Referans

[Animasyon referansı](https://www.instagram.com/reel/DhKTclVJY2y/) · [Expo](https://docs.expo.dev/) · [Reanimated](https://docs.swmansion.com/react-native-reanimated/) · [Maestro](https://docs.maestro.dev/)
