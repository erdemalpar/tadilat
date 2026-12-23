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
  // Listenin izi: bu tarayıcıda değişiklik yapılıp yapılmadığını anlamak için
  const duz = v => v && typeof v === 'object' && !Array.isArray(v) ? '{' + Object.keys(v).sort().map(k => k + ':' + duz(v[k])).join() + '}' : JSON.stringify(v);
  const iz = v => { let h = 5381; for (const c of duz(v)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h; };
  const ILK_IZ = 724004035; // iz kaydı tutulmadan önce yayımlanan ilk liste
  let yeniListe = null;
  const listeYukle = k => yaz({ kayitlar: k, fotolar: {}, temel: iz(k) });
  // Liste bu tarayıcıda değiştirilmediyse depodaki son hali gelir; değiştirildiyse korunur ve yenisi düğmeyle sunulur
  const ilkVeri = (async () => {
    try {
      const y = await fetch('baslangic.json', { cache: 'no-cache' }); if (!y.ok) return;
      const k = (await y.json())?.kayitlar; if (!k) return;
      if (!localStorage.getItem(ANAHTAR)) return listeYukle(k);
      const v = oku(), temel = v.temel ?? ILK_IZ;
      if (iz(k) === temel || iz(k) === iz(v.kayitlar)) return;
      if (iz(v.kayitlar) === temel) listeYukle(k); else yeniListe = k;
    } catch { /* bağlantı yoksa bu tarayıcıdaki kayıtlarla açılır */ }
  })();
  window.claude = { use: async ad => { if (ad !== 'db') return null; try { await ilkVeri; } catch { return null; } return db; } };
  window.defterFoto = n => { const f = oku().fotolar?.['defter' + n]; return typeof f === 'string' && f.startsWith('data:image/') ? f : 'defter' + n + '.jpg'; };

  addEventListener('DOMContentLoaded', () => {
    const kutu = document.getElementById('yedek'), durum = document.getElementById('yedekdurum'), dosya = document.getElementById('yedekdosya');
    kutu.hidden = false;
    const guncel = document.getElementById('guncelle');
    ilkVeri.then(() => { guncel.hidden = !yeniListe; });
    guncel.onclick = () => {
      if (!confirm('Bu tarayıcıda yaptığınız değişiklikler silinip yayımlanan son liste yüklenecek. Devam edilsin mi?')) return;
      listeYukle(yeniListe); yeniListe = null; guncel.hidden = true; durum.textContent = 'Son liste yüklendi.';
    };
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
        yaz({ kayitlar: v.kayitlar, fotolar: v.fotolar && typeof v.fotolar === 'object' ? v.fotolar : {}, temel: v.temel });
        durum.textContent = 'Yedek yüklendi.';
      } catch { durum.textContent = 'Bu dosya yüklenemedi. Uygulamadan alınmış bir yedek seçin.'; }
    };
  });
}
