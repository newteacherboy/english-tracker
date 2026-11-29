/**
 * Papi Hazine Avı — Connected 6-Island, 100-Level Mystery Saga ("Altın Pusula'nın Sırrı")
 * - Every island connects directly into the next with a joyful finale & cliffhanger.
 * - Real discovery & detective clue-tracking (players find clues, combine English hints, solve mysteries).
 * - Preserves all 100 level IDs (`island[1-6]_level[1-20]`), XP/star/badge & entitlement rules intact.
 */

export const LAUNCH_AT_ISO = '2026-12-10T19:00:00+03:00';
export const LAUNCH_AT_MS  = Date.parse(LAUNCH_AT_ISO);

export const ISLANDS = [
  {
    id: 'papagan-adasi',
    index: 1,
    name: 'Papağan Adası',
    enName: 'Parrot Island',
    storyGenre: 'Gündelik Yaşam & Gizli Mektup',
    subtitle: 'Sabah hazırlığı, köy bahçesi ve kulübede bulunan gizemli harita',
    levelCount: 10,
    requiresPro: false,
    accent: '#18b8d4',
    badgeId: 'badge_parrot_island',
    badgeName: 'Papağan Adası Kaşifi',
    badgeIcon: '🦜',
    compassPiece: { id: 'compass_piece_1', number: 1, name: '1. Altın Pusula Parçası', enName: 'Golden Compass Shard I', icon: '🧭' },
    finale: {
      title: 'Papağan Adası Gizemi Çözüldü!',
      enLine: 'You found the first piece of the Golden Compass! Look—a glowing green feather!',
      trLine: 'Altın Pusula\'nın 1. parçasını buldun! Sandığın içinden parlayan yeşil bir tüy çıktı!',
      nextTeaserEn: 'Follow the green feathers to the Emerald Forest!',
      nextTeaserTr: 'Yeşil tüyler seni Zümrüt Ormanı\'ndaki kayıp toteme çağırıyor...'
    }
  },
  {
    id: 'zumrut-ormani',
    index: 2,
    name: 'Zümrüt Ormanı',
    enName: 'Emerald Forest',
    storyGenre: 'Gizli Dedektif · Kayıp Totemin İzi',
    subtitle: 'Parlayan ayak izleri, gizli parşömenler ve elemeli dedektiflik',
    levelCount: 15,
    requiresPro: false,
    accent: '#2fb869',
    badgeId: 'badge_emerald_forest',
    badgeName: 'Zümrüt Orman Dedektifi',
    badgeIcon: '🌿',
    compassPiece: { id: 'compass_piece_2', number: 2, name: '2. Altın Pusula Parçası', enName: 'Golden Compass Shard II', icon: '🧭' },
    finale: {
      title: 'Kayıp Zümrüt Totem Kurtarıldı!',
      enLine: 'Case solved! The emerald totem shines again, and you earned Compass Shard II!',
      trLine: 'Dava çözüldü! Zümrüt totem yeniden parlıyor ve 2. Pusula Parçası senin!',
      nextTeaserEn: 'Wait... a sea bottle washed ashore: The lighthouse at Coral Bay is dark!',
      nextTeaserTr: 'Dur bir dakika! Totemin altından deniz kokulu bir şişe çıktı: Mercan Körfezi feneri sönmüş!'
    }
  },
  {
    id: 'mercan-korfezi',
    index: 3,
    name: 'Mercan Körfezi',
    enName: 'Coral Bay',
    storyGenre: 'Şişedeki Mesajlar & Sönen Fener',
    subtitle: 'Kıyıdaki şişe mektupları, İngilizce yön tarifleri ve deniz feneri',
    levelCount: 15,
    requiresPro: false,
    accent: '#ff7058',
    badgeId: 'badge_coral_bay',
    badgeName: 'Mercan Kaptanı',
    badgeIcon: '🐚',
    compassPiece: { id: 'compass_piece_3', number: 3, name: '3. Altın Pusula Parçası', enName: 'Golden Compass Shard III', icon: '🧭' },
    finale: {
      title: 'Mercan Feneri Yeniden Yandı!',
      enLine: 'The lighthouse beam cuts across the ocean! You unlocked Compass Shard III!',
      trLine: 'Deniz feneri yeniden yandı ve 3. Pusula Parçası açıldı!',
      nextTeaserEn: 'Look across the sea—the light beam reveals a hidden pyramid in the Lost City!',
      nextTeaserTr: 'Fenerin ışık huzmesi denizin ötesindeki Kayıp Şehir piramidini aydınlattı!'
    }
  },
  {
    id: 'kayip-sehir',
    index: 4,
    name: 'Kayıp Şehir',
    enName: 'Lost City',
    storyGenre: 'Antik Bilmeceler & Rün Şifreleri',
    subtitle: 'Işıklı rün sütunları, antik bilmeceler ve piramidin gizli odası',
    levelCount: 20,
    requiresPro: true,
    accent: '#d99a2b',
    badgeId: 'badge_lost_city',
    badgeName: 'Kayıp Şehir Bilgini',
    badgeIcon: '🏛️',
    compassPiece: { id: 'compass_piece_4', number: 4, name: '4. Altın Pusula Parçası', enName: 'Golden Compass Shard IV', icon: '🧭' },
    finale: {
      title: 'Kayıp Şehir Şifresi Çözüldü!',
      enLine: 'The pyramid seal opened! Compass Shard IV is yours!',
      trLine: 'Antik piramidin mührü açıldı ve 4. Pusula Parçası senin oldu!',
      nextTeaserEn: 'Inside is a frozen map: A friend is lost in the Crystal Mountains!',
      nextTeaserTr: 'İçeriden buz tutmuş bir yardım çağrısı çıktı: Kristal Dağları\'nda bir kaşif kaybolmuş!'
    }
  },
  {
    id: 'kristal-daglari',
    index: 5,
    name: 'Kristal Dağları',
    enName: 'Crystal Mountains',
    storyGenre: 'Kar Fırtınasında Kurtarma Görevi',
    subtitle: 'Kaşif çadırı, hava durumu ipuçları ve son pusula parçası',
    levelCount: 20,
    requiresPro: true,
    accent: '#7a5cff',
    badgeId: 'badge_crystal_mountains',
    badgeName: 'Kristal Kurtarıcı',
    badgeIcon: '💎',
    compassPiece: { id: 'compass_piece_5', number: 5, name: '5. Altın Pusula Parçası', enName: 'Golden Compass Shard V', icon: '🧭' },
    finale: {
      title: '5/5 Altın Pusula Birleşti!',
      enLine: 'The explorer camp is safe and all five shards unite into the Golden Compass!',
      trLine: 'Kaşif kampı kurtarıldı! 5 parça havada birleşip Efsanevi Altın Pusula oldu!',
      nextTeaserEn: 'The Golden Compass points straight to the Ancient Temple for the Grand Finale!',
      nextTeaserTr: 'Birleşen Altın Pusula, büyük final için Antik Tapınak\'a altın bir ışık gönderiyor!'
    }
  },
  {
    id: 'antik-tapinak',
    index: 6,
    name: 'Antik Tapınak',
    enName: 'Ancient Temple',
    storyGenre: 'Büyük Final · Altın Pusula\'nın Sırrı',
    subtitle: 'Tüm becerilerin birleştiği kadim tapınak ve büyük hazine odası',
    levelCount: 20,
    requiresPro: true,
    accent: '#f5b82e',
    badgeId: 'badge_ancient_temple',
    badgeName: 'Büyük Hazine Ustası',
    badgeIcon: '👑',
    compassPiece: { id: 'compass_master', number: 6, name: 'Efsanevi Altın Pusula', enName: 'Master Golden Compass', icon: '👑' },
    finale: {
      title: 'Büyük Destan Tamamlandı · Usta Kaşif!',
      enLine: 'You solved the Secret of the Golden Compass and opened the Grand Temple!',
      trLine: 'Tebrikler! Altın Pusula\'nın büyük sırrını çözdün ve Antik Tapınak hazinesini açtın!',
      nextTeaserEn: 'You are now a Master Explorer of Diji-Medu! Replay any island for perfect stars!',
      nextTeaserTr: 'Artık Diji-Medu\'nun Usta Kaşifisin! İstediğin adayı kusursuz yıldız için tekrar keşfedebilirsin.'
    }
  }
];

