/* Kaartdata voor het bestelsysteem. Bron: _bouw/catalogus.json (hizmetgestel.nl, sep 2026).
   foto: er staat een eigen productfoto in assets/img/gerechten/[id].webp */
window.KAART = [
  { key: 'doner', naam: 'Döner', items: [
    { id: 'durum-doner', naam: 'Dürüm Döner', prijs: 7.00, foto: true, opties: [{ groep: 'Maak hem compleet', max: 4, keuzes: [
      { naam: 'Kaas', meerprijs: 2.00 }, { naam: 'Mix vlees', meerprijs: 2.00 }, { naam: 'Bakje saus', meerprijs: 0.50 }, { naam: 'Extra vlees', meerprijs: 2.50 }] }] },
    { id: 'broodje-doner', naam: 'Broodje Döner', prijs: 7.00, foto: true, opties: [{ groep: 'Maak hem compleet', max: 4, keuzes: [
      { naam: 'Kaas', meerprijs: 2.00 }, { naam: 'Mix vlees', meerprijs: 2.00 }, { naam: 'Bakje saus', meerprijs: 0.50 }, { naam: 'Extra vlees', meerprijs: 2.50 }] }] },
    { id: 'mega-broodje-doner', naam: 'Mega Broodje Döner', prijs: 10.00, foto: true },
    { id: 'stokbrood-doner', naam: 'Stokbrood Döner', prijs: 8.00, foto: true, opties: [{ groep: 'Maak hem compleet', max: 4, keuzes: [
      { naam: 'Kaas', meerprijs: 2.00 }, { naam: 'Mix vlees', meerprijs: 2.00 }, { naam: 'Bakje saus', meerprijs: 0.50 }, { naam: 'Extra vlees', meerprijs: 2.00 }] }] },
    { id: 'donerbox', naam: 'Dönerbox', prijs: 7.50, foto: true },
    { id: 'kapsalon', naam: 'Kapsalon', prijs: 9.00, foto: true },
    { id: 'schotel', naam: 'Schotel', prijs: 13.00, foto: true },
    { id: 'pain-frites', naam: 'Pain Frites', prijs: 8.50, foto: true }
  ] },
  { key: 'turkse-pizza', naam: 'Turkse pizza', items: [
    { id: 'turkse-pizza', naam: 'Turkse Pizza', prijs: 5.50, foto: true },
    { id: 'turkse-pizza-doner', naam: 'Turkse Pizza met Döner', prijs: 8.50, foto: true }
  ] },
  { key: 'broodjes', naam: 'Broodjes', items: [
    { id: 'broodje-gezond', naam: 'Broodje Gezond', prijs: 7.00, foto: true },
    { id: 'broodje-de-lux', naam: 'Broodje De Lux', prijs: 10.00, foto: true },
    { id: 'broodje-tonijn', naam: 'Broodje Tonijn', prijs: 7.00, foto: true },
    { id: 'falafel-durum', naam: 'Falafel Dürüm', prijs: 7.00, foto: true },
    { id: 'kumru-feta', naam: 'Kumru feta', prijs: 3.50 },
    { id: 'kumru-sucuk', naam: 'Kumru sucuk', prijs: 3.50 }
  ] },
  { key: 'bakkerij', naam: 'Uit de bakkerij', items: [
    { id: 'simit', naam: 'Simit', prijs: 1.00 },
    { id: 'gozleme', naam: 'Gözleme', prijs: 3.00 },
    { id: 'su-borek', naam: 'Su Börek', prijs: 3.00 },
    { id: 'borek-kip', naam: 'Börek kip', prijs: 3.00 },
    { id: 'borek-kalfs', naam: 'Börek kalfs', prijs: 3.00 },
    { id: 'fetakaas-broodje', naam: 'Fetakaas broodje', prijs: 3.00 },
    { id: 'fetakaas-spinazie', naam: 'Fetakaas met spinazie', prijs: 3.00 },
    { id: 'pizza-tonijn', naam: 'Pizza tonijn', prijs: 2.50 },
    { id: 'pizza-sucuk', naam: 'Pizza sucuk', prijs: 2.50 },
    { id: 'pizza-veggie', naam: 'Pizza veggie', prijs: 2.50 }
  ] },
  { key: 'snacks-soep', naam: 'Snacks en soep', items: [
    { id: 'linzensoep', naam: 'Linzensoep', prijs: 5.00, foto: true },
    { id: 'frietje-saus', naam: 'Frietje met saus', prijs: 5.00, foto: true },
    { id: 'frikandel', naam: 'Frikandel', prijs: 3.00 },
    { id: 'mexicano', naam: 'Mexicano', prijs: 3.50 }
  ] }
];
