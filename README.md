# Tadilat bütçesi

Malzeme ve işçilik kalemlerini, ödemeleri, indirimleri ve kişilerden toplanacak parayı hesaplayan tek sayfalık web uygulaması. Derleme adımı yoktur.

Adres: https://erdemalpar.github.io/tadilat/

## Dosyalar

- `index.html`: uygulamanın kendisi
- `yerel.js`: kayıtları tarayıcıda (`localStorage`) tutar, yedek alır ve yükler
- `baslangic.json`: sayfa bir tarayıcıda ilk kez açıldığında yüklenen kalemler
- `defter1.jpg`, `defter2.jpg`: ustanın defter sayfaları

## Veriler

Sayfada yapılan değişiklikler yalnızca o tarayıcıda durur, bu depoya yazılmaz ve cihazlar arasında eşitlenmez. Başka bir cihaza taşımak için sayfanın altındaki **Yedek al** ve **Yedek yükle** düğmelerini kullanın.

`baslangic.json` değişince, listede kendi değişikliği olmayan tarayıcılar yeni listeyi kendiliğinden alır. Değişiklik yapılmış tarayıcılarda kayıtlar korunur ve sayfanın altında **Yeni liste var, yükle** düğmesi çıkar.