export function computeExplorerLevel(totalXp) {
  let level = 1;
  let needed = 20;
  let rem = Math.max(0, totalXp);
  while (level < 50 && rem >= needed) {
    rem -= needed;
    level++;
    needed = Math.round(20 + (level - 1) * 8);
  }
  return { level, currentXp: rem, nextLevelXp: needed, totalXp };
}

// ─── Handcrafted Story-Driven Signature Levels 1–3 on Island 1 ──────────────
const HANDCRAFTED_ISLAND_1 = [
  {
    id: 'island1_level1',
    globalNumber: 1,
    islandId: 'papagan-adasi',
    number: 1,
    title: 'Sabah Hazırlığı ve Gizli Mektup',
    enTitle: 'Morning Prep & Secret Letter',
    mood: 'default',
    spawn: { x: 2.0, z: 29.5, facing: Math.PI },
    chestPos: { x: 6.5, z: -13.5 },
    locksMagicGate: false,
    storyIntro: {
      speaker: 'Papi',
      en: 'Good morning! Strange footprints appeared outside my cottage. Let us explore and find the first clue!',
      tr: 'Günaydın! Kulübemin önünde gizemli ayak izleri belirdi. Hadi adayı gezip ilk ipucunu kendimiz bulalım!'
    },
    storyCliffhanger: {
      icon: '📜',
      en: 'A torn map inside the chest says: "Cross the river bridge to find the hidden orchard!"',
      tr: 'Sandıktan yırtık bir harita çıktı: "Gizli bahçe için nehir köprüsünden geç!"'
    },
    rewardCollectible: {
      id: 'relic_1_1', name: 'Eski Mektup Mührü', enName: 'Old Letter Seal', icon: '📜',
      description: 'Kulübedeki gizemli mektubun balmumu mührü — büyük maceranın başlangıcı!'
    },
    props: [
      { id: 'clue_tracks_1', model: 'footprint_trail', color: '#4ef7ff', x: 1.6, z: 16.0, label: 'Glowing Footprints', tr: 'parlayan ayak izleri', isClue: true },
      { id: 'clue_scroll_1', model: 'clue_scroll', color: '#ffd978', x: -5.8, z: 4.2, label: 'Secret Scroll', tr: 'gizli parşömen', isClue: true },
      { id: 'blue_key',   model: 'key', color: '#2196ff', emissive: '#0c4fa8', x: -3.5, z: 8.5,  label: 'Blue Key',   tr: 'mavi anahtar' },
      { id: 'red_key',    model: 'key', color: '#ff3b3b', emissive: '#991212', x: 6.2,  z: 12.2, label: 'Red Key',    tr: 'kırmızı anahtar' },
      { id: 'yellow_key', model: 'key', color: '#ffd426', emissive: '#9c7800', x: -1.8, z: -1.5, label: 'Yellow Key', tr: 'sarı anahtar' },
      { id: 'flower_1',   model: 'flower', color: '#ff5ea0', x: 5.5,  z: 6.2,  label: 'Pink Flower',   tr: 'pembe çiçek' },
      { id: 'flower_2',   model: 'flower', color: '#ff9633', x: -2.8, z: -5.2, label: 'Orange Flower', tr: 'turuncu çiçek' },
      { id: 'flower_3',   model: 'flower', color: '#a866ff', x: 11.2, z: 4.5,  label: 'Purple Flower', tr: 'mor çiçek' }
    ],
    missions: [
      {
        id: 'm1_tracks', type: 'collect',
        prompt: 'Inspect the glowing footprints on the path.',
        hintTr: 'İskeleden yukarı doğru yürü ve patikadaki parlayan ayak izlerini (footprints) incele.',
        targetIds: ['clue_tracks_1'], actionAnim: 'collect',
        clueEn: 'Clue #1: Someone dropped a secret scroll on the west side of the path.',
        clueTr: 'İpucu #1: Birisi patikanın batı tarafında gizli bir parşömen düşürmüş.'
      },
      {
        id: 'm1_scroll', type: 'collect',
        prompt: 'Find the secret scroll.',
        hintTr: 'İpucunu hatırla! Patikanın batısındaki gizli parşömeni (secret scroll) kendin bul.',
        targetIds: ['clue_scroll_1'], actionAnim: 'collect',
        clueEn: 'Clue #2: The cottage key is NOT red and NOT yellow. Find the blue key!',
        clueTr: 'İpucu #2: Kulübe anahtarı kırmızı veya sarı DEĞİL — mavi anahtarı (blue key) bul!'
      },
      {
        id: 'm1_key', type: 'collect', isDeduction: true,
        prompt: 'Solve the clue: Find the key that is NOT red and NOT yellow.',
        hintTr: 'Parşömendeki ipucunu çöz: Kırmızı ve sarı olmayan anahtar hangisi? Mavi anahtarı (blue key) bul!',
        targetIds: ['blue_key'], distractorIds: ['red_key', 'yellow_key'], carryOnCollect: true, actionAnim: 'collect'
      },
      { id: 'm1_door', type: 'interact_landmark', landmark: 'door', prompt: 'Open the wooden door of the cottage.', hintTr: 'Doğudaki kulübenin ahşap kapısına (wooden door) git ve anahtarla aç.', pos: { x: 11.2, z: -0.6 }, radius: 3.0, actionAnim: 'openDoor' },
      { id: 'm1_flowers', type: 'collect_count', count: 3, prompt: 'Collect three flowers for the white rabbit.', hintTr: 'Çayırdaki üç çiçeği (three flowers) toplayıp tavşana götür.', targetIds: ['flower_1', 'flower_2', 'flower_3'], actionAnim: 'collect' },
      {
        id: 'm1_rabbit', type: 'interact_landmark', landmark: 'rabbit',
        prompt: 'Ask the white rabbit for the chest location.',
        hintTr: 'Zıplayan beyaz tavşanı (white rabbit) bul ve gizli sandığın yerini öğren.',
        pos: { x: 8.8, z: -11.5 }, radius: 2.8, actionAnim: 'collect',
        clueEn: 'Rabbit says: "I saw a shiny chest right behind the bushes near me!"',
        clueTr: 'Tavşan diyor ki: "Hemen yakınımdaki çalıların arkasında parlayan bir sandık gördüm!"'
      },
      { id: 'm1_chest', type: 'open_chest', prompt: 'Open the hidden treasure chest.', hintTr: 'Tavşanın tarif ettiği gizli hazine sandığını (treasure chest) aç!', pos: { x: 6.5, z: -13.5 }, radius: 2.8, actionAnim: 'openChest' }
    ]
  },
  {
    id: 'island1_level2',
    globalNumber: 2,
    islandId: 'papagan-adasi',
    number: 2,
    title: 'Nehir Köprüsü ve Bahçe İpucu',
    enTitle: 'River Bridge & Orchard Clue',
    mood: 'noon',
    spawn: { x: 2.0, z: 14.5, facing: Math.PI },
    chestPos: { x: -17.5, z: -6.5 },
    locksMagicGate: false,
    storyIntro: {
      speaker: 'Papi',
      en: 'The torn map points west! Cross the wooden bridge, gather daily items, and look for the next scroll.',
      tr: 'Yırtık harita batıyı gösteriyor! Ahşap köprüden geç, gündelik eşyaları yerleştir ve sıradaki ipucunu bul.'
    },
    storyCliffhanger: {
      icon: '🪶',
      en: 'You found an emerald note: "At sunset, light the lantern and go to the waterfall!"',
      tr: 'Zümrüt bir not buldun: "Gün batımında feneri al ve şelaleye git!"'
    },
    rewardCollectible: {
      id: 'relic_1_2', name: 'Zümrüt Tüy', enName: 'Emerald Feather', icon: '🪶',
      description: 'Nehir Köprüsü dedektif ödülü — şelale gizeminin habercisi!'
    },
    props: [
      { id: 'clue_scroll_2', model: 'clue_scroll', color: '#ffd978', x: -16.8, z: 4.5, label: 'Bridge Scroll', tr: 'köprü parşömeni', isClue: true },
      { id: 'red_apple',    model: 'apple', color: '#e82525', x: -17.8, z: 6.8,  label: 'Red Apple',    tr: 'kırmızı elma' },
      { id: 'green_apple',  model: 'apple', color: '#68cf34', x: -16.5, z: -1.5, label: 'Green Apple',  tr: 'yeşil elma' },
      { id: 'yellow_apple', model: 'apple', color: '#f5cb24', x: 16.5,  z: 3.5,  label: 'Yellow Apple', tr: 'sarı elma' },
      { id: 'blue_book',    model: 'book',  color: '#256ae0', x: 0.5,   z: 18.2, label: 'Blue Book',    tr: 'mavi kitap' },
      { id: 'shell_1',      model: 'seashell', color: '#ffc9a6', x: -12.5, z: 18.5, label: 'Seashell', tr: 'deniz kabuğu' },
      { id: 'shell_2',      model: 'seashell', color: '#ffd9b8', x: -3.5,  z: 24.5, label: 'Seashell', tr: 'deniz kabuğu' },
      { id: 'shell_3',      model: 'seashell', color: '#ffbfa0', x: 8.8,   z: 22.8, label: 'Seashell', tr: 'deniz kabuğu' }
    ],
    missions: [
      {
        id: 'm2_bridge_clue', type: 'collect',
        prompt: 'Cross the wooden bridge and read the scroll on the left.',
        hintTr: 'Batıdaki kemerli ahşap köprüden geç, sol taraftaki gizli parşömeni bul.',
        targetIds: ['clue_scroll_2'], actionAnim: 'collect',
        clueEn: 'Clue: Bring the RED apple (not green, not yellow) back to the cottage!',
        clueTr: 'İpucu: Yeşil ya da sarı değil, KIRMIZI elmayı (red apple) kulübeye götür!'
      },
      { id: 'm2_apple', type: 'collect', isDeduction: true, prompt: 'Find the apple from the clue: NOT green and NOT yellow.', hintTr: 'İpucuna göre yeşil ve sarı olmayan kırmızı elmayı (red apple) bul.', targetIds: ['red_apple'], distractorIds: ['green_apple', 'yellow_apple'], carryOnCollect: true, actionAnim: 'collect' },
      { id: 'm2_house', type: 'deliver_landmark', landmark: 'cottage', prompt: 'Bring the apple to the house.', hintTr: 'Elmayı doğudaki kulübeye (house) götür.', pos: { x: 11.2, z: -0.6 }, radius: 3.2, actionAnim: 'openDoor' },
      { id: 'm2_book_take', type: 'collect', prompt: 'Pick up the blue diary book near the beach.', hintTr: 'Sahil yakınındaki mavi günlük kitabını (blue book) al.', targetIds: ['blue_book'], carryOnCollect: true, actionAnim: 'collect' },
      { id: 'm2_book_table', type: 'deliver_landmark', landmark: 'table', prompt: 'Put the book on the wooden table.', hintTr: 'Kitabı piknik masasının (table) üzerine bırak.', pos: { x: 7.8, z: 3.6 }, radius: 2.8, placePropOnTable: true, actionAnim: 'collect' },
      { id: 'm2_shells', type: 'collect_count', count: 3, prompt: 'Collect three seashells along the sandy shore.', hintTr: 'Güney kumsalı boyunca üç deniz kabuğu (three seashells) topla.', targetIds: ['shell_1', 'shell_2', 'shell_3'], actionAnim: 'collect' },
      { id: 'm2_chest', type: 'open_chest', prompt: 'Open the hidden orchard chest.', hintTr: 'Köprünün karşı kıyısındaki gizli sandığı aç!', pos: { x: -17.5, z: -6.5 }, radius: 2.8, actionAnim: 'openChest' }
    ]
  },
  {
    id: 'island1_level3',
    globalNumber: 3,
    islandId: 'papagan-adasi',
    number: 3,
    title: 'Gün Batımı Şelalesi ve Sihirli Kapı',
    enTitle: 'Sunset Waterfall & Magic Gate',
    mood: 'sunset',
    spawn: { x: 1.5, z: 12.0, facing: Math.PI },
    chestPos: { x: 6.5, z: -22.2 },
    locksMagicGate: true,
    storyIntro: {
      speaker: 'Papi',
      en: 'Sunset is here! The note told us to bring a lantern to the waterfall. What is hidden behind the magic gate?',
      tr: 'Gün batımı geldi! Not bize feneri alıp şelaleye gitmemizi söyledi. Sihirli kapının ardında ne gizli?'
    },
    storyCliffhanger: {
      icon: '🗺️',
      en: 'The ancient gate opened! Seven more secrets remain before we claim Compass Shard I!',
      tr: 'Antik geçit açıldı! 1. Altın Pusula Parçası\'na ulaşmak için haritanın derinliklerine ilerle!'
    },
    rewardCollectible: {
      id: 'relic_1_3', name: 'Papağan Adası Haritası', enName: 'Parrot Island Map', icon: '🗺️',
      description: 'Antik geçidi açan kaşiflerin efsanevi ada haritası!'
    },
    props: [
      { id: 'gold_lantern', model: 'lantern', color: '#f5b832', x: 5.8,   z: 1.5,   label: 'Golden Lantern', tr: 'altın fener' },
      { id: 'clue_tracks_3', model: 'footprint_trail', color: '#4ef7ff', x: -10.8, z: -11.2, label: 'Waterfall Footprints', tr: 'şelale ayak izleri', isClue: true },
      { id: 'yellow_key3',  model: 'key',     color: '#ffd82b', emissive: '#997500', x: -15.5, z: -10.5, label: 'Yellow Key', tr: 'sarı anahtar' },
      { id: 'blue_key3',    model: 'key',     color: '#2196ff', emissive: '#0c4fa8', x: -3.2,  z: -11.2, label: 'Blue Key',   tr: 'mavi anahtar' },
      { id: 'crystal_1',    model: 'crystal', color: '#42f2ff', x: 3.5,   z: -20.2, label: 'Blue Crystal',   tr: 'mavi kristal' },
      { id: 'crystal_2',    model: 'crystal', color: '#64ffda', x: 9.5,   z: -20.0, label: 'Cyan Crystal',   tr: 'turkuaz kristal' },
      { id: 'crystal_3',    model: 'crystal', color: '#a878ff', x: 6.5,   z: -15.5, label: 'Purple Crystal', tr: 'mor kristal' }
    ],
    missions: [
      { id: 'm3_lantern', type: 'collect', prompt: 'Find the golden lantern before dark.', hintTr: 'Hava kararmadan altın feneri (golden lantern) bul ve al.', targetIds: ['gold_lantern'], carryOnCollect: true, actionAnim: 'collect' },
      {
        id: 'm3_waterfall', type: 'collect',
        prompt: 'Inspect the glowing footprints near the waterfall.',
        hintTr: 'Zıplama taşlarından veya köprüden geçip şelalenin (waterfall) önündeki parlayan izleri incele.',
        targetIds: ['clue_tracks_3'], actionAnim: 'collect',
        clueEn: 'Clue: The magic gate unlocks with the YELLOW key, NOT the blue key!',
        clueTr: 'İpucu: Sihirli kapı mavi değil, SARI anahtarla (yellow key) açılır!'
      },
      { id: 'm3_key', type: 'collect', isDeduction: true, prompt: 'Solve the clue: Find the key that is NOT blue.', hintTr: 'Şelale kıyısında mavi olmayan sarı anahtarı (yellow key) bul.', targetIds: ['yellow_key3'], distractorIds: ['blue_key3'], carryOnCollect: true, actionAnim: 'collect' },
      { id: 'm3_arch', type: 'deliver_landmark', landmark: 'magic_gate', prompt: 'Open the ancient magic gate.', hintTr: 'Sarı anahtarı meşaleli antik taş kemere (magic gate) götür.', pos: { x: 6.5, z: -17.2 }, radius: 3.2, actionAnim: 'openDoor' },
      { id: 'm3_crystals', type: 'collect_count', count: 3, prompt: 'Collect three glowing crystals inside the courtyard.', hintTr: 'Açılan antik avludaki üç kristali (three crystals) topla.', targetIds: ['crystal_1', 'crystal_2', 'crystal_3'], actionAnim: 'collect' },
      { id: 'm3_chest', type: 'open_chest', prompt: 'Open the ancient treasure chest.', hintTr: 'Antik kemerin arkasındaki hazine sandığını aç!', pos: { x: 6.5, z: -22.2 }, radius: 2.8, actionAnim: 'openChest' }
    ]
  }
];

