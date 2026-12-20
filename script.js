
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const stateKey = "terra-academy-v1";

const defaults = {
  xp: 0,
  coins: 0,
  level: 1,
  streak: 0,
  lastVisit: "",
  completed: {},
  stage: {},
  badges: [],
  gamesPlayed: 0,
  correct: 0,
  wrong: 0,
  theme: "dark",
  sound: false,
  history: []
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(stateKey) || "{}");
    return { ...defaults, ...saved };
  } catch {
    return { ...defaults };
  }
}

let state = loadState();

let chapters = [];
let games = [];
let currentChapter = null;
let quizIndex = 0;
let quizScore = 0;
let quizItems = [];
let gameIndex = 0;
let gameScore = 0;
let activeGame = null;

const fa = n => new Intl.NumberFormat("fa-IR").format(n);

function save() {
  state.level = Math.floor(state.xp / 250) + 1;

  try {
    localStorage.setItem(stateKey, JSON.stringify(state));
  } catch (error) {
    console.error("ذخیره پیشرفت انجام نشد:", error);
  }

  updateStats();
}

function updateStats() {
  const topLevel = $("#topLevel");
  const heroXp = $("#heroXp");
  const heroStreak = $("#heroStreak");
  const statsGrid = $("#statsGrid");

  if (topLevel) topLevel.textContent = `سطح ${fa(state.level)}`;
  if (heroXp) heroXp.textContent = `${fa(state.xp)} XP`;
  if (heroStreak) heroStreak.textContent = `${fa(state.streak)} روز 🔥`;

  const stats = [
    ["✦", "امتیاز تجربه", fa(state.xp)],
    ["◈", "سکه‌های تِرا", fa(state.coins)],
    ["🏅", "نشان‌ها", fa(state.badges.length)],
    ["🔥", "زنجیرهٔ فعالیت", `${fa(state.streak)} روز`]
  ];

  if (statsGrid) {
    statsGrid.innerHTML = stats.map(x => `
      <div class="stat-card">
        <div class="stat-icon">${x[0]}</div>
        <div>
          <small>${x[1]}</small>
          <b>${x[2]}</b>
        </div>
      </div>
    `).join("");
  }
}

function award(xp = 25, coins = 5, badge) {
  state.xp += xp;
  state.coins += coins;

  if (badge && !state.badges.includes(badge)) {
    state.badges.push(badge);
  }

  save();
  toast(`+${fa(xp)} XP و +${fa(coins)} سکه دریافت کردی!`);
}

