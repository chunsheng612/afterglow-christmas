'use strict';

// 《餘光之城｜冬夜的四盞燈》故事、場景、角色對話與聖誕起源手札資料
// 遵守世界規則：只使用「星葉微擊」「瞬移」「引光術」，Bes 陪伴不偵察，學習保持隱性並容許試錯。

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

 scenes: [
  {
   id: 'courtyard',
   title: '第一幕｜雪夜中庭',
   goalBefore: '在中庭看看冷杉花環，和洛恩、伊諾聊聊冬夜的由來',
   goalReady: '和伊諾或洛恩談完後，點選「中庭冷杉樹」一起掛上最後一束常青枝',
   goalAfter: '常青燈火亮起來了！往右方「星光大廳拱門」前進',
   bg: { atlas: 'winter_atlas', qx: 1, qy: 0 },
   walkBounds: { minX: 48, maxX: 592, minY: 248, maxY: 332 },
   spawn: { x: 130, y: 294 },
   besSpot: { x: 96, y: 300, dryNote: 'Bes 嫌雪濕，乖乖踩在掃淨的石階邊甩了甩前爪。' },
   snow: true,
   lampsLitPos: [{ x: 432, y: 214 }, { x: 506, y: 214 }],
   npcs: [
    { id: 'ron', name: '洛恩', x: 256, y: 282, face: -1 },
    { id: 'ino', name: '伊諾', x: 356, y: 286, face: -1 }
   ],
   hotspots: [
    { id: 'wreath', label: '拱門冬青花環', x: 530, y: 222, kind: 'prop', targetUntil: 'seenWreath' },
    { id: 'ron', label: '洛恩', x: 256, y: 282, kind: 'npc', targetUntil: 'talkedRon' },
    { id: 'ino', label: '伊諾', x: 356, y: 286, kind: 'npc', targetUntil: 'talkedIno' },
    { id: 'tree', label: '中庭冷杉樹', x: 454, y: 258, kind: 'trigger', targetAfter: 'talkedRon' },
    { id: 'bes', label: 'Bes', x: 96, y: 300, kind: 'bes' },
    { id: 'toHall', label: '前往星光大廳 →', x: 576, y: 292, kind: 'exit', showWhen: 'lamp0' }
   ]
  },
  {
   id: 'hall',
   title: '第二幕｜星光大廳',
   goalBefore: '看看星辰儀與莉亞攤開的舊曆書，找出十二月二十五日的由來',
   goalReady: '和莉亞核對完舊曆書後，靠近「星辰儀底座」替它引光解凍',
   goalAfter: '伯利恆星光重亮！往右方「暖爐廚房側門」找柚婆喝碗熱湯',
   bg: { image: 'hall' },
   walkBounds: { minX: 56, maxX: 584, minY: 238, maxY: 334 },
   spawn: { x: 112, y: 294 },
   besSpot: { x: 84, y: 268, dryNote: 'Bes 一進大廳就貼在左側壁爐前的紅地毯上打呼。' },
   snow: false,
   npcs: [
    { id: 'lia', name: '莉亞', x: 266, y: 274, face: 1 },
    { id: 'ino', name: '伊諾', x: 432, y: 282, face: -1 }
   ],
   hotspots: [
    { id: 'almanac', label: '舊曆書抄本', x: 210, y: 264, kind: 'prop', targetUntil: 'seenAlmanac' },
    { id: 'lia', label: '莉亞', x: 266, y: 274, kind: 'npc', targetUntil: 'talkedLia' },
    { id: 'inoHall', label: '伊諾與琴盒', x: 432, y: 282, kind: 'npc', targetUntil: 'talkedInoHall' },
    { id: 'orrery', label: '星辰儀底座', x: 320, y: 226, kind: 'trigger', targetAfter: 'talkedLia' },
    { id: 'bes', label: 'Bes（烤火中）', x: 84, y: 268, kind: 'bes' },
    { id: 'toKitchen', label: '前往暖爐廚房 →', x: 576, y: 292, kind: 'exit', showWhen: 'lamp1' }
   ]
  },
  {
   id: 'kitchen',
   title: '第三幕｜暖爐廚房',
   goalBefore: '看看壁爐邊晾著的毛線襪，並和柚婆聊聊這份冬夜點心',
   goalReady: '喝碗熱湯、寫一張冬夜祝福小卡，就能出發去極光碼頭！',
   goalAfter: '暖身完畢！從右方「前往極光碼頭 →」赴最後一盞燈的約定',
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
    { id: 'stocking', label: '壁爐毛線襪', x: 318, y: 174, kind: 'prop', targetUntil: 'seenStocking' },
    { id: 'chef', label: '柚婆與熱湯鍋', x: 246, y: 276, kind: 'npc', targetUntil: 'talkedChef' },
    { id: 'friendsKitchen', label: '莉亞與洛恩', x: 472, y: 288, kind: 'npc', targetUntil: 'talkedKitchenFriends' },
    { id: 'cardTable', label: '冬夜祝福字條', x: 170, y: 286, kind: 'trigger', targetAfter: 'talkedChef' },
    { id: 'bes', label: 'Bes（暖石旁）', x: 320, y: 278, kind: 'bes' },
    { id: 'toPier', label: '前往極光碼頭 →', x: 576, y: 302, kind: 'exit', showWhen: 'lamp2' }
   ]
  },
  {
   id: 'pier',
   title: '第四幕｜極光冬湖碼頭',
   goalBefore: '碼頭盡頭的守冬號誌燈結霜了！和同伴確認狀況，準備平息霜鐘守衛',
   goalReady: '點選「結霜的守冬燈柱」，為晚歸的船點亮第四盞燈',
   goalAfter: '冬夜的四盞燈全都亮起來了！點選「與大家合影」留下今夜的紀念',
   bg: { atlas: 'winter_atlas', qx: 0, qy: 1 },
   walkBounds: { minX: 48, maxX: 592, minY: 256, maxY: 336 },
   spawn: { x: 112, y: 298 },
   besSpot: { x: 76, y: 286, dryNote: 'Bes 躲在碼頭木棚的乾屋簷下，只探出半個腦袋望著湖上的極光。' },
   snow: true,
   npcs: [
    { id: 'ino', name: '伊諾', x: 214, y: 294, face: 1 },
    { id: 'lia', name: '莉亞', x: 278, y: 304, face: 1 },
    { id: 'ron', name: '洛恩', x: 344, y: 292, face: 1 }
   ],
   hotspots: [
    { id: 'pierTeam', label: '碼頭上的同伴', x: 268, y: 296, kind: 'npc', targetUntil: 'talkedPier' },
    { id: 'beacon', label: '結霜的守冬燈柱', x: 488, y: 270, kind: 'trigger', targetAfter: 'talkedPier' },
    { id: 'bes', label: 'Bes（乾屋簷下）', x: 76, y: 286, kind: 'bes' },
    { id: 'finalePhoto', label: '✦ 與大家留下冬夜紀念', x: 468, y: 296, kind: 'exit', showWhen: 'lamp3' }
   ]
  }
 ]
};
