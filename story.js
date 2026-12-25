'use strict';

// 《餘光之城｜冬夜的四盞燈》故事、場景、紀念品、長椅對話與聖誕起源手札資料
// 完整保留《餘光之城》互動邏輯：星光指引(M)、三格羅盤、Bes四格輪盤(B)、四分頁背包(J)、長椅同行、雙擊瞬移。
// 嚴守世界規則：僅使用「星葉微擊」「星步瞬移」「引光術」，Bes 陪伴不偵察，隱性學習並容許試錯。

window.XMAS_DATA = {
 codex: [
  {
   id: 'evergreen',
   title: '① 冬至的常青枝',
   era: '古羅馬農神節 · 北歐耶魯節',
   summary: '在「聖誕節」定名之前，人們已在一年黑夜最長的冬至點起燭火與冬至原木（Yule Log），並把隆冬依然翠綠的冷杉與冬青帶進屋裡。古羅馬的農神節（Saturnalia）也會互贈蠟燭與小禮——提醒彼此，再長的寒夜終會迎來日照回升。'
  },
  {
   id: 'dec25',
   title: '② 十二月廿五的星光',
   era: '西元四世紀 · 羅馬曆書與星辰傳說',
   summary: '古籍其實沒有寫明耶穌出生的確切月日。西元 336 年前後的羅馬曆書首次記錄教會在 12 月 25 日紀念耶穌誕生（Christ\'s Mass 演變為 Christmas）——正好接在冬至與古羅馬「無敵太陽神節」之後，將伯利恆之星與「光回到長夜」的意象合而為一。'
  },
  {
   id: 'nicholas',
   title: '③ 壁爐邊的匿名金幣',
   era: '西元四世紀米拉城 · 聖尼古拉與聖誕襪',
   summary: '聖誕老人最早的原型是小亞細亞米拉城的主教聖尼古拉（Saint Nicholas）。相傳他趁夜將裝有金幣的小袋從窗邊或煙囪投入貧苦人家的屋內，正好掉進晾在壁爐旁烘乾的長襪中。荷蘭語的 Sinterklaas 傳到北美成為 Santa Claus，再結合十九世紀馴鹿雪橇詩歌與近代插畫，才成為今日紅白冬袍的模樣。'
  },
  {
   id: 'fourlamps',
   title: '④ 留給晚歸者的燈',
   era: '跨越千年的冬夜約定',
   summary: '從常青枝、星光曆法、壁爐長襪到守冬的號誌燈，聖誕節並非單一時代憑空造出的節日，而是不同世代在最寒冷的季節裡，一層層疊上的善意：替怕黑的人點燈、替疲倦的人添半碗熱湯、為還沒回家的人留一扇亮著的窗。'
  }
 ],

 keepsakes: {
  twig: {
   icon: 'item_twig',
   name: '冬至常青枝',
   detail: '從紅歪帽搗蛋鬼手裡奪回的北林冷杉與冬青枝，帶著微苦清香的松脂味。'
  },
  prismPin: {
   icon: 'item_prismPin',
   name: '伯利恆星曆片',
   detail: '莉亞親手抄錄的西元四世紀羅馬冬至星曆書籤，逆光看能瞧見十二月二十五日的細小星印。'
  },
  wrap: {
   icon: 'item_wrap',
   name: '壁爐橘香小布包',
   detail: '柚婆塞進毛線襪口的小橘子與肉桂包，像聖尼古拉悄悄留下的暖心金幣。'
  },
  boatFlag: {
   icon: 'item_boatFlag',
   name: '守冬號誌燈牌',
   detail: '點亮冬夜第四盞燈後，碼頭留下的黃銅航標小牌，刻著一條替晚歸者照亮的航道。'
  }
 },

 benchChats: {
  courtyard: {
   visitor: 'ino',
   lines: [
    '伊諾走過來靠在長椅旁，哈出一口白霧。',
    '伊諾｜坐一下也好。平常在鐘樓忙著抄譜，很少這樣單純看雪。',
    '伊諾｜你看 Bes，只要不踩進深雪裡，牠倒是很享受吹冬風嘛。'
   ]
  },
  pier: {
   visitor: 'ron',
   lines: [
    '洛恩輕步走到長椅邊，望著極光下的冬湖水面。',
    '洛恩｜我家那頭的水道冬天常結薄冰，所以只要看到岸上有燈亮著，心裡就會踏實一點。',
    '洛恩｜謝謝你今晚一直陪著大家把這四盞燈點起來。'
   ]
  }
 },

 scenes: [
  {
   id: 'courtyard',
   title: '雪夜中庭',
   chapter: '第一幕 · 12/24 18:10',
   goalBefore: '在中庭看看拱門花環，和洛恩、伊諾聊聊冬夜的由來',
   goalReady: '靠近「中庭冷杉樹」，掛上最後一束常青枝',
   goalAfter: '常青燈火已點亮！往右方「星光大廳拱門」前進',
   bg: { atlas: 'winter_atlas', qx: 1, qy: 0 },
   walkBounds: { minX: 48, maxX: 592, minY: 248, maxY: 332 },
   spawn: { x: 130, y: 294 },
   besSpot: { x: 96, y: 300, dryNote: 'Bes 嫌雪濕，乖乖踩在掃淨的石階邊甩了甩前爪。' },
   snow: true,
   bench: { x: 196, y: 266 },
   npcs: [
    { id: 'ron', name: '洛恩', x: 274, y: 282, face: -1 },
    { id: 'ino', name: '伊諾', x: 368, y: 286, face: -1 }
   ],
   hotspots: [
    { id: 'bench', label: '雪邊長椅', x: 196, y: 266, kind: 'bench', h: 28 },
    { id: 'wreath', label: '拱門冬青花環', x: 530, y: 222, kind: 'prop', h: 52, targetUntil: 'seenWreath' },
    { id: 'ron', label: '洛恩', x: 274, y: 282, kind: 'npc', h: 54, targetUntil: 'talkedRon' },
    { id: 'ino', label: '伊諾', x: 368, y: 286, kind: 'npc', h: 54, targetUntil: 'talkedIno' },
    { id: 'tree', label: '中庭冷杉樹', x: 454, y: 258, kind: 'trigger', h: 60, targetAfter: 'talkedRon' },
    { id: 'toHall', label: '前往星光大廳 →', x: 578, y: 292, kind: 'exit', h: 48, showWhen: 'lamp0' }
   ]
  },
  {
   id: 'hall',
   title: '星光大廳',
   chapter: '第二幕 · 12/24 18:45',
   goalBefore: '看看舊曆書與星辰儀，和莉亞聊聊十二月二十五日的由來',
   goalReady: '靠近「星辰儀底座」，替它引光解凍',
   goalAfter: '伯利恆星光重亮！往右方「暖爐廚房側門」找柚婆喝碗熱湯',
   bg: { image: 'hall' },
   walkBounds: { minX: 56, maxX: 584, minY: 238, maxY: 334 },
   spawn: { x: 112, y: 294 },
   besSpot: { x: 84, y: 272, dryNote: 'Bes 一進大廳就貼在左側壁爐前的紅地毯上打呼。' },
   snow: false,
   npcs: [
    { id: 'lia', name: '莉亞', x: 266, y: 274, face: 1 },
    { id: 'ino', name: '伊諾', x: 432, y: 282, face: -1 }
   ],
   hotspots: [
    { id: 'almanac', label: '舊曆書抄本', x: 210, y: 264, kind: 'prop', h: 36, targetUntil: 'seenAlmanac' },
    { id: 'lia', label: '莉亞', x: 266, y: 274, kind: 'npc', h: 54, targetUntil: 'talkedLia' },
    { id: 'inoHall', label: '伊諾與琴盒', x: 432, y: 282, kind: 'npc', h: 54, targetUntil: 'talkedInoHall' },
    { id: 'orrery', label: '星辰儀底座', x: 320, y: 226, kind: 'trigger', h: 66, targetAfter: 'talkedLia' },
    { id: 'toKitchen', label: '前往暖爐廚房 →', x: 576, y: 292, kind: 'exit', h: 48, showWhen: 'lamp1' }
   ]
  },
  {
   id: 'kitchen',
   title: '暖爐廚房',
   chapter: '第三幕 · 12/24 19:20',
   goalBefore: '看看壁爐上掛著的毛線襪，和柚婆聊聊這份冬夜點心',
   goalReady: '點選「冬夜祝福字條」，留下一句心意放進壁爐長襪',
   goalAfter: '暖身完畢！從右方「前往極光碼頭 →」赴第四盞燈的約定',
   bg: { atlas: 'winter_atlas', qx: 1, qy: 1 },
   walkBounds: { minX: 58, maxX: 586, minY: 254, maxY: 336 },
   spawn: { x: 114, y: 300 },
   besSpot: { x: 320, y: 278, dryNote: 'Bes 窩在壁爐前的暖石旁，尾巴輕輕掃過一隻舊毛線襪。' },
   snow: false,
   npcs: [
    { id: 'chef', name: '柚婆', x: 246, y: 276, face: 1 },
    { id: 'lia', name: '莉亞', x: 446, y: 286, face: -1 },
    { id: 'ron', name: '洛恩', x: 512, y: 296, face: -1 }
   ],
   hotspots: [
    { id: 'stocking', label: '壁爐毛線襪', x: 318, y: 174, kind: 'prop', h: 36, targetUntil: 'seenStocking' },
    { id: 'chef', label: '柚婆與熱湯鍋', x: 246, y: 276, kind: 'npc', h: 54, targetUntil: 'talkedChef' },
    { id: 'friendsKitchen', label: '莉亞與洛恩', x: 472, y: 288, kind: 'npc', h: 54, targetUntil: 'talkedKitchenFriends' },
    { id: 'cardTable', label: '冬夜祝福字條', x: 172, y: 286, kind: 'trigger', h: 38, targetAfter: 'talkedChef' },
    { id: 'toPier', label: '前往極光碼頭 →', x: 576, y: 302, kind: 'exit', h: 48, showWhen: 'lamp2' }
   ]
  },
  {
   id: 'pier',
   title: '極光冬湖碼頭',
   chapter: '第四幕 · 12/24 20:00',
   goalBefore: '和碼頭上的同伴聊聊，確認守冬號誌燈的狀況',
   goalReady: '點選「結霜的守冬燈柱」，平息霜鐘守衛並點亮第四盞燈',
   goalAfter: '冬夜四盞燈全都亮了！點選「留下冬夜紀念」合影留念',
   bg: { atlas: 'winter_atlas', qx: 0, qy: 1 },
   walkBounds: { minX: 48, maxX: 592, minY: 256, maxY: 336 },
   spawn: { x: 112, y: 298 },
   besSpot: { x: 76, y: 286, dryNote: 'Bes 躲在碼頭木棚的乾屋簷下，只探出半個腦袋望著湖上的極光。' },
   snow: true,
   bench: { x: 158, y: 274 },
   npcs: [
    { id: 'ino', name: '伊諾', x: 236, y: 294, face: 1 },
    { id: 'lia', name: '莉亞', x: 296, y: 304, face: 1 },
    { id: 'ron', name: '洛恩', x: 356, y: 292, face: 1 }
   ],
   hotspots: [
    { id: 'bench', label: '碼頭長椅', x: 158, y: 274, kind: 'bench', h: 28 },
    { id: 'pierTeam', label: '碼頭上的同伴', x: 290, y: 296, kind: 'npc', h: 54, targetUntil: 'talkedPier' },
    { id: 'beacon', label: '結霜的守冬燈柱', x: 488, y: 270, kind: 'trigger', h: 60, targetAfter: 'talkedPier' },
    { id: 'finalePhoto', label: '✦ 與大家留下冬夜紀念', x: 468, y: 298, kind: 'exit', h: 48, showWhen: 'lamp3' }
   ]
  }
 ]
};
