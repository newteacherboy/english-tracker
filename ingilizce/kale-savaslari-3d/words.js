// Built-in MEB-aligned fallback bank organized by grade & unit.
// When launched inside Diji Medu, live window.parent.masterKelimeHavuzu automatically overrides this!
const FALLBACK_ROWS = [
  // 5. Sınıf
  [5, 1, 'Hello!', 'Library', 'Kütüphane'], [5, 1, 'Hello!', 'Country', 'Ülke'], [5, 1, 'Hello!', 'Language', 'Dil'],
  [5, 1, 'Hello!', 'Science', 'Fen Bilimleri'], [5, 1, 'Hello!', 'Art', 'Resim'], [5, 1, 'Hello!', 'History', 'Tarih'],
  [5, 1, 'Hello!', 'Timetable', 'Ders Programı'], [5, 1, 'Hello!', 'Enjoy', 'Keyif Almak'],
  [5, 2, 'My Town', 'Bakery', 'Fırın'], [5, 2, 'My Town', 'Pharmacy', 'Eczane'], [5, 2, 'My Town', 'Hospital', 'Hastane'],
  [5, 2, 'My Town', 'Museum', 'Müze'], [5, 2, 'My Town', 'Toy Shop', 'Oyuncakçı'], [5, 2, 'My Town', 'Opposite', 'Karşısında'],
  [5, 2, 'My Town', 'Between', 'Arasında'], [5, 2, 'My Town', 'Turn Left', 'Sola Dön'],
  [5, 3, 'Games & Hobbies', 'Checkers', 'Dama'], [5, 3, 'Games & Hobbies', 'Chess', 'Satranç'], [5, 3, 'Games & Hobbies', 'Origami', 'Kağıt Katlama'],
  [5, 3, 'Games & Hobbies', 'Hiking', 'Doğa Yürüyüşü'], [5, 3, 'Games & Hobbies', 'Camping', 'Kamp Yapmak'], [5, 3, 'Games & Hobbies', 'Collect', 'Biriktirmek'],
  [5, 3, 'Games & Hobbies', 'Hide and Seek', 'Saklambaç'], [5, 3, 'Games & Hobbies', 'Dodgeball', 'Yakar Top'],
  [5, 4, 'Health', 'Headache', 'Baş Ağrısı'], [5, 4, 'Health', 'Fever', 'Ateş'], [5, 4, 'Health', 'Cough', 'Öksürük'],
  [5, 4, 'Health', 'Toothache', 'Diş Ağrısı'], [5, 4, 'Health', 'Blanket', 'Battaniye'], [5, 4, 'Health', 'Medicine', 'İlaç'],
  [5, 4, 'Health', 'Tissue', 'Mendil'], [5, 4, 'Health', 'Rest', 'Dinlenmek'],
  [5, 5, 'Movies', 'Brave', 'Cesur'], [5, 5, 'Movies', 'Clever', 'Zeki'], [5, 5, 'Movies', 'Friendly', 'Dost Canlısı'],
  [5, 5, 'Movies', 'Helpful', 'Yardımsever'], [5, 5, 'Movies', 'Strong', 'Güçlü'], [5, 5, 'Movies', 'Funny', 'Komik'],
  [5, 5, 'Movies', 'Honest', 'Dürüst'], [5, 5, 'Movies', 'Evil', 'Kötü'],

  // 6. Sınıf
  [6, 1, 'Life', 'Attend', 'Katılmak'], [6, 1, 'Life', 'Nap', 'Şekerleme'], [6, 1, 'Life', 'Errand', 'Ayak İşi'],
  [6, 1, 'Life', 'Diary', 'Günlük'], [6, 1, 'Life', 'Rest', 'Dinlenmek'], [6, 1, 'Life', 'Traditional', 'Geleneksel'],
  [6, 1, 'Life', 'Visit', 'Ziyaret Etmek'], [6, 1, 'Life', 'Homework', 'Ev Ödevi'],
  [6, 2, 'Yummy Breakfast', 'Breakfast', 'Kahvaltı'], [6, 2, 'Yummy Breakfast', 'Nutritious', 'Besleyici'], [6, 2, 'Yummy Breakfast', 'Croissant', 'Kruvasan'],
  [6, 2, 'Yummy Breakfast', 'Honey', 'Bal'], [6, 2, 'Yummy Breakfast', 'Jam', 'Reçel'], [6, 2, 'Yummy Breakfast', 'Cheese', 'Peynir'],
  [6, 2, 'Yummy Breakfast', 'Olive', 'Zeytin'], [6, 2, 'Yummy Breakfast', 'Pancake', 'Krep'],
  [6, 3, 'Downtown', 'Crowded', 'Kalabalık'], [6, 3, 'Downtown', 'Downtown', 'Şehir Merkezi'], [6, 3, 'Downtown', 'Skyscraper', 'Gökdelen'],
  [6, 3, 'Downtown', 'Traffic Jam', 'Trafik Sıkışıklığı'], [6, 3, 'Downtown', 'Quiet', 'Sessiz'], [6, 3, 'Downtown', 'Kiosk', 'Büfe'],
  [6, 3, 'Downtown', 'Feed', 'Beslemek'], [6, 3, 'Downtown', 'Village', 'Köy'],
  [6, 4, 'Weather & Emotions', 'Sunny', 'Güneşli'], [6, 4, 'Weather & Emotions', 'Cloudy', 'Bulutlu'], [6, 4, 'Weather & Emotions', 'Freezing', 'Dondurucu'],
  [6, 4, 'Weather & Emotions', 'Stormy', 'Fırtınalı'], [6, 4, 'Weather & Emotions', 'Windy', 'Rüzgarlı'], [6, 4, 'Weather & Emotions', 'Anxious', 'Endişeli'],
  [6, 4, 'Weather & Emotions', 'Moody', 'Karamsar'], [6, 4, 'Weather & Emotions', 'Scared', 'Korkmuş'],
  [6, 5, 'At the Fair', 'Roller Coaster', 'Hız Treni'], [6, 5, 'At the Fair', 'Ferris Wheel', 'Dönme Dolap'], [6, 5, 'At the Fair', 'Bumper Car', 'Çarpışan Araba'],
  [6, 5, 'At the Fair', 'Exciting', 'Heyecan Verici'], [6, 5, 'At the Fair', 'Frightening', 'Korkutucu'], [6, 5, 'At the Fair', 'Carousel', 'Atlıkarınca'],
  [6, 5, 'At the Fair', 'Ticket', 'Bilet'], [6, 5, 'At the Fair', 'Thrilling', 'Nefes Kesici'],

  // 7. Sınıf
  [7, 1, 'Appearance & Personality', 'Generous', 'Cömert'], [7, 1, 'Appearance & Personality', 'Selfish', 'Bencil'], [7, 1, 'Appearance & Personality', 'Punctual', 'Dakik'],
  [7, 1, 'Appearance & Personality', 'Stubborn', 'İnatçı'], [7, 1, 'Appearance & Personality', 'Outgoing', 'Dışa Dönük'], [7, 1, 'Appearance & Personality', 'Shy', 'Utangaç'],
  [7, 1, 'Appearance & Personality', 'Hardworking', 'Çalışkan'], [7, 1, 'Appearance & Personality', 'Patient', 'Sabırlı'], [7, 1, 'Appearance & Personality', 'Cheerful', 'Neşeli'],
  [7, 2, 'Sports', 'Archery', 'Okçuluk'], [7, 2, 'Sports', 'Equipment', 'Ekipman'], [7, 2, 'Sports', 'Spectator', 'Seyirci'],
  [7, 2, 'Sports', 'Medal', 'Madalya'], [7, 2, 'Sports', 'Defeat', 'Yenmek'], [7, 2, 'Sports', 'Achievement', 'Başarı'],
  [7, 2, 'Sports', 'Injury', 'Sakatlık'], [7, 2, 'Sports', 'Train', 'Antrenman Yapmak'],
  [7, 3, 'Biographies', 'Biography', 'Biyografi'], [7, 3, 'Biographies', 'Discover', 'Keşfetmek'], [7, 3, 'Biographies', 'Invent', 'İcat Etmek'],
  [7, 3, 'Biographies', 'Graduate', 'Mezun Olmak'], [7, 3, 'Biographies', 'Award', 'Ödül'], [7, 3, 'Biographies', 'Raise', 'Yetiştirmek'],
  [7, 3, 'Biographies', 'Brilliant', 'Parlak / Zeki'], [7, 3, 'Biographies', 'Alone', 'Yalnız'],
  [7, 4, 'Wild Animals', 'Mammal', 'Memeli'], [7, 4, 'Wild Animals', 'Reptile', 'Sürüngen'], [7, 4, 'Wild Animals', 'Extinct', 'Nesli Tükenmiş'],
  [7, 4, 'Wild Animals', 'Habitat', 'Yaşam Alanı'], [7, 4, 'Wild Animals', 'Prey', 'Av'], [7, 4, 'Wild Animals', 'Carnivore', 'Etçil'],
  [7, 4, 'Wild Animals', 'Jungle', 'Orman'], [7, 4, 'Wild Animals', 'Survive', 'Hayatta Kalmak'],
  [7, 5, 'Television', 'Documentary', 'Belgesel'], [7, 5, 'Television', 'Commercial', 'Reklam'], [7, 5, 'Television', 'Quiz Show', 'Bilgi Yarışması'],
  [7, 5, 'Television', 'Director', 'Yönetmen'], [7, 5, 'Television', 'Episode', 'Bölüm'], [7, 5, 'Television', 'Remote Control', 'Kumanda'],
  [7, 5, 'Television', 'Prefer', 'Tercih Etmek'], [7, 5, 'Television', 'Amusing', 'Eğlenceli'],

  // 8. Sınıf
  [8, 1, 'Friendship', 'Trust', 'Güvenmek'], [8, 1, 'Friendship', 'Support', 'Desteklemek'], [8, 1, 'Friendship', 'Count On', 'Güvenmek'],
  [8, 1, 'Friendship', 'Apologize', 'Özür Dilemek'], [8, 1, 'Friendship', 'Accept', 'Kabul Etmek'], [8, 1, 'Friendship', 'Refuse', 'Reddetmek'],
  [8, 1, 'Friendship', 'Back Up', 'Arka Çıkmak'], [8, 1, 'Friendship', 'Buddy', 'Kanka / Dost'],
  [8, 2, 'Teen Life', 'Awesome', 'Harika'], [8, 2, 'Teen Life', 'Ridiculous', 'Saçma'], [8, 2, 'Teen Life', 'Unbearable', 'Katlanılmaz'],
  [8, 2, 'Teen Life', 'Trendy', 'Moda'], [8, 2, 'Teen Life', 'Impressive', 'Etkileyici'], [8, 2, 'Teen Life', 'Snob', 'Züppe'],
  [8, 2, 'Teen Life', 'Casual', 'Günlük'], [8, 2, 'Teen Life', 'Terrific', 'Müthiş'],
  [8, 3, 'In The Kitchen', 'Boil', 'Haşlamak'], [8, 3, 'In The Kitchen', 'Chop', 'Doğramak'], [8, 3, 'In The Kitchen', 'Peel', 'Soymak'],
  [8, 3, 'In The Kitchen', 'Sprinkle', 'Serpmek'], [8, 3, 'In The Kitchen', 'Ingredient', 'Malzeme'], [8, 3, 'In The Kitchen', 'Spicy', 'Baharatlı'],
  [8, 3, 'In The Kitchen', 'Knead', 'Yoğurmak'], [8, 3, 'In The Kitchen', 'Dice', 'Küp Doğramak'],
  [8, 4, 'On The Phone', 'Confirm', 'Onaylamak'], [8, 4, 'On The Phone', 'Available', 'Müsait'], [8, 4, 'On The Phone', 'Hold On', 'Hatta Kal'],
  [8, 4, 'On The Phone', 'Put Through', 'Bağlamak'], [8, 4, 'On The Phone', 'Memo', 'Kısa Not'], [8, 4, 'On The Phone', 'Extension', 'Dahili Hat'],
  [8, 4, 'On The Phone', 'Contact', 'İletişim Kurmak'], [8, 4, 'On The Phone', 'Engaged', 'Meşgul'],
  [8, 5, 'The Internet', 'Addict', 'Bağımlı'], [8, 5, 'The Internet', 'Attachment', 'Dosya Eki'], [8, 5, 'The Internet', 'Upload', 'Yüklemek'],
  [8, 5, 'The Internet', 'Download', 'İndirmek'], [8, 5, 'The Internet', 'Browser', 'Tarayıcı'], [8, 5, 'The Internet', 'Password', 'Şifre'],
  [8, 5, 'The Internet', 'Confirm', 'Doğrulamak'], [8, 5, 'The Internet', 'Account', 'Hesap']
];

