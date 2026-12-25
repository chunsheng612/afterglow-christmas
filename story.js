'use strict';

// 《餘光之城｜冬夜的四盞燈》v4 完整劇情、鏡頭分鏡、聖誕老人起源手札與互動資料
// 嚴守世界規則：僅使用「星葉微擊」「星步瞬移」「引光術」，Bes 陪伴不偵察，隱性學習並容許試錯。

window.XMAS_DATA = {
 codex: [
  {
   id: 'evergreen',
   title: '① 冬至的常青枝與交換禮物',
   era: '古羅馬農神節 · 北歐耶魯節',
   summary: '在「聖誕節」定名之前，古羅馬在 12 月中下旬慶祝農神節（Saturnalia），人們暫時放下身分界線、互贈蠟燭與小禮；北歐則在一年黑夜最長的冬至舉辦耶魯節（Yule），點燃粗大的冬至原木，並把隆冬依然翠綠的冷杉與冬青帶進屋內——提醒彼此，太陽與春天終會歸來。'
  },
  {
   id: 'dec25',
   title: '② 十二月廿五的星光與平安夜',
   era: '西元四世紀羅馬曆書 · 1818 年《平安夜》',
   summary: '古籍其實沒有寫明耶穌出生的確切月日。西元 336 年前後的羅馬曆書首次記錄教會在 12 月 25 日紀念耶穌誕生（Christ\'s Mass 演變為 Christmas），正好接在冬至與古羅馬「無敵太陽神節」之後，將伯利恆之星與新生的光疊進最冷的長夜。1818 年奧地利小教堂因管風琴故障，臨時改用吉他寫下的《平安夜》，更把這份平靜傳唱全球。'
  },
  {
   id: 'nicholas',
   title: '③ 紅袍的起點：聖尼古拉與長襪金幣',
   era: '西元四世紀米拉城 · Sinterklaas → Santa Claus',
   summary: '聖誕老人最早的歷史原型是西元四世紀小亞細亞米拉城（今土耳其）的主教聖尼古拉（Saint Nicholas）。相傳他得知貧苦人家籌不出三個女兒的嫁妝，便趁夜披著深紅斗篷，把裝著金幣的小袋從窗邊或煙囪投入屋內，剛好落進晾在壁爐旁烘乾的長襪裡！荷蘭語 Sinterklaas 傳到北美唸作 Santa Claus，加上 1823 年馴鹿雪橇詩作與近代插畫，才成為今日紅白冬袍的聖誕老人。'
  },
  {
   id: 'fourlamps',
   title: '④ 誰都能成為那位送禮人',
   era: '跨越一千六百年的冬夜約定',
   summary: '把《冬夜紅袍誌》的四頁拼回來才會發現：聖誕老人從來不只是故事書裡的一個人，而是跨越千年的接力——掛上一枝常青葉、在最暗的夜裡記住一顆星、像聖尼古拉一樣悄悄替人留份暖意、為晚歸的船點亮碼頭的燈。每一個願意分出一點光的人，都是今夜的送禮人。'
  }
 ],

 keepsakes: {
  twig: {
   icon: 'item_twig',
   name: '冬至常青枝',
   detail: '從紅歪帽搗蛋鬼手裡奪回的北林冷杉與冬青枝，夾著《冬夜紅袍誌》第一頁，帶著清香的松脂味。'
  },
  prismPin: {
   icon: 'item_prismPin',
   name: '伯利恆星曆片',
   detail: '莉亞親手抄錄的西元四世紀羅馬冬至星曆書籤，夾著《冬夜紅袍誌》第二頁，逆光能瞧見十二月二十五日的細小星印。'
  },
  wrap: {
   icon: 'item_wrap',
   name: '壁爐橘香小布包',
   detail: '柚婆塞進毛線襪口的小橘子與肉桂包，夾著《冬夜紅袍誌》第三頁，像聖尼古拉悄悄留下的暖心金幣。'
  },
  boatFlag: {
   icon: 'item_boatFlag',
   name: '守冬號誌燈牌',
   detail: '點亮冬夜第四盞燈後，碼頭留下的黃銅航標小牌，與《冬夜紅袍誌》最後一頁一起收進口袋。'
  }
 },

 benchChats: {
  courtyard: {
   visitor: 'ino',
   lines: [
    { focus: 'ino', bubble: ['ino', 'note'], text: '伊諾走過來靠在雪邊長椅旁，雙手搓著熱氣哈出一口白霧。' },
    { focus: 'ino', hop: 'ino', speaker: '伊諾', text: '坐一下也好！平常在鐘樓抄譜、幫大家排冬宴，很少這樣單純看著雪落下來。' },
    { focus: 'bes', bubble: ['bes', 'zzz'], speaker: '伊諾', text: '你看 Bes，只要不讓短腿踩進濕雪裡，牠靠在椅面上睡得比誰都香呢。' },
    { focus: 'player', bubble: ['player', 'heart'], speaker: '我', text: '牠大概在等等會兒進大廳烤壁爐火吧。歇夠了我們再繼續找《冬夜紅袍誌》的下一頁。' }
   ]
  },
  pier: {
   visitor: 'ron',
   lines: [
    { focus: 'ron', bubble: ['ron', 'note'], text: '洛恩輕步走到碼頭長椅旁，望著極光倒映在冬湖上的微光。' },
    { focus: 'ron', speaker: '洛恩', text: '我家那頭的水道冬天常結薄冰。以前等船靠岸時，只要遠遠看見岸上亮著一盞燈，心裡就會踏實下來。' },
    { focus: 'player', bubble: ['player', 'star'], speaker: '洛恩', text: '就像剛才聽見的聖尼古拉一樣——有些善意不需要大聲張揚，只要有人在冷夜裡接住了，就足夠溫暖很久。' }
   ]
  }
 },

 scenes: [
  {
   id: 'courtyard',
   title: '雪夜中庭',
   chapter: '第一幕 · 12/24 18:10',
   goalBefore: '看看拱門冬青花環，和洛恩、伊諾聊聊冬至與常青枝的由來',
   goalReady: '靠近「中庭冷杉樹」，掛上最後一束常青枝並找回第一頁書頁',
   goalAfter: '第一盞燈亮起來了！走進右方「星光傳送門」前往星光大廳',
   bg: { atlas: 'winter_atlas', qx: 1, qy: 0 },
   walkBounds: { minX: 48, maxX: 592, minY: 250, maxY: 332 },
   spawn: { x: 128, y: 298 },
   besSpot: { x: 96, y: 302, dryNote: 'Bes 嫌雪濕，乖乖踩在掃淨的石階邊甩了甩前爪。' },
   snow: true,
   bench: { x: 196, y: 274 },
   portals: [
    { id: 'toHall', label: '傳送門 → 星光大廳', x: 572, y: 296, target: 1, spawnX: 118, spawnY: 296, showWhen: 'lamp0', color: '#7ce8ff' }
   ],
   npcs: [
    { id: 'ron', name: '洛恩', x: 294, y: 284, face: -1 },
    { id: 'ino', name: '伊諾', x: 382, y: 288, face: -1 }
   ],
   hotspots: [
    { id: 'bench', label: '雪邊長椅', x: 196, y: 274, kind: 'bench', h: 36 },
    { id: 'wreath', label: '拱門冬青花環', x: 530, y: 222, kind: 'prop', h: 52, targetUntil: 'seenWreath' },
    { id: 'ron', label: '洛恩', x: 294, y: 284, kind: 'npc', h: 54, targetUntil: 'talkedRon' },
    { id: 'ino', label: '伊諾', x: 382, y: 288, kind: 'npc', h: 54, targetUntil: 'talkedIno' },
    { id: 'tree', label: '中庭冷杉樹', x: 454, y: 258, kind: 'trigger', h: 60, targetAfter: 'talkedRon' },
    { id: 'toHall', label: '傳送門 → 星光大廳', x: 572, y: 296, kind: 'portal', h: 58, showWhen: 'lamp0', target: 1, spawnX: 118, spawnY: 296 }
   ]
  },
  {
   id: 'hall',
   title: '星光大廳',
   chapter: '第二幕 · 12/24 18:45',
   goalBefore: '翻看舊曆書抄本，和莉亞、伊諾聊聊十二月二十五日與《平安夜》',
   goalReady: '靠近「星辰儀底座」，替它引光解凍並找回第二頁書頁',
   goalAfter: '第二盞燈亮起來了！走進右方「暖爐傳送門」找柚婆喝碗熱湯',
   bg: { image: 'hall' },
   walkBounds: { minX: 56, maxX: 584, minY: 238, maxY: 334 },
   spawn: { x: 118, y: 296 },
   besSpot: { x: 84, y: 272, dryNote: 'Bes 一進大廳就貼在左側壁爐前的紅地毯上打呼。' },
   snow: false,
   portals: [
    { id: 'backCourtyard', label: '← 回雪夜中庭', x: 68, y: 300, target: 0, spawnX: 526, spawnY: 296, color: '#9ee8ff' },
    { id: 'toKitchen', label: '傳送門 → 暖爐廚房', x: 572, y: 296, target: 2, spawnX: 120, spawnY: 300, showWhen: 'lamp1', color: '#ffd974' }
   ],
   npcs: [
    { id: 'lia', name: '莉亞', x: 266, y: 274, face: 1 },
    { id: 'ino', name: '伊諾', x: 432, y: 282, face: -1 }
   ],
   hotspots: [
    { id: 'backCourtyard', label: '← 回雪夜中庭', x: 68, y: 300, kind: 'portal', h: 58, target: 0, spawnX: 526, spawnY: 296 },
    { id: 'almanac', label: '舊曆書抄本', x: 210, y: 264, kind: 'prop', h: 36, targetUntil: 'seenAlmanac' },
    { id: 'lia', label: '莉亞', x: 266, y: 274, kind: 'npc', h: 54, targetUntil: 'talkedLia' },
    { id: 'inoHall', label: '伊諾與琴盒', x: 432, y: 282, kind: 'npc', h: 54, targetUntil: 'talkedInoHall' },
    { id: 'orrery', label: '星辰儀底座', x: 320, y: 226, kind: 'trigger', h: 66, targetAfter: 'talkedLia' },
    { id: 'toKitchen', label: '傳送門 → 暖爐廚房', x: 572, y: 296, kind: 'portal', h: 58, showWhen: 'lamp1', target: 2, spawnX: 120, spawnY: 300 }
   ]
  },
  {
   id: 'kitchen',
   title: '暖爐廚房',
   chapter: '第三幕 · 12/24 19:20',
   goalBefore: '看看壁爐上掛著的毛線襪，向柚婆打聽「聖尼古拉」的故事',
   goalReady: '點選「冬夜祝福字條」，留下一句心意放進壁爐長襪',
   goalAfter: '第三盞燈亮起來了！走進右方「極光傳送門」赴最後之約',
   bg: { atlas: 'winter_atlas', qx: 1, qy: 1 },
   walkBounds: { minX: 58, maxX: 586, minY: 254, maxY: 336 },
   spawn: { x: 120, y: 300 },
   besSpot: { x: 320, y: 278, dryNote: 'Bes 窩在壁爐前的暖石旁，尾巴輕輕掃過一隻舊毛線襪。' },
   snow: false,
   portals: [
    { id: 'backHall', label: '← 回星光大廳', x: 70, y: 304, target: 1, spawnX: 526, spawnY: 296, color: '#9ee8ff' },
    { id: 'toPier', label: '傳送門 → 極光碼頭', x: 572, y: 304, target: 3, spawnX: 118, spawnY: 300, showWhen: 'lamp2', color: '#78ffd0' }
   ],
   npcs: [
    { id: 'chef', name: '柚婆', x: 246, y: 276, face: 1 },
    { id: 'lia', name: '莉亞', x: 446, y: 286, face: -1 },
    { id: 'ron', name: '洛恩', x: 512, y: 296, face: -1 }
   ],
   hotspots: [
    { id: 'backHall', label: '← 回星光大廳', x: 70, y: 304, kind: 'portal', h: 58, target: 1, spawnX: 526, spawnY: 296 },
    { id: 'stocking', label: '壁爐毛線襪', x: 318, y: 174, kind: 'prop', h: 36, targetUntil: 'seenStocking' },
    { id: 'chef', label: '柚婆與熱湯鍋', x: 246, y: 276, kind: 'npc', h: 54, targetUntil: 'talkedChef' },
    { id: 'friendsKitchen', label: '莉亞與洛恩', x: 472, y: 288, kind: 'npc', h: 54, targetUntil: 'talkedKitchenFriends' },
    { id: 'cardTable', label: '冬夜祝福字條', x: 172, y: 286, kind: 'trigger', h: 38, targetAfter: 'talkedChef' },
    { id: 'toPier', label: '傳送門 → 極光碼頭', x: 572, y: 304, kind: 'portal', h: 58, showWhen: 'lamp2', target: 3, spawnX: 118, spawnY: 300 }
   ]
  },
  {
   id: 'pier',
   title: '極光冬湖碼頭',
   chapter: '第四幕 · 12/24 20:00',
   goalBefore: '和碼頭上的同伴確認號誌燈的狀況，準備迎接最終戰',
   goalReady: '點選「結霜的守冬燈柱」，平息霜鐘守衛並點亮第四盞燈',
   goalAfter: '冬夜四盞燈全都亮了！點選「留下冬夜紀念」合影留念',
   bg: { atlas: 'winter_atlas', qx: 0, qy: 1 },
   walkBounds: { minX: 48, maxX: 592, minY: 256, maxY: 336 },
   spawn: { x: 112, y: 300 },
   besSpot: { x: 76, y: 288, dryNote: 'Bes 躲在碼頭木棚的乾屋簷下，只探出半個腦袋望著湖上的極光。' },
   snow: true,
   bench: { x: 162, y: 278 },
   portals: [
    { id: 'backKitchen', label: '← 回暖爐廚房', x: 66, y: 304, target: 2, spawnX: 526, spawnY: 300, color: '#ffd974' }
   ],
   npcs: [
    { id: 'ino', name: '伊諾', x: 246, y: 294, face: 1 },
    { id: 'lia', name: '莉亞', x: 304, y: 304, face: 1 },
    { id: 'ron', name: '洛恩', x: 364, y: 292, face: 1 }
   ],
   hotspots: [
    { id: 'backKitchen', label: '← 回暖爐廚房', x: 66, y: 304, kind: 'portal', h: 58, target: 2, spawnX: 526, spawnY: 300 },
    { id: 'bench', label: '碼頭長椅', x: 162, y: 278, kind: 'bench', h: 36 },
    { id: 'pierTeam', label: '碼頭上的同伴', x: 298, y: 296, kind: 'npc', h: 54, targetUntil: 'talkedPier' },
    { id: 'beacon', label: '結霜的守冬燈柱', x: 488, y: 270, kind: 'trigger', h: 60, targetAfter: 'talkedPier' },
    { id: 'finalePhoto', label: '✦ 與大家留下冬夜紀念', x: 468, y: 298, kind: 'exit', h: 48, showWhen: 'lamp3' }
   ]
  }
 ]
};