function toast(msg) {
  const t = document.createElement("div");
  t.textContent = msg;

  t.style.cssText = `
    position:fixed;
    bottom:22px;
    left:22px;
    z-index:999;
    background:#162b49;
    color:#fff;
    padding:13px 18px;
    border:1px solid #5ee7df66;
    border-radius:12px;
    box-shadow:0 10px 30px #0005;
    font-size:12px
  `;

  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

function icon(i) {
  return [
    "⚛️", "🧪", "🌱", "🏃", "💪",
    "🌋", "🦴", "💧", "⚙️", "🪐",
    "🦋", "🌿", "🐚", "🦎", "🌳"
  ][i % 15];
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function chapterCard(c) {
  const pct = state.completed[c.id]
    ? 100
    : (state.stage[c.id] || 0) * 16;

  return `
    <article class="chapter-card" data-chapter="${c.id}">
      <div class="chapter-top">
        <span class="chapter-num">فصل ${fa(c.id)}</span>
        <span class="chapter-symbol">${icon(c.id - 1)}</span>
      </div>

      <h3>${escapeHtml(c.title)}</h3>
      <p>${escapeHtml(c.intro || "")}</p>

      <div class="progress-track">
        <span style="width:${pct}%"></span>
      </div>

      <div class="card-foot">
        <span>${pct ? `پیشرفت ${fa(pct)}٪` : "آمادهٔ شروع"}</span>
        <span>ورود به فصل ←</span>
      </div>
    </article>
  `;
}

function gameCard(g) {
  const emojis = [
    "🔬", "🗝️", "🚪", "🪐", "🧩",
    "🧫", "🕵️", "⚡", "🧠", "🔗",
    "🔌", "🌍", "🦴", "🧬", "🧪",
    "🌋", "🫀", "🏆", "🔎", "👑"
  ];

  return `
    <article class="game-card" data-game="${g.id}">
      <div class="game-emoji">
        ${emojis[(Number(g.id) - 1 + 20) % 20]}
      </div>

      <h3>${escapeHtml(g.name)}</h3>
      <p>${escapeHtml(g.category || "مأموریت علمی")} · ۳ مرحله</p>
      <span class="play">شروع مأموریت ←</span>
    </article>
  `;
}

const homeMarkup = `
  <section class="hero">
    <div class="hero-copy">
      <div class="eyebrow">
        <span class="pulse"></span>
        مرکز فرماندهی یادگیری
      </div>

      <h1>
        جهان را کشف کن؛<br>
        <em>دانشمندِ تِرا</em> شو.
      </h1>

      <p>
        ۱۵ فصل علوم نهم، آزمایش‌های تعاملی و
        ۲۰ مأموریت بازی‌محور در یک سفر علمی.
      </p>

      <div class="hero-buttons">
        <button class="btn primary" data-view="chapters">
          شروع ماجراجویی ←
        </button>

        <button class="btn ghost" data-view="games">
          رفتن به بازی‌ها
        </button>
      </div>

      <div class="hero-meta">
        <span>✦ یادگیری با مأموریت</span>
        <span>◈ ذخیرهٔ خودکار</span>
        <span>⌁ آفلاین‌محور</span>
      </div>
    </div>

    <div class="planet-scene">
      <div class="orbit orbit-one"></div>
      <div class="orbit orbit-two"></div>

      <div class="planet">
        <div class="planet-ring"></div>
        <span>تِرا</span>
      </div>

      <div class="moon">●</div>

      <div class="floating-card card-xp">
        <small>امتیاز تجربه</small>
        <b id="heroXp">${fa(state.xp)} XP</b>
      </div>

      <div class="floating-card card-streak">
        <small>زنجیرهٔ فعالیت</small>
        <b id="heroStreak">${fa(state.streak)} روز 🔥</b>
      </div>
    </div>
  </section>

  <section class="stats-grid" id="statsGrid"></section>

  <section class="section-head">
    <div>
      <div class="eyebrow">نقشهٔ مأموریت‌ها</div>
      <h2>از کجا شروع می‌کنی؟</h2>
    </div>

    <button class="text-btn" data-view="chapters">
      همهٔ فصل‌ها ←
    </button>
  </section>

  <section id="featuredChapters" class="chapter-grid"></section>

  <section class="section-head">
    <div>
      <div class="eyebrow">تمرین با بازی</div>
      <h2>مأموریت‌های منتخب</h2>
    </div>

    <button class="text-btn" data-view="games">
      همهٔ بازی‌ها ←
    </button>
  </section>

  <section id="featuredGames" class="game-grid"></section>
`;

function bindHome() {
  updateStats();

  const featuredChapters = $("#featuredChapters");
  const featuredGames = $("#featuredGames");

  if (featuredChapters) {
    featuredChapters.innerHTML =
      chapters.slice(0, 6).map(chapterCard).join("");
  }

  if (featuredGames) {
    featuredGames.innerHTML =
      games.slice(0, 4).map(gameCard).join("");
  }
}

function page(title, sub, content) {
  $("#app").innerHTML = `
    <div class="page-title">
      <div class="eyebrow">آکادمی تِرا / ${title}</div>
      <h1>${title}</h1>
      <p>${sub}</p>
    </div>
    ${content}
  `;
}

function showChapters() {
  page(
    "نقشهٔ ۱۵ فصل",
    "هر فصل را انتخاب کن و با انجام مأموریت‌ها پیشرفت کن.",
    `
      <div class="toolbar">
        <input
          class="search"
          id="chapterSearch"
          placeholder="جست‌وجوی فصل..."
        >
      </div>

      <section id="allChapters" class="chapter-grid">
        ${chapters.map(chapterCard).join("")}
      </section>
    `
  );
}

function showGames() {
  page(
    "بازی‌های علمی",
    "۲۰ مأموریت علمی؛ هر بازی شامل پرسش و بازخورد آموزشی است.",
    `
      <div class="toolbar">
        <input
          class="search"
          id="gameSearch"
          placeholder="جست‌وجوی بازی..."
        >
      </div>

      <section id="allGames" class="game-grid">
        ${games.map(gameCard).join("")}
      </section>
    `
  );
}

function showChapter(id) {
  currentChapter = chapters.find(c => Number(c.id) === Number(id));

  if (!currentChapter) return;

  const c = currentChapter;

  const tabs = [
    "معرفی و درس‌نامه",
    "نکات مفهومی",
    "واژه‌نامه",
    "فلش‌کارت",
    "تمرین و آزمون",
    "آزمایش مجازی",
    "چالش نهایی"
  ];

  page(
    `فصل ${fa(c.id)}: ${c.title}`,
    c.intro || "",
    `
      <div class="lesson-layout">
        <aside class="panel lesson-menu">
          ${tabs.map((t, i) => `
            <button
              data-tab="${i}"
              class="${i === 0 ? "active" : ""}"
            >
              ${["✦", "◈", "⌕", "▤", "✓", "⚗", "★"][i]}
              ${t}
            </button>
          `).join("")}
        </aside>

        <article class="panel lesson-content" id="lessonBody"></article>
      </div>
    `
  );

  showTab(0);

  $$("[data-tab]").forEach(b => {
    b.onclick = () => {
      $$("[data-tab]").forEach(x => x.classList.remove("active"));
      b.classList.add("active");
      showTab(Number(b.dataset.tab));
    };
  });
}

function showTab(n) {
  const c = currentChapter;
  const body = $("#lessonBody");

  if (!c || !body) return;

  let html = "";

  if (n === 0) {
    html = `
      <div class="eyebrow">
        کاوش علمی · فصل ${fa(c.id)}
      </div>

      <h2>${escapeHtml(c.title)}</h2>
      <p>${escapeHtml(c.intro || "")}</p>

      <h3>درس‌نامهٔ تألیفی</h3>
      <p>${escapeHtml(c.lesson || "محتوای درس‌نامه هنوز تکمیل نشده است.")}</p>

      <div class="info-box">
        <b>پیوند با زندگی روزمره</b><br>
        ${escapeHtml(c.example || "برای این فصل مثالی ثبت نشده است.")}
      </div>

      <p>
        برای یادگیری عمیق، ابتدا مفهوم را با زبان خود بازگو کن،
        سپس یک نمونهٔ تازه پیدا کن و شواهد آن را بنویس.
      </p>
    `;
  }

  if (n === 1) {
    html = `
      <h2>نکات مفهومی</h2>
      ${(c.concepts || []).map(x => `
        <div class="info-box">✦ ${escapeHtml(x)}</div>
      `).join("")}
    `;
  }

  if (n === 2) {
    html = `
      <h2>واژه‌نامهٔ علمی</h2>
      ${(c.glossary || []).map(x => `
        <div class="info-box">
          <b>${escapeHtml(x.term)}</b><br>
          ${escapeHtml(x.definition)}
        </div>
      `).join("")}
    `;
  }

  if (n === 3) {
    html = `
      <h2>فلش‌کارت‌های فصل</h2>
      <p>روی کارت بزن تا پاسخ را ببینی.</p>

      <div id="flashDeck">
        ${(c.flashcards || []).map((f, i) => `
          <button class="option flash" data-flash="${i}">
            <b>${escapeHtml(f.front)}</b>
            <span hidden>${escapeHtml(f.back)}</span>
          </button>
        `).join("")}
      </div>
    `;
  }

  if (n === 4) {
    html = `
      <h2>تمرین و آزمون پایان فصل</h2>
      <p>برای هر پاسخ، بازخورد آموزشی می‌بینی.</p>

      <div class="info-box">
        آزمون کوتاه شامل ${fa((c.quiz || []).length)} پرسش است.
        برای عبور از مرحله، حداقل دو پاسخ درست لازم است.
      </div>

      <button class="btn primary" id="startChapterQuiz">
        شروع آزمون فصل
      </button>
    `;
  }

  if (n === 5) {
    const exp = c.experiment || {
      title: "آزمایش این فصل",
      description: "آزمایش برای این فصل هنوز تعریف نشده است.",
      variables: []
    };

    html = `
      <h2>${escapeHtml(exp.title)}</h2>
      <p>${escapeHtml(exp.description)}</p>

      <div class="lab-controls">
        ${(exp.variables || []).map((v, i) => `
          <label>
            ${escapeHtml(v.name)}:
            <b id="var${i}">${v.default}</b>

            <input
              type="range"
              min="${v.min}"
              max="${v.max}"
              value="${v.default}"
              id="range${i}"
            >
          </label>
        `).join("")}
      </div>

      <div class="lab-result" id="experimentResult">
        مقدار متغیرها را تغییر بده و سپس نتیجه را تحلیل کن.
      </div>

      <button class="btn primary" id="runExperiment">
        اجرای آزمایش
      </button>
    `;
  }

  if (n === 6) {
    html = `
      <h2>چالش نهایی فصل</h2>
      <p>${escapeHtml(c.challenge || "چالش این فصل هنوز تعریف نشده است.")}</p>

      <textarea
        id="challengeText"
        class="search"
        style="width:100%;min-height:110px"
        placeholder="پاسخ و شواهد خود را بنویس..."
      ></textarea>

      <div class="lesson-actions">
        <button class="btn primary" id="submitChallenge">
          ثبت چالش و تکمیل فصل
        </button>
      </div>
    `;
  }

  body.innerHTML = html;

  if (n === 3) {
    $$("[data-flash]").forEach(b => {
      b.onclick = () => {
        const s = b.querySelector("span");
        s.hidden = !s.hidden;
      };
    });
  }

  if (n === 4) {
    const start = $("#startChapterQuiz");

    if (start) {
      start.onclick = () => {
        const quiz = c.quiz || [];

        if (!quiz.length) {
          toast("برای این فصل هنوز پرسشی ثبت نشده است.");
          return;
        }

        startQuiz(quiz, `آزمون فصل ${c.id}`, () => {
          if (quizScore >= 2) {
            state.completed[c.id] = true;
            state.stage[c.id] = 6;
            award(90, 20, "دانشمند فصل");
          } else {
            award(20, 5);
          }
        });
      };
    }
  }

  if (n === 5) {
    const variables = (c.experiment || {}).variables || [];

    variables.forEach((v, i) => {
      const range = $(`#range${i}`);
      const output = $(`#var${i}`);

      if (range && output) {
        range.oninput = e => {
          output.textContent = e.target.value;
        };
      }
    });

    const run = $("#runExperiment");

    if (run) {
      run.onclick = () => {
        const values = variables.map((v, i) => {
          const input = $(`#range${i}`);
          return input ? Number(input.value) : Number(v.default);
        });

        const result = $("#experimentResult");

        if (result) {
          result.textContent =
            `مقادیر انتخاب‌شده: ${values.map(fa).join("، ")}. ` +
            "این مقادیر را با هم مقایسه کن و دربارهٔ رابطهٔ متغیرها نتیجه‌گیری کن.";
        }

        award(15, 3);
      };
    }
  }

  if (n === 6) {
    const submit = $("#submitChallenge");

    if (submit) {
      submit.onclick = () => {
        const text = $("#challengeText").value.trim();

        if (text.length < 20) {
          toast("پاسخ را با چند جمله و شواهد کامل‌تر کن.");
          return;
        }

        state.completed[c.id] = true;
        state.stage[c.id] = 6;

        award(60, 15, "کاوشگر کنجکاو");
        toast("چالش ثبت شد؛ فصل تکمیل شد.");
      };
    }
  }
}

function startQuiz(items, title, onDone) {
  quizItems = [...items];
  quizIndex = 0;
  quizScore = 0;
  window.quizDone = onDone;
  renderQuiz(title);
}

function renderQuiz(title) {
  const q = quizItems[quizIndex];

  if (!q) {
    closeModal();

    if (window.quizDone) {
      window.quizDone();
      window.quizDone = null;
    }

    return;
  }

  const opts = q.options || [];

  openModal(`
    <div class="modal-head">
      <div>
        <div class="eyebrow">${escapeHtml(title)}</div>
        <b>پرسش ${fa(quizIndex + 1)} از ${fa(quizItems.length)}</b>
      </div>

      <button class="close" id="modalClose">✕</button>
    </div>

    <div class="progress-track">
      <span style="width:${(quizIndex / quizItems.length) * 100}%"></span>
    </div>

    <div class="question">${escapeHtml(q.q)}</div>

    <div id="quizOptions">
      ${opts.map((o, i) => `
        <button class="option" data-answer="${i}">
          ${escapeHtml(o)}
        </button>
      `).join("")}
    </div>

    <div id="quizFeedback"></div>

    <button class="btn primary" id="nextQuestion" hidden>
      پرسش بعدی ←
    </button>
  `);

  $("#modalClose").onclick = closeModal;

  $$("[data-answer]").forEach(b => {
    b.onclick = () => {
      if (!$("#nextQuestion").hidden) return;

      const correct = Number(b.dataset.answer) === Number(q.answer);

      $$("[data-answer]").forEach(x => {
        x.disabled = true;

        if (Number(x.dataset.answer) === Number(q.answer)) {
          x.classList.add("correct");
        }
      });

      if (!correct) {
        b.classList.add("wrong");
      } else {
        quizScore++;
        state.correct++;
        award(12, 2);
      }

      if (!correct) state.wrong++;

      save();

      $("#quizFeedback").innerHTML = `
        <div class="feedback">
          ${correct ? "آفرین! پاسخ درست است." : "این بار درست نبود."}
          ${escapeHtml(q.why || "")}
        </div>
      `;

      $("#nextQuestion").hidden = false;
    };
  });

  $("#nextQuestion").onclick = () => {
    quizIndex++;
    renderQuiz(title);
  };
}

function openModal(html) {
  $("#modalRoot").innerHTML = `
    <div class="modal-backdrop">
      <div class="modal">${html}</div>
    </div>
  `;
}

function closeModal() {
  $("#modalRoot").innerHTML = "";
}

function playGame(id) {
  activeGame = games.find(g => Number(g.id) === Number(id));

  if (!activeGame) return;

  gameIndex = 0;
  gameScore = 0;

  if (!Array.isArray(activeGame.questions) || !activeGame.questions.length) {
    toast("مراحل این بازی هنوز تعریف نشده‌اند.");
    return;
  }

  renderGame();
}

function renderGame() {
  const questions = activeGame.questions || [];
  const q = questions[gameIndex];

  if (!q) {
    closeModal();

    state.gamesPlayed++;

    if (gameScore >= 2) {
      award(80, 18, "قهرمان بازی");
    } else {
      award(25, 5);
    }

    save();
    return;
  }

  const options = q.opts || [];

  openModal(`
    <div class="modal-head">
      <div>
        <div class="eyebrow">
          مأموریت ${fa(activeGame.id)} / ${escapeHtml(activeGame.name)}
        </div>

        <b>مرحله ${fa(gameIndex + 1)} از ${fa(questions.length)}</b>
      </div>

      <button class="close" id="modalClose">✕</button>
    </div>

    <div class="question">${escapeHtml(q.q)}</div>

    ${options.map((o, i) => `
      <button class="option" data-gameanswer="${i}">
        ${escapeHtml(o)}
      </button>
    `).join("")}

    <div id="gameFeedback"></div>

    <button class="btn primary" id="gameNext" hidden>
      مرحلهٔ بعد ←
    </button>

    <div class="card-foot">
      قانون: ${escapeHtml(activeGame.rules || "")}
      · موفقیت: ${escapeHtml(activeGame.success || "")}
    </div>
  `);

  $("#modalClose").onclick = closeModal;

  $$("[data-gameanswer]").forEach(b => {
    b.onclick = () => {
      if (!$("#gameNext").hidden) return;

      const ok = Number(b.dataset.gameanswer) === Number(q.a);

      $$("[data-gameanswer]").forEach(x => {
        x.disabled = true;

        if (Number(x.dataset.gameanswer) === Number(q.a)) {
          x.classList.add("correct");
        }
      });

      if (!ok) {
        b.classList.add("wrong");
      } else {
        gameScore++;
      }

      $("#gameFeedback").innerHTML = `
        <div class="feedback">
          ${ok ? "درست است!" : "پاسخ صحیح مشخص شد."}
          ${escapeHtml(q.why || "")}
        </div>
      `;

      $("#gameNext").hidden = false;
    };
  });

  $("#gameNext").onclick = () => {
    gameIndex++;
    renderGame();
  };
}

function showLab() {
  page(
    "آزمایشگاه مجازی",
    "متغیرها را کنترل کن، پیش‌بینی بساز و نتیجه را تفسیر کن.",
    `
      <div class="panel lesson-content">
        <h2>مدل مدار الکتریکی ساده</h2>

        <p>
          باتری، مقاومت و سیم را در یک مدار ساده در نظر بگیر.
          این شبیه‌سازی آموزشی از قانون اهم استفاده می‌کند:
          شدت جریان برابر ولتاژ تقسیم بر مقاومت است.
        </p>

        <div class="lab-controls">
          <label>
            ولتاژ باتری:
            <b id="voltVal">۶</b> ولت

            <input id="volt" type="range" min="1" max="12" value="6">
          </label>

          <label>
            مقاومت:
            <b id="resVal">۳</b> اهم

            <input id="res" type="range" min="1" max="12" value="3">
          </label>
        </div>

        <div class="lab-result" id="circuitResult">
          جریان مدار: ۲ آمپر · لامپ روشن است.
        </div>

        <div class="lesson-actions">
          <button class="btn primary" id="simulateCircuit">
            محاسبه و مشاهده
          </button>

          <button class="mini-btn" id="resetCircuit">
            بازنشانی
          </button>
        </div>

        <div class="info-box">
          نکتهٔ ایمنی: این فقط مدل مجازی است.
          برای آزمایش واقعی، از برق شهری استفاده نکنید.
        </div>
      </div>
    `
  );

  function calc() {
    const v = Number($("#volt").value);
    const r = Number($("#res").value);

    $("#voltVal").textContent = fa(v);
    $("#resVal").textContent = fa(r);

    $("#circuitResult").textContent =
      `جریان مدار: ${fa((v / r).toFixed(2))} آمپر. ` +
      "با افزایش مقاومت و ثابت بودن ولتاژ، جریان کاهش می‌یابد.";
  }

  $("#volt").oninput = calc;
  $("#res").oninput = calc;

  $("#simulateCircuit").onclick = () => {
    calc();
    award(10, 2);
  };

  $("#resetCircuit").onclick = () => {
    $("#volt").value = 6;
    $("#res").value = 3;
    calc();
  };
}

function showProfile() {
  page(
    "پروفایل دانش‌آموز",
    "مسیر رشد علمی و نشان‌های افتخار تو.",
    `
      <div class="profile-grid">
        <div class="panel lesson-content">
          <div class="avatar">🚀</div>
          <h2>کاوشگر تِرا</h2>

          <p>سطح ${fa(state.level)} · ${fa(state.xp)} امتیاز تجربه</p>

          <div class="progress-track">
            <span style="width:${state.xp % 250 / 250 * 100}%"></span>
          </div>

          <p>${fa(state.xp % 250)} از ۲۵۰ XP تا سطح بعدی</p>
        </div>

        <div class="panel lesson-content">
          <h2>آمار یادگیری</h2>
          <p>فصل‌های تکمیل‌شده: ${fa(Object.keys(state.completed).length)} از ۱۵</p>
          <p>بازی‌های انجام‌شده: ${fa(state.gamesPlayed)}</p>
          <p>پاسخ درست: ${fa(state.correct)} · نیازمند مرور: ${fa(state.wrong)}</p>
          <p>سکه‌ها: ${fa(state.coins)}</p>
        </div>

        <div class="panel lesson-content" style="grid-column:1/-1">
          <h2>نشان‌های افتخار</h2>

          <div class="badge-list">
            ${
              state.badges.length
                ? state.badges.map(b => `
                    <span class="badge-item">🏅 ${escapeHtml(b)}</span>
                  `).join("")
                : '<span class="empty">هنوز نشانی نگرفته‌ای؛ اولین مأموریت را کامل کن!</span>'
            }
          </div>

          <div class="lesson-actions">
            <button class="mini-btn" id="resetProgress">
              بازنشانی پیشرفت
            </button>
          </div>
        </div>
      </div>
    `
  );

  $("#resetProgress").onclick = () => {
    if (confirm("همهٔ پیشرفت محلی پاک شود؟")) {
      localStorage.removeItem(stateKey);
      location.reload();
    }
  };
}

function showAssistant() {
  page(
    "دستیار هوشمند تِرا",
    "پرسش علمی خود را بپرس؛ در صورت تنظیم کلید Groq، پاسخ آنلاین دریافت می‌کنی.",
    `
      <div class="panel lesson-content">
        <div class="chat">
          <div id="chatLog" class="chat-log">
            ${
              (state.history || []).map(m => `
                <div class="bubble ${m.role === "user" ? "user" : "bot"}">
                  ${escapeHtml(m.content)}
                </div>
              `).join("")
              ||
              `<div class="bubble bot">
                سلام! من تِرا هستم. می‌توانم مفاهیم علوم نهم را ساده توضیح بدهم،
                مثال بزنم و در حل تمرین راهنمایی‌ات کنم.
              </div>`
            }
          </div>

          <form class="chat-form" id="chatForm">
            <input
              class="search"
              id="chatInput"
              placeholder="سؤال علمی خود را بنویس..."
              maxlength="1500"
              required
            >

            <button class="btn primary">ارسال</button>
          </form>
        </div>

        <div class="info-box">
          برای حفظ حریم خصوصی، فقط متنی که در این گفت‌وگو ارسال می‌کنی
          به سرور فرستاده می‌شود. تاریخچه در همین مرورگر ذخیره می‌شود.
        </div>
      </div>
    `
  );

  $("#chatForm").onsubmit = sendChat;
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}

async function sendChat(e) {
  e.preventDefault();

  const input = $("#chatInput");
  const msg = input.value.trim();

  if (!msg) return;

  const previousHistory = state.history.slice(-12);

  state.history.push({
    role: "user",
    content: msg
  });

  state.history = state.history.slice(-20);
  input.value = "";

  const log = $("#chatLog");

  log.innerHTML += `
    <div class="bubble user">${escapeHtml(msg)}</div>
    <div class="bubble bot" id="typing">
      تِرا در حال فکر کردن است…
    </div>
  `;

  log.scrollTop = log.scrollHeight;

  let answer = "";

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: msg,
        history: previousHistory
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "service");
    }

    answer = data.reply;

  } catch (err) {
    console.error("Chat error:", err);
    answer = offlineAnswer(msg);
  }

  $("#typing")?.remove();

  state.history.push({
    role: "assistant",
    content: answer
  });

  state.history = state.history.slice(-20);
  save();

  log.innerHTML += `
    <div class="bubble bot">${escapeHtml(answer)}</div>
  `;

  log.scrollTop = log.scrollHeight;
}