// ─── Island-Specific Story Arcs & Level Titles for All 97 Remaining Levels ──
const LEVEL_THEMES = {
  'papagan-adasi': [
    ['Mercan Koyu', 'Coral Cove'], ['Palmiye Patikası', 'Palm Trail'], ['Rüzgarlı İskele', 'Windy Pier'],
    ['Gizli Bahçe', 'Secret Garden'], ['Korsan Gözetlemesi', 'Pirate Lookout'], ['Altın Kumsal', 'Golden Shore'], ['Ada Finali: 1. Pusula Parçası', 'Island Finale: Compass Shard I']
  ],
  'zumrut-ormani': [
    ['Kayıp Totem Vakası', 'Missing Totem Case'], ['Parlayan İzler', 'Glowing Footprints'], ['Mantar Şifresi', 'Mushroom Code'],
    ['Yağmur Kanyonu', 'Rain Canyon'], ['Yosunlu Tanık', 'Mossy Witness'], ['Zümrüt Şelale', 'Emerald Falls'],
    ['Ulu Ağaç Notu', 'Elder Tree Note'], ['Orman Kulübesi', 'Forest Cabin'], ['Kelebek Çayırı', 'Butterfly Meadow'],
    ['Sisli Köprü', 'Misty Bridge'], ['Gece Feneri', 'Night Lantern'], ['Gizli Geçit', 'Hidden Pass'],
    ['Zümrüt Anahtar', 'Emerald Key'], ['Antik Kökler', 'Ancient Roots'], ['Orman Finali: 2. Pusula Parçası', 'Forest Finale: Compass Shard II']
  ],
  'mercan-korfezi': [
    ['Sönen Deniz Feneri', 'Dark Lighthouse'], ['İlk Şişe Mektubu', 'First Bottle Message'], ['Pembe Mercanlar', 'Pink Corals'],
    ['Yelkenli Limanı', 'Sailboat Harbor'], ['İnci Sahili', 'Pearl Beach'], ['Dalga Köprüsü', 'Wave Bridge'],
    ['Yıldız Kabukları', 'Star Shells'], ['Kaptan Günlüğü', 'Captain Diary'], ['Turkuaz Boğaz', 'Turquoise Strait'],
    ['Mercan Bahçesi', 'Coral Garden'], ['Gelgit Taşları', 'Tide Stones'], ['Fener Nöbeti', 'Beacon Watch'],
    ['Mavi Mağara', 'Blue Grotto'], ['Denizci Sandığı', 'Sailor Chest'], ['Körfez Finali: 3. Pusula Parçası', 'Bay Finale: Compass Shard III']
  ],
  'kayip-sehir': [
    ['Kum Kapısı', 'Sand Gate'], ['Güneş Piramidi', 'Sun Pyramid'], ['Dikilitaş Bilmecesi', 'Obelisk Riddle'],
    ['Vaha Köprüsü', 'Oasis Bridge'], ['Altın Tablet', 'Golden Tablet'], ['Antik Pazar', 'Ancient Market'],
    ['Rünlü Kemer', 'Rune Arch'], ['Çöl Feneri', 'Desert Lantern'], ['Kayıp Kütüphane', 'Lost Library'],
    ['Sfenks Bahçesi', 'Oasis Orchard'], ['Meşaleli Avlu', 'Torch Courtyard'], ['Kanyon Geçidi', 'Canyon Crossing'],
    ['Kraliyet Anahtarı', 'Royal Key'], ['Gizli Hazine', 'Hidden Vault'], ['Kehribar Yolu', 'Amber Road'],
    ['Kum Fırtınası', 'Dune Breeze'], ['Yıldız Gözlemevi', 'Star Terrace'], ['Taş Muhafız', 'Stone Guardian'],
    ['Firavun Mührü', 'Sun Seal'], ['Şehir Finali: 4. Pusula Parçası', 'City Finale: Compass Shard IV']
  ],
  'kristal-daglari': [
    ['Buzlu Yardım Çağrısı', 'Frozen SOS'], ['Ametist Vadisi', 'Amethyst Valley'], ['Buzul Köprüsü', 'Glacier Bridge'],
    ['Kuzey Işıkları', 'Aurora Peak'], ['Kuvars Mağarası', 'Quartz Cave'], ['Çam Korusu', 'Pine Grove'],
    ['Donmuş Şelale', 'Frozen Waterfall'], ['Kristal Anahtar', 'Crystal Key'], ['Kaşif Çadırı', 'Explorer Camp'],
    ['Parlayan Dikitler', 'Shining Spires'], ['Gümüş Tavşan', 'Snow Rabbit'], ['Rüzgar Sırtı', 'Wind Ridge'],
    ['Mavi Prizma', 'Blue Prism'], ['Buz Taşları', 'Ice Stepping Stones'], ['Yıldız Feneri', 'Starlight Lantern'],
    ['Zirve Tabelası', 'Summit Signpost'], ['Sihirli Geçit', 'Mystic Gate'], ['Elmas Avlu', 'Diamond Court'],
    ['Buzul Hazinesi', 'Glacier Vault'], ['Dağ Finali: 5. Pusula Parçası', 'Mountain Finale: Compass Shard V']
  ],
  'antik-tapinak': [
    ['Altın Pusula Kapısı', 'Compass Gate'], ['Obsidyen Avlu', 'Obsidian Court'], ['Altın Sütunlar', 'Golden Columns'],
    ['Alev Meşaleleri', 'Flame Braziers'], ['Bilgelik Kitabı', 'Book of Wisdom'], ['Tapınak Köprüsü', 'Temple Bridge'],
    ['Rünlü Kapı', 'Runic Gate'], ['Zümrüt Sunak', 'Emerald Altar'], ['Şelale Tapınağı', 'Waterfall Shrine'],
    ['Muhafız Yolu', 'Guardian Path'], ['Kraliyet Feneri', 'Royal Lantern'], ['Kutsal Kristaller', 'Sacred Crystals'],
    ['Üç Anahtar Sınavı', 'Three Keys Trial'], ['Gizli Sığınak', 'Inner Sanctum'], ['Altın Meyve', 'Golden Fruit'],
    ['Gökkuşağı Çiçeği', 'Rainbow Blossoms'], ['Efsanevi Geçit', 'Legendary Arch'], ['Büyük Sınav', 'Grand Trial'],
    ['Kadim Mühür', 'Ancient Seal'], ['Büyük Final: Tapınağın Sırrı', 'Grand Finale: Secret of the Temple']
  ]
};

