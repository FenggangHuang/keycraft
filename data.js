/* ============================================================
 * KeyCraft data.js — 键盘布局、指法、课程与英文语料
 * 全部内容为纯静态数据，无需构建/后端。
 * ============================================================ */
(function () {
  'use strict';

  // 手指代号: LP 左小  LR 左无名  LM 左中  LI 左食
  //          RP 右小  RR 右无名  RM 右中  RI 右食  TH 拇指
  var FINGERS = {
    LP: '左手小指', LR: '左手无名指', LM: '左手中指', LI: '左手食指',
    RI: '右手食指', RM: '右手中指', RR: '右手无名指', RP: '右手小指', TH: '拇指（空格）'
  };

  // 虚拟键盘 4 行 + 空格行。w = 相对宽度（1 = 普通键）
  function K(m, s, f, w, id) { return { m: m, s: s, f: f, w: w || 1, id: id || null }; }

  var ROWS = [
    [
      K('`', '~', 'LP'), K('1', '!', 'LP'), K('2', '@', 'LR'), K('3', '#', 'LM'),
      K('4', '$', 'LI'), K('5', '%', 'LI'), K('6', '^', 'RI'), K('7', '&', 'RI'),
      K('8', '*', 'RM'), K('9', '(', 'RR'), K('0', ')', 'RP'), K('-', '_', 'RP'),
      K('=', '+', 'RP'), K('', '', 'RP', 2, 'Backspace')
    ],
    [
      K('', '', 'LP', 1.5, 'Tab'),
      K('q', 'Q', 'LP'), K('w', 'W', 'LR'), K('e', 'E', 'LM'), K('r', 'R', 'LI'),
      K('t', 'T', 'LI'), K('y', 'Y', 'RI'), K('u', 'U', 'RI'), K('i', 'I', 'RM'),
      K('o', 'O', 'RR'), K('p', 'P', 'RP'), K('[', '{', 'RP'), K(']', '}', 'RP'),
      K('\\', '|', 'RP', 1.5)
    ],
    [
      K('', '', 'LP', 1.75, 'CapsLock'),
      K('a', 'A', 'LP'), K('s', 'S', 'LR'), K('d', 'D', 'LM'), K('f', 'F', 'LI'),
      K('g', 'G', 'LI'), K('h', 'H', 'RI'), K('j', 'J', 'RI'), K('k', 'K', 'RM'),
      K('l', 'L', 'RR'), K(';', ':', 'RP'), K("'", '"', 'RP'),
      K('', '', 'RP', 2.25, 'Enter')
    ],
    [
      K('', '', 'LP', 2.25, 'ShiftLeft'),
      K('z', 'Z', 'LP'), K('x', 'X', 'LR'), K('c', 'C', 'LM'), K('v', 'V', 'LI'),
      K('b', 'B', 'LI'), K('n', 'N', 'RI'), K('m', 'M', 'RI'), K(',', '<', 'RM'),
      K('.', '>', 'RR'), K('/', '?', 'RP'),
      K('', '', 'RP', 2.75, 'ShiftRight')
    ]
  ];

  // 由键盘行表生成 “字符 -> 指法” 映射（含 Shift 符号与大写）
  var CHAR_FINGER = { ' ': 'TH' };
  ROWS.forEach(function (row) {
    row.forEach(function (key) {
      if (key.m) CHAR_FINGER[key.m] = key.f;
      if (key.s) CHAR_FINGER[key.s] = key.f;
    });
  });

  /* ---------------- 引导课程 ----------------
   * 1-11 课为单词训练（单词仅使用“截至本课已学字母”）
   * 12-19 课为应用段落（大小写 / 标点 / 数字 / 符号 / 速度）
   */
  var LESSONS = [
    {
      id: 1, title: '基准键位 A S D F  J K L',
      desc: '把双手食指轻轻放在 F 和 J 上（键面有凸起的小横杠），其余手指自然落在 A S D K L 与分号上。',
      newKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      patterns: ['asdf jkl; asdf jkl; fdsa ;lkj fdsa ;lkj', 'aaa sss ddd fff jjj kkk lll ;;; lll kkk jjj fff ddd sss aaa'],
      words: ["sad", "dad", "lad", "ads", "fad", "ask", "lass", "fads", "lads", "falls", "salad", "flask", "alfalfa", "dada", "salsa", "sass", "all", "fall"]
    },
    {
      id: 2, title: '向上伸展 E 与 I',
      desc: '左手中指向上按 E，右手中指向上按 I。按完立刻让手指回到基准键。',
      newKeys: ['e', 'i'],
      patterns: ['ddd eee ddd kkk iii kkk fed fed fed like like', 'die die file file side side idea idea seek seek'],
      words: ["idea", "sail", "said", "safe", "side", "life", "like", "file", "disk", "desk", "self", "leaf", "lead", "deal", "seal", "seek", "feel", "feed", "lake", "jade", "jail", "fade", "slide", "aside", "ideal", "field"]
    },
    {
      id: 3, title: 'R 与 U',
      desc: '左手食指向上左方伸展按 R，右手食指向上左方按 U。注意手腕不要跟着移动。',
      newKeys: ['r', 'u'],
      patterns: ['fff rrr fff jjj uuu juj frf frf juj juj', 'fur fur sure sure rule rule user user'],
      words: ["air", "sir", "fair", "sure", "use", "user", "rude", "rule", "fuel", "furs", "surf", "rural", "flare", "frail", "fried", "fries", "fluke", "fired", "arise", "raise", "are", "area", "dare", "dark", "dear", "deer"]
    },
    {
      id: 4, title: 'W 与 O',
      desc: '左手无名指向上按 W，右手无名指向上按 O。这两个键容易按偏，先慢后快。',
      newKeys: ['w', 'o'],
      patterns: ['sss www sss lll ooo lol sws sws lol lol', 'low low owl owl word word wool wool'],
      words: ["word", "work", "world", "flow", "lower", "sword", "wool", "roof", "look", "door", "floor", "flour", "four", "sold", "fold", "joke", "soda", "fork", "slow", "wire", "wide", "wife", "for", "old", "our", "owl"]
    },
    {
      id: 5, title: '向内靠拢 G 与 H',
      desc: 'G 由左手食指向内够，H 由右手食指向内够。手不用离开基准键位。',
      newKeys: ['g', 'h'],
      patterns: ['fff ggg fff jjj hhh jhj fgf fgf jhj jhj', 'fig fig high high huge huge dog dog'],
      words: ["high", "sigh", "laugh", "rough", "huge", "urge", "hog", "dog", "fog", "jog", "log", "dug", "rug", "hug", "fig", "dig", "wig", "gold", "golf", "good", "frog", "grade", "grow", "sugar", "large", "surge"]
    },
    {
      id: 6, title: 'T 与 Y',
      desc: 'T 和 Y 在食指的斜上方，是基准键外最远的两个字母键。按错没关系，肌肉记忆需要重复。',
      newKeys: ['t', 'y'],
      patterns: ['fff ttt fff jjj yyy jyj ftf ftf jyj jyj', 'try try your your story story'],
      words: ["the", "they", "this", "that", "with", "try", "why", "white", "write", "wrote", "tiger", "tight", "light", "right", "sight", "eight", "weight", "through", "true", "truth", "trust", "style", "story", "store", "short", "shirt"]
    },
    {
      id: 7, title: 'V 与 M',
      desc: 'V 在 F 斜下方，M 在 J 斜下方。向下伸展后立刻复位。',
      newKeys: ['v', 'm'],
      patterns: ['fff vvv fff jjj mmm jmj fvf fvf jmj jmj', 'five five move move very very'],
      words: ["very", "every", "visit", "vast", "value", "valve", "vault", "video", "view", "five", "live", "give", "drive", "strive", "move", "movie", "remove", "love", "glove", "solve", "serve", "deserve", "starve", "verge", "merge", "mouse"]
    },
    {
      id: 8, title: 'B 与 N',
      desc: 'B 键偏中间，左手食指要够得更远；N 由右手食指负责。',
      newKeys: ['b', 'n'],
      patterns: ['fff bbb fff jjj nnn jnj fbf fbf jnj jnj', 'been been bone bone number number'],
      words: ["been", "bear", "best", "bend", "send", "band", "hand", "land", "grand", "blind", "behind", "between", "brave", "bread", "break", "brief", "brown", "brush", "bring", "born", "burn", "number", "nurse", "return", "winter", "wind"]
    },
    {
      id: 9, title: 'C 与 X',
      desc: 'C 由左手中指向下按，X 由左手无名指向下按。',
      newKeys: ['c', 'x'],
      patterns: ['ddd ccc ddd sss xxx sxs dcd dcd sxs sxs', 'six six mix mix box box text text'],
      words: ["city", "cycle", "class", "cross", "across", "correct", "collect", "college", "success", "access", "ocean", "center", "century", "certain", "concern", "cream", "crew", "cry", "cube", "cure", "curve", "cute", "cover", "cough", "could", "count"]
    },
    {
      id: 10, title: 'Q 与 P',
      desc: '角落上的两个键：Q 由左手小指向上按，P 由右手小指向上按。小指力量弱，要专门练。',
      newKeys: ['q', 'p'],
      patterns: ['aaa qqq aqa lll ppp lpl aqa aqa lpl lpl', 'quick quick paper paper people people'],
      words: ["quick", "quiet", "quite", "quilt", "quote", "equal", "square", "quarter", "require", "conquer", "unique", "queen", "query", "pain", "paint", "paper", "party", "people", "phone", "photo", "piano", "picture", "planet", "play", "please", "plenty"]
    },
    {
      id: 11, title: 'Z 键 · 字母总复习',
      desc: '最后一个字母！Z 由左手小指向下按。之后 26 个字母全部解锁。',
      newKeys: ['z'],
      patterns: ['aaa zzz aza aza zzz aza zzz', 'zoo zoo size size lazy lazy crazy crazy'],
      words: ["zoo", "zero", "zone", "zinc", "zeal", "zebra", "zipper", "size", "prize", "realize", "citizen", "dozen", "freeze", "breeze", "sneeze", "buzz", "jazz", "quiz", "zest", "lazy", "crazy", "amaze", "gaze", "maze", "blaze", "razor"]
    },
    {
      id: 12, title: 'Shift 与大写字母',
      desc: '输入大写时，用<另一只手>的小指按住 Shift，再按字母键。现在试试包含大写的句子。',
      newKeys: ['Q', 'T', 'A'],
      text: "the quick brown fox jumps over the lazy dog  The quick brown fox  PACK MY BOX WITH FIVE DOZEN LIQUOR JUGS  Sphinx Of Black Quartz Judge My Vow  How Vexingly Quick Daft Zebras Jump"
    },
    {
      id: 13, title: '逗号与句号',
      desc: '逗号用右手中指向下按，句号用右手无名指向下按。标点之后记得敲一个空格。',
      newKeys: [',', '.'],
      text: "When you type, keep your wrists relaxed, and your eyes on the screen. Slow is smooth, smooth is fast. Practice a little each day, rest often, and accuracy will become speed. Start slow, stay steady, finish strong."
    },
    {
      id: 14, title: '更多标点 ? ! 与引号',
      desc: '问号是 Shift+/，感叹号是 Shift+1，引号是 Shift+单引号键。',
      newKeys: ['?', '!', '"', "'"],
      text: "Isn't this fun? Don't look at the keys! \"Practice makes progress,\" she said. Where's the key? It's right here; you have got this! Can we stop? We will not stop!"
    },
    {
      id: 15, title: '数字行 0-9',
      desc: '数字键在最上排，手指向上伸展，按完回到基准键。输入符号时需要配合 Shift。',
      newKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      text: "Call 911 in an emergency. The year 2024 followed 2023. Pi begins 3.14159 and e begins 2.71828. My flight leaves at 0645 from gate 7. Add 123 plus 456 to get 579."
    },
    {
      id: 16, title: '常用符号 @ # $ % & *',
      desc: '邮箱、代码与价格里的符号都是数字键配合 Shift 打出来的。',
      newKeys: ['@', '#', '$', '%', '^', '&', '*', '(', ')', '{', '}', '<', '>', '/', ':', '-', '_', '+', '=', "'", '"'],
      text: "Email sam@example.com for a 100% refund. C++ uses #include <vector>. Price: $25.00 (save $5). Compute (a * b) / c, x ^ 2, y & z, and {key: 'value'}. Use \"quotes\", <tags>, a-b_c, and 1+1=2."
    },
    {
      id: 17, title: '常用单词与短句',
      desc: '回到真实英文。不求快，先求稳——节奏均匀比忽快忽慢更重要。',
      newKeys: [],
      text: "The journey of a thousand miles begins with a single keystroke. Type with rhythm, return to the home row, and let your fingers find their way. Speed is the reward for patience, not the price of practice."
    },
    {
      id: 18, title: '段落速度训练',
      desc: '长段落训练。眼睛提前看到两三个单词之后，让手指“自动巡航”。',
      newKeys: [],
      text: "Learning to type is learning to stop watching your fingers. At first you will feel slow, and that is exactly how it should feel. Every correct repetition writes the path a little deeper into muscle memory. After a few weeks of short daily sessions, the letters arrive before you can name them. Trust the process, keep your back straight, and breathe."
    },
    {
      id: 19, title: '毕业测验',
      desc: '综合段落，要求准确率 95% 以上。通过后，坚持每天来一次计时测试就能持续提速。',
      newKeys: [],
      text: "The best way to predict the future is to invent it. Stay hungry, stay foolish, and keep your fingers on the home row. With ten minutes of daily practice, in three months you can type as fast as you can think. Congratulations, typist; the keyboard is yours."
    }
  ];

  /* ---------------- 计时测试语料（英文） ---------------- */
  var QUOTES = [
    "The only way to do great work is to love what you do. If you have not found it yet, keep looking. Do not settle.",
    "In the middle of every difficulty lies opportunity. The mind that opens to a new idea never returns to its original size.",
    "It always seems impossible until it is done. Do not watch the clock; do what it does. Keep going.",
    "Success is not final, failure is not fatal: it is the courage to continue that counts. Keep your face always toward the sunshine.",
    "The future belongs to those who believe in the beauty of their dreams and have the courage to chase them every single day.",
    "Whether you think you can or you think you cannot, you are right. Belief is the ignition switch that gets you off the launch pad.",
    "Your time is limited, so do not waste it living someone else's life. Have the courage to follow your heart and intuition.",
    "The secret of getting ahead is getting started. The secret of getting started is breaking your tasks into small manageable jobs.",
    "Quality is not an act, it is a habit. We are what we repeatedly do. Excellence, therefore, is not an act but a habit.",
    "Do not let what you cannot do interfere with what you can do. Start where you are, use what you have, and give what you can.",
    "A river cuts through rock not because of its power but because of its persistence. Steady repetition over time wins.",
    "The expert in anything was once a beginner. Every skilled typist once stared at the keyboard and felt completely lost.",
    "Practice is not the thing you do once you are good. It is the thing you do that makes you good in the first place.",
    "Slow is smooth, and smooth is fast. Rushing creates errors, and errors cost far more time than patience ever could.",
    "Discipline is choosing between what you want now and what you want most. Ten focused minutes beats an hour of distraction.",
    "Knowledge is power, but enthusiasm pulls the switch. Curiosity keeps the mind young long after the body has grown older.",
    "Simplicity is the ultimate sophistication. Clear writing, like clear typing, comes from removing the unnecessary with care.",
    "You do not have to be great to start, but you have to start to be great. The first keystroke is always the hardest one.",
    "Mistakes are the portals of discovery. Each red error on this screen is a small map showing where to practice next.",
    "The keyboard is a musical instrument of the mind. When your hands know the letters, your thoughts can dance without waiting.",
    "Small daily improvements are the key to staggering long term results. One percent better every session compounds quickly.",
    "Focus on progress, not perfection. A steady sixty words per minute with no errors beats a reckless ninety with dozens.",
    "Good habits are worth being fanatical about. Fingers resting on the home row, eyes on the screen, shoulders loose.",
    "Creativity is intelligence having fun. Let the words flow out through your fingertips and enjoy the sound of the keys."
  ];

  var PROSE = [
    "Learning to touch type is a slow investment that pays you back for the rest of your life. Every email, every essay, every line of code becomes a little easier. Begin with humility, accept the awkward first days, and soon enough the letters will feel like extensions of your own thoughts.",
    "When you practice typing, posture matters more than you might think. Sit up straight, relax your shoulders, and let your wrists float lightly above the desk. Your fingers should curve gently over the home row, ready to spring toward each key and return without hesitation.",
    "There is a quiet joy in watching thought become text without effort. At first each letter demands attention, then each word, then whole sentences arrive at once. That transition does not happen by talent. It happens through patient, repeated, mindful practice day after day after day.",
    "Errors carry information. A typist who deletes every mistake without noticing learns nothing, while one who watches the pattern quickly sees the same handful of troublesome letters. Study your heat map, drill the weak keys, and watch your accuracy climb steadily toward one hundred percent.",
    "Rhythm is the hidden secret of fast typing. Experts do not move their fingers as quickly as possible. They move them evenly, one beat per key, like a steady drummer. Build an even pace at moderate speed first; raw velocity arrives naturally once the rhythm is truly yours."
  ];

  var CODE = [
    "function debounce(fn, wait) { let t; return function () { clearTimeout(t); t = setTimeout(() => fn.apply(this, arguments), wait); }; }",
    "const sum = arr.reduce((total, item) => total + item, 0); const avg = arr.length ? sum / arr.length : 0;",
    "if (user && user.roles && user.roles.includes('admin')) { return redirect('/dashboard'); } return next(error);",
    "for (let i = 0; i < items.length; i += 1) { console.log(i, items[i].name, items[i].price); }",
    "async function fetchUser(id) { const res = await fetch('/api/users/' + id); if (!res.ok) throw new Error('failed'); return res.json(); }",
    "const sorted = data.slice().sort((a, b) => b.score - a.score).slice(0, 10).map(row => row.name);"
  ];

  var NUMBERS_TEXT = [
    "Order 24 units at $39.99 each, total $959.76, delivery by 2025-03-18. Reference code 84720. Call 555-0142 before 09:30.",
    "The report covers 12 months, 52 weeks, 365 days, 8760 hours, and 525600 minutes. Growth was 18.4 percent over 3 quarters.",
    "Mix 250 grams flour, 2 eggs, 60 grams sugar, and 1.5 teaspoons salt. Bake at 180 degrees for 35 minutes. Serves 8 people."
  ];

  // 随机英文单词（计时测试 / 弱项训练）
  var COMMON_WORDS = [
    "the", "be", "to", "of", "and", "a", "in", "that", "have", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
    "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", "all", "would",
    "there", "their", "what", "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can",
    "like", "time", "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could", "them",
    "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think", "also", "back", "after", "use",
    "two", "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", "these", "give", "day",
    "most", "us", "great", "between", "need", "large", "often", "hand", "part", "place", "case", "week", "point", "water",
    "world", "light", "music", "field", "after", "never", "start", "play", "story", "point", "still", "learn", "change",
    "right", "sound", "spell","power","water","money","story","fact","thing","month","lot","test","quick","brown","young",
    "paper","phone","table","chair","house","smile","river","music","dream","green","black","white","early","later","paper",
    "type","word","speed","skill","finger","keyboard","practice","letter","space","enter","shift","mouse","screen","click",
    "focus","clear","quiet","loud","fast","slow","smooth","steady","ready","begin","again","maybe","almost","enough","whole",
    "short","long","small","large","happy","ready","simple","common","strong","special","possible","important","different"
  ];

  // 词汇风暴游戏用词：短、常见（<= 7 个字母）
  var GAME_WORDS = [
    "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her", "was", "one", "our", "out", "day", "get", "has",
    "him", "his", "how", "man", "new", "now", "old", "see", "two", "way", "who", "boy", "did", "its", "let", "put", "say", "she",
    "too", "use", "dad", "mom", "sun", "run", "fun", "cat", "dog", "fox", "owl", "bee", "ant", "fly", "car", "bus", "map", "key",
    "cup", "box", "bag", "code", "type", "fast", "slow", "test", "race", "game", "play", "word", "text", "file", "disk", "menu", "icon", "data",
    "link", "line", "list", "node", "port", "root", "site", "sync", "task", "user", "view", "wifi", "zoom", "hash", "java", "ruby", "perl", "able",
    "acid", "aged", "also", "area", "army", "away", "baby", "back", "ball", "band", "bank", "bare", "barn", "base", "beam", "bean", "bear", "beat",
    "been", "beer", "bell", "belt", "best", "bike", "bill", "bird", "bite", "blue", "board", "boat", "body", "bold", "bolt", "bone", "book", "boom",
    "born", "boss", "both", "bowl", "bulk", "burn", "bush", "busy", "calm", "came", "camp", "card", "care", "cart", "case", "cash", "cast", "cave",
    "cell", "chat", "chef", "chip", "city", "clay", "clip", "club", "coal", "coat", "coil", "coin", "cold", "colt", "comb", "come", "cook", "cool",
    "cope", "copy", "cord", "core", "corn", "cost", "crew", "crop", "crow", "cube", "cult", "cure", "curl", "cute", "dare", "dark", "date", "dawn",
    "dead", "deal", "dear", "debt", "deck", "deed", "deep", "deer", "deny", "desk", "dial", "dice", "diet", "dirt", "dish", "does", "done", "door",
    "dose", "dove", "down", "drag", "draw", "drew", "drop", "drum", "duck", "duel", "duke", "dust", "duty", "each", "earn", "ease", "east", "easy",
    "edge", "epic", "even", "ever", "evil", "exit", "face", "fact", "fade", "fail", "fair", "fall", "farm", "fate", "fear", "feed", "feel", "feet",
    "fell", "felt", "fill", "film", "find", "fine", "fire", "firm", "fish", "fist", "five", "flag", "flat", "flew", "flip", "flow", "foam", "foil",
    "fold", "folk", "food", "foot", "ford", "fore", "fork", "form", "fort", "foul", "four", "free", "frog", "from", "fuel", "full", "fume", "fund",
    "furn", "fury", "fuse", "gain", "gale", "gang", "garb", "gate", "gave", "gaze", "gear", "gene", "gift", "gird", "girl", "give", "glad", "glee",
    "glow", "glue", "goal", "goat", "goes", "gold", "golf", "gone", "good", "grab", "gray", "grew", "grid", "grim", "grin", "grip", "grow", "gulf",
    "guru", "gush", "gust", "hail", "hair", "half", "hall", "halo", "halt", "hand", "hang", "hard", "hare", "harm", "harp", "hate", "haul", "have",
    "hawk", "haze", "head", "heal", "heap", "hear", "heat", "heel", "heir", "held", "hell", "helm", "help", "herb", "herd", "here", "hero", "hide",
    "high", "hike", "hill", "hint", "hire", "hold", "hole", "holy", "home", "hood", "hook", "hope", "horn", "horse", "host", "hour", "huge", "hull",
    "hunt", "hurt", "hush", "idea", "idle", "inch", "info", "into", "iron", "isle", "item", "jade", "jail", "jazz", "jeep", "jerk", "jest", "jive",
    "join", "joke", "jolt", "judo", "jump", "junk", "jury", "just", "keen", "keep", "kelp", "kept", "keys", "kick", "kill", "kiln", "kind", "king",
    "kiss", "kite", "knee", "knew", "knit", "knot", "know", "lace", "lack", "lady", "laid", "lake", "lamb", "lamp", "land", "lane", "last", "late",
    "lawn", "laws", "lazy", "lead", "leaf", "leak", "lean", "leap", "left", "lend", "lens", "lent", "less", "liar", "lice", "lick", "life", "lift",
    "like", "lily", "limb", "lime", "limp", "lion", "live", "load", "loaf", "loan", "lock", "loft", "lone", "long", "look", "loop", "lord", "lore",
    "lose", "loss", "lost", "loud", "love", "luck", "lull", "lump", "lung", "lure", "lurk", "lush", "lust", "lying", "lynx", "lyre", "mace", "made",
    "magic", "maid", "mail", "main", "maize", "make", "male", "mall", "malt", "manor", "many", "maps", "mare", "mark", "mart", "mash", "mask", "mass",
    "mast", "mate", "math", "maze", "mead", "meal", "mean", "meat", "meek", "meet", "meld", "melt", "memo", "mere", "mesh", "mice", "mild", "mile",
    "milk", "mill", "mind", "mine", "mini", "mint", "mist", "mite", "moan", "moat", "mode", "mold", "mole", "monk", "mood", "moon", "more", "moss",
    "most", "moth", "move", "much", "muck", "mud", "muff", "mule", "muse", "mush", "must", "mute", "myth", "nail", "name", "navy", "near", "neat",
    "neck", "need", "nest", "news", "next", "nice", "nine", "noise", "none", "nook", "noon", "norm", "nose", "note", "noun", "nova", "nude", "null",
    "numb", "oath", "obey", "ocean", "odds", "odor", "oils", "okay", "omen", "once", "only", "onto", "open", "oral", "oval", "oven", "over", "owed",
    "pace", "pack", "pact", "pale", "palm", "pane", "park", "part", "pass", "past", "path", "peak", "pear", "peas", "peel", "peer", "peg", "pen",
    "perch", "peril", "pet", "phase", "phone", "pick", "pier", "pigs", "pile", "pill", "pine", "ping", "pink", "pipe", "pity", "plan", "plea", "plod",
    "plot", "plow", "plug", "plum", "plus", "poke", "pole", "poll", "pond", "pony", "pool", "poor", "pope", "pork", "pose", "post", "pour", "pout",
    "pray", "prey", "pride", "prim", "prod", "prom", "prop", "pull", "pulp", "pump", "punk", "pure", "push", "quad", "quay", "raid", "rail", "rain",
    "rake", "ramp", "rang", "rank", "rare", "rash", "rate", "rave", "read", "real", "ream", "reap", "rear", "reef", "reel", "rein", "rely", "rend",
    "rent", "rest", "ribs", "rice", "rich", "ride", "rife", "riff", "rift", "rill", "rime", "ring", "riot", "ripe", "rise", "risk", "rite", "road",
    "roam", "roar", "robe", "rock", "rode", "role", "roll", "romp", "roof", "room", "rope", "rose", "rosy", "rued", "ruin", "rule", "rung", "runt",
    "rural", "rush", "rust", "sack", "safe", "sage", "said", "sail", "sake", "sale", "salt", "same", "sand", "sane", "sang", "sank", "sash", "save",
    "scan", "scar", "seal", "seam", "sear", "seas", "seat", "seed", "seek", "seem", "seen", "self", "sell", "semi", "send", "sent", "sept", "serf",
    "sets", "sewn", "shag", "sham", "shed", "shin", "ship", "shoe", "shoo", "shop", "shot", "show", "shun", "shut", "sick", "side", "sift", "sigh",
    "sign", "silk", "silo", "silt", "sing", "sink", "sips", "sire", "size", "skid", "skim", "skin", "skip", "skis", "skull", "slab", "slag", "slam",
    "slap", "slat", "slaw", "sled", "slew", "slid", "slim", "slip", "slit", "slog", "slot", "slug", "slum", "slur", "smog", "smok", "snap", "snip",
    "snob", "snow", "snub", "snug", "soak", "soap", "soar", "sock", "soda", "sofa", "soft", "soil", "sold", "sole", "solo", "some", "song", "soon",
    "sore", "sort", "soul", "soup", "sour", "sown", "span", "spar", "spec", "sped", "spin", "spit", "spot", "spry", "spud", "spur", "stab", "star",
    "stay", "stem", "step", "stew", "stir", "stop", "stub", "stud", "stun", "such", "sued", "suit", "sulk", "sum", "sung", "sunk", "sure", "surf",
    "swam", "swan", "swap", "swat", "swim", "swum", "tabs", "tack", "taco", "tact", "tail", "take", "tale", "talk", "tall", "tame", "tang", "tank",
    "tape", "taps", "taxi", "teal", "team", "tear", "teas", "teat", "teem", "teen", "teeth", "tell", "temp", "tend", "tent", "term", "tern", "than",
    "that", "thaw", "them", "then", "they", "thin", "this", "thus", "tick", "tide", "tidy", "tier", "tiff", "tile", "till", "tilt", "time", "tine",
    "tiny", "tips", "tire", "toad", "toes", "told", "toll", "tomb", "tone", "tong", "tony", "took", "tool", "tops", "tore", "torn", "tort", "toss",
    "tour", "town", "trap", "tray", "tree", "trek", "trim", "trio", "trip", "trod", "trot", "troy", "true", "tube", "tuck", "tuft", "tuna", "tune",
    "turf", "turn", "tusk", "tutu", "twig", "twin", "twist", "typo", "ugly", "undo", "unit", "unto", "upon", "urge", "used", "vain", "vale", "vamp",
    "vane", "vans", "vary", "vase", "vast", "veal", "veer", "veil", "vein", "vent", "verb", "very", "vest", "veto", "vial", "vibe", "vice", "vine",
    "viol", "visa", "vise", "void", "vole", "vote", "wade", "wage", "wail", "wait", "wake", "walk", "wall", "wand", "wane", "want", "ward", "warm",
    "warn", "wart", "wary", "wash", "wasp", "wave", "waxy", "ways", "weak", "wealth", "wear", "weed", "week", "weep", "weir", "weld", "well", "welt",
    "went", "wept", "were", "west", "wham", "what", "wheat", "wheel", "whip", "whir", "whit", "whiz", "whom", "wick", "wide", "wife", "wild", "will",
    "wilt", "wind", "wine", "wing", "wink", "wino", "wipe", "wire", "wise", "wish", "wisp", "with", "woke", "wolf", "woman", "women", "won", "wonder",
    "wood", "wool", "wore", "work", "worm", "worn", "wort", "wove", "wrap", "writ", "yard", "yarn", "yawn", "yeah", "year", "yell", "yelp", "yet",
    "yoga", "yoke", "yolk", "your", "yowl", "yule", "zany", "zeal", "zero", "zest", "zinc", "zone"
  ];

  var CATEGORIES = [
    { id: 'quotes', label: '英文名言', build: function (rnd) { return rnd.pick(QUOTES); } },
    { id: 'prose', label: '连贯段落', build: function (rnd) { return rnd.pick(PROSE); } },
    { id: 'words', label: '随机单词', build: function (rnd) { return rnd.words(46); } },
    { id: 'code', label: '代码片段', build: function (rnd) { return rnd.pick(CODE); } },
    { id: 'numbers', label: '数字与价格', build: function (rnd) { return rnd.pick(NUMBERS_TEXT); } }
  ];

  // —— 可复现的简单随机工具 ——
  function Rng(seed) {
    var s = (seed >>> 0) || (Date.now() >>> 0);
    function next() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    return {
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      },
      words: function (n) {
        return this.shuffle(COMMON_WORDS).slice(0, n).join(' ');
      }
    };
  }

  window.KC_DATA = {
    FINGERS: FINGERS,
    ROWS: ROWS,
    CHAR_FINGER: CHAR_FINGER,
    LESSONS: LESSONS,
    CATEGORIES: CATEGORIES,
    COMMON_WORDS: COMMON_WORDS,
    GAME_WORDS: GAME_WORDS,
    QUOTES: QUOTES,
    Rng: Rng
  };
})();