function offlineAnswer(q) {
  const s = q.toLowerCase();

  if (s.includes("نیرو") || s.includes("شتاب")) {
    return "راهنمای آفلاین: نیرو می‌تواند حرکت جسم را تغییر دهد. برای جرم ثابت از رابطهٔ F=ma استفاده می‌کنیم؛ نیرو بر حسب نیوتون، جرم بر حسب کیلوگرم و شتاب بر حسب متر بر مجذور ثانیه است.";
  }

  if (s.includes("فتوسنتز")) {
    return "فتوسنتز فرایندی است که در آن گیاه با انرژی نور، آب و کربن‌دی‌اکسید را به مواد آلی تبدیل می‌کند و اکسیژن آزاد می‌شود. کلروفیل انرژی نور را جذب می‌کند.";
  }

  return "در حال حاضر دستیار آنلاین در دسترس نیست. می‌توانی از درس‌نامه‌ها، واژه‌نامه و آزمون‌های آفلاین آکادمی تِرا استفاده کنی.";
}

function setView(v) {
  $$(".nav-link").forEach(b => {
    b.classList.toggle("active", b.dataset.view === v);
  });

  if (v === "home") {
    $("#app").innerHTML = homeMarkup;
    bindHome();
  }

  if (v === "chapters") showChapters();
  if (v === "games") showGames();
  if (v === "lab") showLab();
  if (v === "profile") showProfile();
  if (v === "assistant") showAssistant();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.addEventListener("click", e => {
  const view = e.target.closest("[data-view]");

  if (view) {
    e.preventDefault();
    setView(view.dataset.view);
    return;
  }

  const chapter = e.target.closest("[data-chapter]");

  if (chapter) {
    showChapter(Number(chapter.dataset.chapter));
    return;
  }

  const game = e.target.closest("[data-game]");

  if (game) {
    playGame(Number(game.dataset.game));
    return;
  }
});

document.addEventListener("input", e => {
  if (e.target.id === "chapterSearch") {
    $$("#allChapters .chapter-card").forEach(el => {
      el.hidden = !el.textContent.includes(e.target.value);
    });
  }

  if (e.target.id === "gameSearch") {
    $$("#allGames .game-card").forEach(el => {
      el.hidden = !el.textContent.includes(e.target.value);
    });
  }
});

const themeToggle = $("#themeToggle");

if (themeToggle) {
  themeToggle.onclick = () => {
    document.body.classList.toggle("light");

    state.theme = document.body.classList.contains("light")
      ? "light"
      : "dark";

    save();
  };
}

const soundToggle = $("#soundToggle");

if (soundToggle) {
  soundToggle.onclick = () => {
    state.sound = !state.sound;
    save();

    toast(
      state.sound
        ? "صدای رابط فعال شد"
        : "صدای رابط خاموش شد"
    );
  };
}

const mobileMenu = $("#mobileMenu");

if (mobileMenu) {
  mobileMenu.onclick = () => {
    const nav = $(".desktop-nav");

    if (!nav) return;

    if (nav.style.display === "flex") {
      nav.style.display = "none";
    } else {
      nav.style.cssText = `
        display:flex;
        position:absolute;
        top:68px;
        right:10px;
        left:10px;
        flex-direction:column;
        padding:12px;
        background:var(--panel);
        border:1px solid var(--line);
        border-radius:14px
      `;
    }
  };
}

/* بارگذاری اطلاعات از ریشه GitHub */
async function loadJSON(filename) {
  const paths = [
    `/${filename}`,
    `/data/${filename}`
  ];

  let lastError;

  for (const path of paths) {
    try {
      const response = await fetch(path, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(`${path}: HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error(`${filename} باید آرایه JSON باشد.`);
      }

      return data;

    } catch (error) {
      lastError = error;
      console.warn("بارگذاری ناموفق:", path, error);
    }
  }

  throw lastError || new Error(`فایل ${filename} پیدا نشد.`);
}

async function init() {
  try {
    const results = await Promise.all([
      loadJSON("chapters.json"),
      loadJSON("games.json")
    ]);

    chapters = results[0];
    games = results[1];

    if (chapters.length === 0) {
      throw new Error("فهرست فصل‌ها خالی است.");
    }

    if (games.length === 0) {
      throw new Error("فهرست بازی‌ها خالی است.");
    }

    console.log("Terra Academy loaded:", {
      chapters: chapters.length,
      games: games.length
    });

  } catch (error) {
    console.error("Terra loading error:", error);

    $("#app").innerHTML = `
      <div class="empty">
        <h2>بارگذاری اطلاعات با مشکل روبه‌رو شد</h2>

        <p>
          فایل‌های chapters.json یا games.json پیدا نشدند
          یا ساختار آن‌ها معتبر نیست.
        </p>

        <p>${escapeHtml(error.message)}</p>

        <button
          class="btn primary"
          onclick="location.reload()"
        >
          تلاش دوباره
        </button>
      </div>
    `;

    return;
  }

  if (state.theme === "light") {
    document.body.classList.add("light");
  }

  const today = new Date().toISOString().slice(0, 10);

  if (state.lastVisit !== today) {
    const yesterday = new Date(
      Date.now() - 86400000
    ).toISOString().slice(0, 10);

    state.streak = state.lastVisit === yesterday
      ? state.streak + 1
      : 1;

    state.lastVisit = today;
    save();
  }

  $("#app").innerHTML = homeMarkup;
  bindHome();
}

init();