const ISLAND_STORY_STYLE = {
  'papagan-adasi': {
    clueModel: 'clue_scroll', clueLabel: 'Secret Scroll', clueTr: 'gizli parşömen',
    introEn: (n) => `Chapter ${n}: Let us pack our daily items and follow the island clues!`,
    introTr: (n) => `Bölüm ${n}: Günlük eşyaları hazırlayalım ve adadaki gizli ipuçlarını kendi başımıza bulalım!`,
    cliffEn: 'Another piece of the island mystery fits together! What awaits ahead?',
    cliffTr: 'Ada gizeminin bir parçası daha yerine oturdu! Acaba ileride ne saklı?'
  },
  'zumrut-ormani': {
    clueModel: 'footprint_trail', clueLabel: 'Glowing Footprints', clueTr: 'parlayan ayak izleri',
    introEn: (n) => `Detective Case #${n}: Fresh tracks in the Emerald Forest! Find the clues to track the missing totem.`,
    introTr: (n) => `Dedektif Vakası #${n}: Zümrüt Ormanı'nda taze izler var! İpuçlarını bulup kayıp totemin izini sür.`,
    cliffEn: 'The footprints lead deeper into the emerald trees... we are getting closer to the totem!',
    cliffTr: 'Ayak izleri zümrüt ağaçların derinliklerine uzanıyor... kayıp toteme çok yaklaştık!'
  },
  'mercan-korfezi': {
    clueModel: 'bottle_message', clueLabel: 'Bottle Message', clueTr: 'şişede mektup',
    introEn: (n) => `Harbor Log #${n}: A new bottle washed onto Coral Bay! Read the directions carefully.`,
    introTr: (n) => `Liman Günlüğü #${n}: Mercan Körfezi'ne yeni bir şişe vurdu! İngilizce yön tarifini çöz.`,
    cliffEn: 'One more lighthouse crystal clue found! Soon the bay will shine again.',
    cliffTr: 'Deniz feneri için bir ipucu daha çözüldü! Yakında körfez yeniden aydınlanacak.'
  },
  'kayip-sehir': {
    clueModel: 'rune_pillar', clueLabel: 'Ancient Rune Pillar', clueTr: 'antik rün sütunu',
    introEn: (n) => `Ancient Riddle #${n}: Decode the glowing rune pillar and unlock the pyramid path!`,
    introTr: (n) => `Antik Bilmece #${n}: Parlayan rün sütununun şifresini çöz ve piramit yolunu aç!`,
    cliffEn: 'A stone seal clicked open in the distance! What secret lies inside the pyramid?',
    cliffTr: 'Uzakta bir taş mühür açıldı! Piramidin içinde hangi sır yatıyor?'
  },
  'kristal-daglari': {
    clueModel: 'camp_tent', clueLabel: 'Explorer Camp', clueTr: 'kaşif çadırı',
    introEn: (n) => `Rescue Mission #${n}: It is cold in the Crystal Mountains! Check the camp clue and bring the right supplies.`,
    introTr: (n) => `Kurtarma Görevi #${n}: Kristal Dağları çok soğuk! Kamptaki ipucunu oku ve doğru malzemeyi ulaştır.`,
    cliffEn: 'The camp fire burns brighter! The final compass shard is almost within reach!',
    cliffTr: 'Kamp ateşi daha güçlü yanıyor! Son pusula parçasına çok az kaldı!'
  },
  'antik-tapinak': {
    clueModel: 'rune_pillar', clueLabel: 'Sacred Rune Pillar', clueTr: 'kutsal rün sütunu',
    introEn: (n) => `Temple Trial #${n}: Your Golden Compass is glowing! Combine every skill you learned.`,
    introTr: (n) => `Tapınak Sınavı #${n}: Altın Pusula parlıyor! 5 adada öğrendiğin tüm becerileri birleştir.`,
    cliffEn: 'The Golden Temple trembles softly—the Grand Chamber is almost open!',
    cliffTr: 'Altın Tapınak hafifçe titredi—Büyük Hazine Odası açılmak üzere!'
  }
};