let externalRows = null;

function normalizeRow(r) {
  if (!r) return null;
  if (Array.isArray(r)) {
    return {
      grade: Number(r[0]),
      unit: Number(r[1]),
      unitName: String(r[2] || `Ünite ${r[1]}`),
      en: String(r[3] || '').trim(),
      tr: String(r[4] || '').trim()
    };
  }
  const grade = Number(r.sinif ?? r.grade);
  const unit = Number(r.unite ?? r.unit);
  const en = String(r.ingilizce ?? r.en ?? '').trim();
  const tr = String(r.turkce ?? r.tr ?? '').trim();
  const unitName = String(r.unit_name ?? r.unitName ?? `Ünite ${unit}`).trim();
  if (!grade || !unit || !en || !tr) return null;
  // Filter out very long full sentences so smartboard word buttons stay crisp and fast to read
  if (en.length > 34 || tr.length > 38) return null;
  return { grade, unit, unitName, en, tr };
}

export function setExternalBank(rows) {
  if (!Array.isArray(rows) || !rows.length) return false;
  const cleaned = rows.map(normalizeRow).filter(Boolean);
  if (cleaned.length < 12) return false;
  externalRows = cleaned;
  return true;
}

function getAllRows() {
  if (externalRows && externalRows.length) return externalRows;
  // Try reading directly from same-origin parent Diji Medu window if embedded
  try {
    if (window.parent && window.parent !== window && Array.isArray(window.parent.masterKelimeHavuzu) && window.parent.masterKelimeHavuzu.length) {
      if (setExternalBank(window.parent.masterKelimeHavuzu)) return externalRows;
    }
  } catch {}
  return FALLBACK_ROWS.map(normalizeRow);
}

export function getAvailableGrades() {
  const set = new Set(getAllRows().map(r => r.grade));
  return [...set].sort((a, b) => a - b);
}

export function getUnitsForGrade(grade) {
  const g = Number(grade);
  const map = new Map();
  for (const r of getAllRows()) {
    if (r.grade !== g) continue;
    if (!map.has(r.unit)) map.set(r.unit, { unit: r.unit, name: r.unitName, count: 0 });
    map.get(r.unit).count += 1;
  }
  return [...map.values()].sort((a, b) => a.unit - b.unit);
}

export function getFilteredUniquePool(grade, selectedUnits = []) {
  const rows = getAllRows();
  const unitSet = new Set((selectedUnits || []).map(Number));
  const useAllUnits = unitSet.size === 0;
  const seen = new Set();
  const out = [];

  for (const r of rows) {
    if (grade !== 'all' && r.grade !== Number(grade)) continue;
    if (grade !== 'all' && !useAllUnits && !unitSet.has(r.unit)) continue;
    const key = `${r.en.toLowerCase()}|${r.tr.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ en: r.en, tr: r.tr, grade: r.grade, unit: r.unit });
  }
  return out;
}
