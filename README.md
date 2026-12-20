# Duet OTP 1.1.1

React Native uygulamalarına eklenebilen altı haneli doğrulama ekranı. Kod kutuları doğrulama sırasında dönen bir halka oluşturur. Başarılı girişte onay rozeti görünür. Hatalı kodda kutular tekrar açılır.

**[iOS demosu](https://snack.expo.dev/BViy8ACSAxmTjoBTUHfTa?platform=ios) · [Android demosu](https://snack.expo.dev/BViy8ACSAxmTjoBTUHfTa?platform=android) · [Web demosu](https://snack.expo.dev/BViy8ACSAxmTjoBTUHfTa?platform=web)**

Snack’te **Tap to Start**, ardından **Send verification code** seçeneğini kullanın. Hata animasyonunu görmek için `187594`, başarılı doğrulama için `090810` girin. Demo e-posta göndermez. Yalnızca örnek veri kullanın.

| İhtiyaç | Dosya |
| --- | --- |
| Mevcut React Native uygulamasına entegrasyon | [OtpScreen](src/OtpScreen.tsx) ve [e-posta doğrulama örneği](examples/EmailVerification.tsx) |
| Backend bağlantısı | [HTTP istemcisi](src/client.ts) |
| Animasyonlar ve görünüm | [Hareket](src/motion.ts), [kod kutuları](src/Tiles.tsx), [zarf](src/Art.tsx) |
| Doğrulama durumları | [Verification](src/Verification.tsx) |
| Expo ile çalışan örnek uygulama | [App.tsx](App.tsx) |

## 1. Kütüphaneyi uygulamanıza ekleme

`react-native-duet-otp` yalnızca React ve React Native gerektirir. Kod kutularının hareketi React Native Animated ile iOS ve Android’de native sürücü üzerinde çalışır. Expo yalnızca demo ve test araçlarında kullanılır. Çizimler paketle birlikte gelen PNG dosyalarından, yazılar sistem yazı tipinden yüklenir. Kütüphanenin çalışma zamanında Expo, SVG modülü veya font kurulumu gerekmez.

### Paketi edinme

Hazır `react-native-duet-otp-1.1.1.tgz` dosyasını uygulamanızın kök dizinine koyun. Paket npm kayıt sisteminde yayımlanmadı. Arşivi kendiniz oluşturmak isterseniz bu deponun kökünde Node.js 24 ile aşağıdaki komutu çalıştırın. Paketleme için demo bağımlılıklarını kurmak gerekmez.

```bash
npm run pack:component
```

### React Native CLI ve Expo projelerinde ortak kurulum

Uygulamanızın kökünde çalıştırın. Bu sürüm React Native 0.88.2 ve React 19.3.0 ile paketlendi. Ek bir native modül, Babel eklentisi veya Pod kurulumu gerekmiyor. CI kullanıyorsanız TGZ dosyasını derleme ortamına da ekleyin.

```bash
npm install ./react-native-duet-otp-1.1.1.tgz
```

React Native CLI kullanıyorsanız Metro’yu `npx react-native start --reset-cache` ile başlatın. Ayrı bir terminalde `npx react-native run-ios` veya `npx react-native run-android` çalıştırın. Mevcut Expo projenizde `npx expo start --clear` yeterlidir.

## 2. Demo ve Expo Go

Bu deponun kökünde Node.js 24 LTS ile çalıştırın. Demo Expo SDK 58 kullanır. iOS için macOS ve Xcode, Android için Android SDK ve açık bir emülatör gerekir.

```bash
npm ci
npx expo start --clear
```

- Web için `npm run web`, yerel derlemeler için `npx expo run:android` veya `npx expo run:ios` kullanın.
- Önceki Snack bağlantısında `PlatformConstants` ve `Evaluating react-native-svg.js` gördüyseniz Expo Go’daki eski oturumu kapatıp bu sayfanın başındaki **yeni** bağlantıyı açın. Telefonda SDK 58 ile uyumlu Expo Go kullanın. Eski QR kod önceki sürümü açar.
- 1.1.1 sürümünün bileşeninde `react-native-svg` yüklenmez. Hata devam ederse yerel projede `npx expo install --check` ile SDK uyumunu kontrol edin. Snack bulut oturumları geçicidir ve hizmetin kullanım sınırlarına tabidir.

## 3. Kendi servisinize bağlama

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

### Backend sözleşmesi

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
| `npm test` | Hareket ve paket bağımlılığı testleri ile her iki Jest projesi |
| `npm run test:ios` | iOS ayarlarıyla bileşen ve API testleri |
| `npm run test:android` | Android ayarlarıyla bileşen ve API testleri |
| `npm run e2e:ios` | iOS Simulator üzerinde Maestro akışı |
| `npm run e2e:android` | Android Emulator üzerinde Maestro akışı |

Jest testleri React Native bileşenlerini JavaScript ortamında çalıştırır. Başında sıfır olan kod, yapıştırma, çift gönderim, yanlış kod sonrası tekrar giriş, başarı kanıtı, ağ hatası, yeniden gönderim, 429, zaman aşımı ve ekrandan çıkış kontrol edilir. API testleri sahte HTTP yanıtlarıyla çalışır. GitHub Actions yapılandırması iki platform için tür kontrolünü, testleri ve Expo paketlemeyi çalıştırır.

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

[Animasyon referansı](https://www.instagram.com/reel/DhKTclVJY2y/) · [Expo](https://docs.expo.dev/) · [React Native Animated](https://reactnative.dev/docs/animated) · [Maestro](https://docs.maestro.dev/)