const RELIC_ICONS = ['🧭', '🪶', '🗺️', '🐚', '🔮', '👑', '💎', '🏺', '🗝️', '🌟', '🛡️', '📜'];

const COLOR_VARIANTS = [
  { name: 'blue',   tr: 'mavi',    hex: '#2196ff', em: '#0c4fa8' },
  { name: 'red',    tr: 'kırmızı', hex: '#ef3333', em: '#991212' },
  { name: 'yellow', tr: 'sarı',    hex: '#ffd426', em: '#9c7800' },
  { name: 'green',  tr: 'yeşil',   hex: '#3fd44e', em: '#167322' },
  { name: 'purple', tr: 'mor',     hex: '#a65eff', em: '#4e1699' }
];

const SAFE_SPOTS = [
  { x: -3.5, z: 8.5 }, { x: 6.2, z: 11.8 }, { x: -2.2, z: -2.5 },
  { x: 5.2, z: 6.4 },  { x: -16.8, z: 5.5 }, { x: -15.8, z: -2.2 },
  { x: 16.2, z: 3.2 }, { x: 0.8, z: 16.5 },  { x: -5.5, z: 15.2 },
  { x: 9.2, z: 14.2 }, { x: -3.5, z: -10.5 },{ x: 3.8, z: -11.5 }
];

