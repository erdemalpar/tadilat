// Claude dışında (ör. GitHub Pages) kayıtları bu tarayıcının localStorage alanında tutar.
// Sayfanın beklediği db arayüzünün küçük bir karşılığıdır; veriler hiçbir sunucuya gitmez.
if (!window.claude?.use) {
  const ANAHTAR = 'tadilat-butcesi-v1';
  const dinleyenler = new Set();
  const oku = () => {
    try { const v = JSON.parse(localStorage.getItem(ANAHTAR)); return v && typeof v.kayitlar === 'object' && v.kayitlar ? v : { kayitlar: {}, fotolar: {} }; }
    catch { return { kayitlar: {}, fotolar: {} }; }
  };
  const haberVer = () => dinleyenler.forEach(f => f());
  const yaz = v => { localStorage.setItem(ANAHTAR, JSON.stringify(v)); haberVer(); };
  const degistir = f => { const v = oku(); f(v.kayitlar); yaz(v); };
  const dinle = f => { dinleyenler.add(f); f(); return () => dinleyenler.delete(f); };
  addEventListener('storage', e => { if (e.key === ANAHTAR) haberVer(); });

  const db = {
    doc: yol => ({
      set: async veri => degistir(k => { k[yol] = veri; }),
      update: async veri => degistir(k => { if (!k[yol]) throw new Error('Kayıt yok'); k[yol] = { ...k[yol], ...veri }; }),
      delete: async () => degistir(k => { delete k[yol]; }),
      onSnapshot: f => dinle(() => { const d = oku().kayitlar[yol]; f({ exists: !!d, data: () => d }); }),
    }),
    collection: ad => ({
      onSnapshot: f => dinle(() => {
        const k = oku().kayitlar;
        f({ metadata: { fromCache: false }, docs: Object.keys(k).filter(y => y.startsWith(ad + '/')).map(y => ({ id: y.slice(ad.length + 1), data: () => k[y] })) });
      }),
    }),
  };
  // Bu tarayıcıda hiç kayıt yoksa depodaki başlangıç verisiyle açılır
  const ilkVeri = (async () => {
    if (localStorage.getItem(ANAHTAR)) return;
    try {
      const y = await fetch('baslangic.json'); if (!y.ok) return;
      const v = await y.json(); if (v?.kayitlar && !localStorage.getItem(ANAHTAR)) yaz({ kayitlar: v.kayitlar, fotolar: {} });
    } catch { /* başlangıç verisi olmadan boş açılır */ }
  })();
  window.claude = { use: async ad => { if (ad !== 'db') return null; try { await ilkVeri; } catch { return null; } return db; } };
  window.defterFoto = n => { const f = oku().fotolar?.['defter' + n]; return typeof f === 'string' && f.startsWith('data:image/') ? f : 'defter' + n + '.jpg'; };

  addEventListener('DOMContentLoaded', () => {
    const kutu = document.getElementById('yedek'), durum = document.getElementById('yedekdurum'), dosya = document.getElementById('yedekdosya');
    kutu.hidden = false;
    document.getElementById('yedekal').onclick = () => {
      const a = document.createElement('a'), t = new Date(), iki = n => String(n).padStart(2, '0');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(oku())], { type: 'application/json' }));
      a.download = `tadilat-yedek-${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    document.getElementById('yedekyukle').onclick = () => dosya.click();
    dosya.onchange = async () => {
      const f = dosya.files[0]; dosya.value = ''; if (!f) return;
      try {
        const v = JSON.parse(await f.text());
        const uygun = v && v.kayitlar && typeof v.kayitlar === 'object' && Object.entries(v.kayitlar).every(([y, d]) => /^(kalemler|katki|ayar)\/[\w-]+$/.test(y) && d && typeof d === 'object');
        if (!uygun) throw 0;
        if (Object.keys(oku().kayitlar).length && !confirm('Bu tarayıcıdaki kayıtların yerine yedektekiler geçecek. Devam edilsin mi?')) return;
        yaz({ kayitlar: v.kayitlar, fotolar: v.fotolar && typeof v.fotolar === 'object' ? v.fotolar : {} });
        durum.textContent = 'Yedek yüklendi.';
      } catch { durum.textContent = 'Bu dosya yüklenemedi. Uygulamadan alınmış bir yedek seçin.'; }
    };
  });
}