const CHEST_SPOTS = [
  { x: 6.5, z: -13.5 }, { x: -17.5, z: -6.5 }, { x: 6.5, z: -22.2 },
  { x: 15.2, z: -9.5 }, { x: -4.2, z: 18.2 }
];

const SPAWN_SPOTS = [
  { x: 2.0, z: 19.5, facing: Math.PI },
  { x: -2.0, z: 15.5, facing: Math.PI },
  { x: 4.5, z: 14.0, facing: Math.PI }
];

function buildProceduralLevel(island, islandIdx, localNum, globalNum) {
  const seed = globalNum * 37 + islandIdx * 101;
  const pickSpot = (idx) => SAFE_SPOTS[(seed + idx * 3) % SAFE_SPOTS.length];
  const moods = ['default', 'noon', 'sunset'];
  const mood = moods[(localNum - 1) % 3];
  const isFinale = (localNum === island.levelCount);
  const style = ISLAND_STORY_STYLE[island.id] || ISLAND_STORY_STYLE['papagan-adasi'];

  const themeList = LEVEL_THEMES[island.id] || [];
  const themePair = themeList[(localNum - (island.index === 1 ? 4 : 1)) % Math.max(1, themeList.length)] || [`Keşif ${localNum}`, `Discovery ${localNum}`];

  const keyTarget = COLOR_VARIANTS[globalNum % COLOR_VARIANTS.length];
  const keyDist1  = COLOR_VARIANTS[(globalNum + 1) % COLOR_VARIANTS.length];
  const keyDist2  = COLOR_VARIANTS[(globalNum + 2) % COLOR_VARIANTS.length];

  const fruitTarget = COLOR_VARIANTS[(globalNum + 2) % 4];
  const fruitDist   = COLOR_VARIANTS[(globalNum + 3) % 4];

  const collectSets = [
    { model: 'flower',   enPl: 'flowers',   trPl: 'çiçek',        label: 'Flower',   hex: '#ff5ea0' },
    { model: 'seashell', enPl: 'seashells', trPl: 'deniz kabuğu', label: 'Seashell', hex: '#ffcba8' },
    { model: 'crystal',  enPl: 'crystals',  trPl: 'kristal',      label: 'Crystal',  hex: '#47f0ff' }
  ];
  const cSet = collectSets[globalNum % collectSets.length];

  const sClue = pickSpot(9);
  const s0 = pickSpot(0), s1 = pickSpot(1), s2 = pickSpot(2);
  const s3 = pickSpot(3), s4 = pickSpot(4);
  const s5 = pickSpot(5), s6 = pickSpot(6), s7 = pickSpot(7);
  const s8 = pickSpot(8);

  const locksGate = isFinale || (localNum % 2 === 0);
  const chestPos = locksGate ? { x: 6.5, z: -22.2 } : CHEST_SPOTS[globalNum % CHEST_SPOTS.length];
  const spawn = (island.id === 'papagan-adasi' || island.id === 'mercan-korfezi') && localNum % 3 === 1
    ? { x: 2.0, z: 28.5, facing: Math.PI }
    : SPAWN_SPOTS[globalNum % SPAWN_SPOTS.length];

  const props = [
    { id: 'story_clue', model: style.clueModel, color: '#ffd978', x: sClue.x, z: sClue.z, label: style.clueLabel, tr: style.clueTr, isClue: true },
    { id: 'k_ok', model: 'key', color: keyTarget.hex, emissive: keyTarget.em, x: s0.x, z: s0.z, label: `${keyTarget.name.toUpperCase()} Key`, tr: `${keyTarget.tr} anahtar` },
    { id: 'k_d1', model: 'key', color: keyDist1.hex,  emissive: keyDist1.em,  x: s1.x, z: s1.z, label: `${keyDist1.name.toUpperCase()} Key`,  tr: `${keyDist1.tr} anahtar` },
    { id: 'k_d2', model: 'key', color: keyDist2.hex,  emissive: keyDist2.em,  x: s2.x, z: s2.z, label: `${keyDist2.name.toUpperCase()} Key`,  tr: `${keyDist2.tr} anahtar` },
    { id: 'f_ok', model: 'apple', color: fruitTarget.hex, x: s3.x, z: s3.z, label: `${fruitTarget.name.toUpperCase()} Apple`, tr: `${fruitTarget.tr} elma` },
    { id: 'f_d1', model: 'apple', color: fruitDist.hex,   x: s4.x, z: s4.z, label: `${fruitDist.name.toUpperCase()} Apple`,   tr: `${fruitDist.tr} elma` },
    { id: 'c_1',  model: cSet.model, color: cSet.hex, x: s5.x, z: s5.z, label: cSet.label, tr: cSet.trPl },
    { id: 'c_2',  model: cSet.model, color: cSet.hex, x: s6.x, z: s6.z, label: cSet.label, tr: cSet.trPl },
    { id: 'c_3',  model: cSet.model, color: cSet.hex, x: s7.x, z: s7.z, label: cSet.label, tr: cSet.trPl },
    { id: 'item_carry', model: globalNum % 2 === 0 ? 'book' : 'lantern', color: '#256ae0', x: s8.x, z: s8.z, label: globalNum % 2 === 0 ? 'Book' : 'Golden Lantern', tr: globalNum % 2 === 0 ? 'kitap' : 'altın fener' }
  ];

  // Add glowing Compass Piece relic in the world on Island Finale levels!
  if (isFinale) {
    props.push({
      id: 'compass_shard_prop',
      model: 'compass_piece',
      color: '#ffd23b',
      emissive: '#b57b00',
      x: 6.5,
      z: -19.8,
      label: island.compassPiece.enName,
      tr: island.compassPiece.name,
      isClue: true
    });
  }

  // Detective Clue Discovery Step (teaches elimination deduction!)
  const clueMission = {
    id: 'm_story_clue',
    type: 'collect',
    prompt: `Explore the island and inspect the ${style.clueLabel.toLowerCase()}.`,
    hintTr: `Adayı keşfet ve ${style.clueTr} (${style.clueLabel.toLowerCase()}) ipucunu kendin bul.`,
    targetIds: ['story_clue'],
    actionAnim: 'collect',
    clueEn: `Clue: The real key is NOT ${keyDist1.name} and NOT ${keyDist2.name}!`,
    clueTr: `İpucu: Gerçek anahtar ${keyDist1.tr} ve ${keyDist2.tr} DEĞİL!`
  };

  const zoneTask = globalNum % 3 === 0
    ? { id: 'm_zone', type: 'reach_zone', prompt: 'Follow the trail to the waterfall.', hintTr: 'İzi takip edip kuzeybatıdaki şelalenin (waterfall) önüne git.', pos: { x: -10.8, z: -11.2 }, radius: 3.6 }
    : globalNum % 3 === 1
      ? { id: 'm_zone', type: 'reach_zone', prompt: 'Cross the wooden bridge to check the other side.', hintTr: 'Batıdaki kemerli ahşap köprüden (wooden bridge) karşıya geç.', pos: { x: -16.5, z: 2.2 }, radius: 3.4 }
      : {
          id: 'm_zone', type: 'interact_landmark', landmark: 'rabbit',
          prompt: 'Ask the white rabbit for a witness clue.',
          hintTr: 'Beyaz tavşanı (white rabbit) bul ve görgü tanığı ipucunu dinle.',
          pos: { x: 8.8, z: -11.5 }, radius: 2.8, actionAnim: 'collect',
          clueEn: `Rabbit says: "Watch out! Take the ${fruitTarget.name} apple, not the ${fruitDist.name} one!"`,
          clueTr: `Tavşan diyor ki: "Dikkat! ${fruitDist.tr} değil, ${fruitTarget.tr} elmayı al!"`
        };

  const gateOrSanctuaryTask = locksGate
    ? { id: 'm_gate', type: 'deliver_landmark', landmark: 'magic_gate', prompt: 'Unlock the ancient magic gate.', hintTr: 'Anahtarı antik taş kemere (magic gate) götür ve kilidi aç.', pos: { x: 6.5, z: -17.2 }, radius: 3.2, actionAnim: 'openDoor' }
    : { id: 'm_sanctuary', type: 'deliver_landmark', landmark: 'cottage', prompt: island.index >= 4 ? 'Bring the key to the sanctuary.' : 'Bring the key to the house.', hintTr: 'Anahtarı doğudaki yapıya götür.', pos: { x: 11.0, z: -0.6 }, radius: 3.4, actionAnim: 'openDoor' };

  const carryName = globalNum % 2 === 0 ? 'book' : 'golden lantern';
  const carryTr   = globalNum % 2 === 0 ? 'kitabı' : 'altın feneri';

  const useDetectivePrompt = (island.index >= 2 || localNum % 2 === 0);
  const keyMission = {
    id: 'm_key', type: 'collect', isDeduction: useDetectivePrompt,
    prompt: useDetectivePrompt
      ? `Solve the clue: Find the key that is NOT ${keyDist1.name} and NOT ${keyDist2.name}.`
      : `Find the ${keyTarget.name} key.`,
    hintTr: `İpucunu hatırla: ${keyDist1.tr} ve ${keyDist2.tr} olmayan ${keyTarget.tr} anahtarı (${keyTarget.name} key) bul.`,
    targetIds: ['k_ok'], distractorIds: ['k_d1', 'k_d2'], carryOnCollect: true, actionAnim: 'collect'
  };

  const missions = [
    clueMission,
    keyMission,
    gateOrSanctuaryTask,
    zoneTask,
    {
      id: 'm_fruit', type: 'collect', isDeduction: island.index === 2 || island.index === 4,
      prompt: (island.index === 2 || island.index === 4)
        ? `Pick the apple that is NOT ${fruitDist.name}.`
        : `Find the ${fruitTarget.name} apple.`,
      hintTr: `${fruitDist.tr} olmayan ${fruitTarget.tr} elmayı (${fruitTarget.name} apple) bul.`,
      targetIds: ['f_ok'], distractorIds: ['f_d1'], carryOnCollect: false, actionAnim: 'collect'
    },
    {
      id: 'm_take_item', type: 'collect',
      prompt: `Pick up the ${carryName}.`,
      hintTr: `Yerdeki ${carryTr} (${carryName}) al.`,
      targetIds: ['item_carry'], carryOnCollect: true, actionAnim: 'collect'
    },
    {
      id: 'm_put_table', type: 'deliver_landmark', landmark: 'table',
      prompt: `Put the ${carryName} on the table.`,
      hintTr: `Eşyayı ahşap masanın (table) üzerine koy.`,
      pos: { x: 7.8, z: 3.6 }, radius: 2.8, placePropOnTable: globalNum % 2 === 0, actionAnim: 'collect'
    },
    {
      id: 'm_count', type: 'collect_count', count: 3,
      prompt: `Collect three ${cSet.enPl}.`,
      hintTr: `Adadaki üç ${cSet.trPl} (three ${cSet.enPl}) topla.`,
      targetIds: ['c_1', 'c_2', 'c_3'], actionAnim: 'collect'
    }
  ];

  if (isFinale) {
    missions.push({
      id: 'm_compass_shard',
      type: 'collect',
      prompt: `Claim ${island.compassPiece.enName} inside the courtyard!`,
      hintTr: `Açılan kutsal avluda parlayan ${island.compassPiece.name} parçasını al!`,
      targetIds: ['compass_shard_prop'],
      carryOnCollect: true,
      actionAnim: 'collect',
      clueEn: island.finale.nextTeaserEn,
      clueTr: island.finale.nextTeaserTr
    });
  }

  missions.push({
    id: 'm_chest', type: 'open_chest',
    prompt: isFinale ? 'Open the Grand Island Finale Chest!' : 'Open the treasure chest.',
    hintTr: 'Hazine sandığını (treasure chest) aç!',
    pos: chestPos, radius: 2.8, actionAnim: 'openChest'
  });

  // Keep 6–8 well-paced story steps per level (cap at 8 to align with Supabase p_stars 0..8 validation!)
  let finalMissions = globalNum <= 25
    ? missions.filter((m) => m.id !== 'm_take_item' && m.id !== 'm_put_table')
    : missions;
  if (finalMissions.length > 8) {
    finalMissions = finalMissions.filter((m) => m.id !== 'm_take_item' && m.id !== 'm_put_table').slice(0, 8);
  }

  return {
    id: `island${island.index}_level${localNum}`,
    globalNumber: globalNum,
    islandId: island.id,
    number: localNum,
    isIslandFinale: isFinale,
    title: themePair[0],
    enTitle: themePair[1],
    mood,
    spawn,
    chestPos,
    locksMagicGate: locksGate,
    storyIntro: {
      speaker: 'Papi',
      en: isFinale ? `Grand Finale of ${island.enName}! Solve the final mystery to claim ${island.compassPiece.enName}!` : style.introEn(localNum),
      tr: isFinale ? `${island.name} Büyük Finali! Son gizemi çöz ve ${island.compassPiece.name} ödülünü kazan!` : style.introTr(localNum)
    },
    storyCliffhanger: isFinale
      ? { icon: island.compassPiece.icon, en: island.finale.nextTeaserEn, tr: island.finale.nextTeaserTr }
      : { icon: '🔍', en: style.cliffEn, tr: style.cliffTr },
    rewardCollectible: isFinale
      ? {
          id: island.compassPiece.id,
          name: island.compassPiece.name,
          enName: island.compassPiece.enName,
          icon: island.compassPiece.icon,
          description: island.finale.trLine
        }
      : {
          id: `relic_${island.index}_${localNum}`,
          name: `${island.name} Yadigârı #${localNum}`,
          enName: `${island.enName} Relic #${localNum}`,
          icon: RELIC_ICONS[globalNum % RELIC_ICONS.length],
          description: `${island.name} ${localNum}. Bölüm kaşif koleksiyon parçası.`
        },
    props,
    missions: finalMissions
  };
}

// Build complete 100-level connected saga across all 6 islands!
export const ALL_LEVELS = [];
{
  let globalNum = 1;
  ISLANDS.forEach((isl, islIdx) => {
    for (let localNum = 1; localNum <= isl.levelCount; localNum++) {
      if (isl.index === 1 && localNum <= 3) {
        ALL_LEVELS.push(HANDCRAFTED_ISLAND_1[localNum - 1]);
      } else {
        ALL_LEVELS.push(buildProceduralLevel(isl, islIdx, localNum, globalNum));
      }
      globalNum++;
    }
  });
}

export function getLevelsForIsland(islandId) {
  return ALL_LEVELS.filter((l) => l.islandId === islandId);
}

export function getLevelById(levelId) {
  return ALL_LEVELS.find((l) => l.id === levelId) || null;
}

export function getNextLevel(levelId) {
  const cur = getLevelById(levelId);
  if (!cur) return null;
  return ALL_LEVELS.find((l) => l.globalNumber === cur.globalNumber + 1) || null;
}
