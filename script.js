
"use strict";

/* =========================================
   TERRA ACADEMY
   Main JavaScript
   ========================================= */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const STORAGE_KEY = "terra-academy-v1";

const DEFAULT_STATE = {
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

let state = loadState();

let chapters = [];
let games = [];
let currentChapter = null;

let quizIndex = 0;
let quizScore = 0;
let quizItems = [];
let quizCallback = null;

let gameIndex = 0;
let gameScore = 0;
let activeGame = null;

/* =========================================
   BASIC HELPERS
   ========================================= */

function loadState() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );

    return {
      ...DEFAULT_STATE,
      ...saved,
      history: Array.isArray(saved.history)
        ? saved.history
        : []
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function save() {
  state.level = Math.floor(state.xp / 250) + 1;

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch (error) {
    console.warn("Storage error:", error);
  }

  updateStats();
}

function fa(number) {
  return new Intl.NumberFormat("fa-IR").format(number);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function toast(message) {
  const element = document.createElement("div");

  element.textContent = message;

  element.style.cssText = `
    position:fixed;
    bottom:22px;
    left:22px;
    z-index:9999;
    background:#162b49;
    color:white;
    padding:13px 18px;
    border:1px solid #5ee7df66;
    border-radius:12px;
    box-shadow:0 10px 30px #0005;
    font-size:12px;
    max-width:90%;
  `;

  document.body.appendChild(element);

  setTimeout(() => element.remove(), 2800);
}

/* =========================================
   PLAYER STATS
   ========================================= */

function updateStats() {
  const level = $("#topLevel");
  const xp = $("#heroXp");
  const streak = $("#heroStreak");

  if (level) {
    level.textContent = `سطح ${fa(state.level)}`;
  }

  if (xp) {
    xp.textContent = `${fa(state.xp)} XP`;
  }

  if (streak) {
    streak.textContent = `${fa(state.streak)} روز 🔥`;
  }

  const stats = $("#statsGrid");

  if (stats) {
    const items = [
      ["✦", "امتیاز تجربه", fa(state.xp)],
      ["◈", "سکه‌های تِرا", fa(state.coins)],
      ["🏅", "نشان‌ها", fa(state.badges.length)],
      ["🔥", "زنجیرهٔ فعالیت", `${fa(state.streak)} روز`]
    ];

    stats.innerHTML = items.map(item => `
      <div class="stat-card">
        <div class="stat-icon">${item[0]}</div>
        <div>
          <small>${item[1]}</small>
          <b>${item[2]}</b>
        </div>
      </div>
    `).join("");
  }
}

function award(xp = 25, coins = 5, badge = null) {
  state.xp += xp;
  state.coins += coins;

  if (badge && !state.badges.includes(badge)) {
    state.badges.push(badge);
    toast(`نشان جدید دریافت کردی: ${badge} 🏅`);
  }

  save();

  toast(
    `+${fa(xp)} XP و +${fa(coins)} سکه دریافت کردی!`
  );
}

/* =========================================
   CHAPTERS
   ========================================= */

function chapterIcon(index) {
  const icons = [
    "⚛️", "🧪", "🌱", "🏃", "💪",
    "🌋", "🦴", "💧", "⚙️", "🪐",
    "🦋", "🌿", "🐚", "🦎", "🌳"
  ];

  return icons[index % icons.length];
}

function chapterCard(chapter) {
  const id = chapter.id;

  const percent = state.completed[id]
    ? 100
    : Math.min(100, (state.stage[id] || 0) * 16);

  return `
    <article class="chapter-card" data-chapter="${id}">

      <div class="chapter-top">
        <span class="chapter-num">
          فصل ${fa(id)}
        </span>

        <span class="chapter-symbol">
          ${chapterIcon(id - 1)}
        </span>
      </div>

      <h3>${escapeHtml(chapter.title)}</h3>

      <p>${escapeHtml(chapter.intro || "")}</p>

      <div class="progress-track">
        <span style="width:${percent}%"></span>
      </div>

      <div class="card-foot">
        <span>
          ${percent ? `پیشرفت ${fa(percent)}٪` : "آمادهٔ شروع"}
        </span>

        <span>ورود به فصل ←</span>
      </div>

    </article>
  `;
}

/* =========================================
   GAMES
   ========================================= */

function gameIcon(index) {
  const icons = [
    "🔬", "🗝️", "🚪", "🪐", "🧩",
    "🧫", "🕵️", "⚡", "🧠", "🔗",
    "🔌", "🌍", "🦴", "🧬", "🧪"
  ];

  return icons[index % icons.length];
}

function gameCard(game) {
  return `
    <article class="game-card" data-game="${game.id}">

      <div class="game-emoji">
        ${gameIcon(game.id - 1)}
      </div>

      <h3>${escapeHtml(game.name)}</h3>

      <p>
        ${escapeHtml(game.category || "مأموریت علمی")}
      </p>

      <span class="play">
        شروع مأموریت ←
      </span>

    </article>
  `;
}

/* =========================================
   HOME
   ========================================= */

const homeMarkup = `
<section class="hero">

  <div class="hero-copy">

    <div class="eyebrow">
      <span class="pulse"></span>
      مرکز فرماندهی یادگیری
    </div>

    <h1>
      جهان را کشف کن؛
      <br>
      <em>دانشمندِ تِرا</em> شو.
    </h1>

    <p>
      فصل‌های علوم نهم، آزمایش‌های تعاملی
      و مأموریت‌های بازی‌محور در یک سفر علمی.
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

function renderHome() {
  $("#app").innerHTML = homeMarkup;

  updateStats();

  $("#featuredChapters").innerHTML =
    chapters.slice(0, 6).map(chapterCard).join("");

  $("#featuredGames").innerHTML =
    games.slice(0, 4).map(gameCard).join("");
}

/* =========================================
   PAGE LAYOUT
   ========================================= */

function page(title, subtitle, content) {
  $("#app").innerHTML = `
    <div class="page-title">

      <div class="eyebrow">
        آکادمی تِرا / ${escapeHtml(title)}
      </div>

      <h1>${escapeHtml(title)}</h1>

      <p>${escapeHtml(subtitle)}</p>

    </div>

    ${content}
  `;
}

/* =========================================
   CHAPTER LIST
   ========================================= */

function showChapters() {
  page(
    "نقشهٔ فصل‌ها",
    "یک فصل را انتخاب کن و ماجراجویی علمی را آغاز کن.",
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

/* =========================================
   GAME LIST
   ========================================= */

function showGames() {
  page(
    "بازی‌های علمی",
    "مأموریت‌های علمی را انجام بده و امتیاز بگیر.",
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

/* =========================================
   CHAPTER DETAILS
   ========================================= */

function showChapter(id) {
  currentChapter = chapters.find(
    chapter => Number(chapter.id) === Number(id)
  );

  if (!currentChapter) return;

  const chapter = currentChapter;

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
    `فصل ${fa(chapter.id)}: ${chapter.title}`,
    chapter.intro || "",
    `
      <div class="lesson-layout">

        <aside class="panel lesson-menu">

          ${tabs.map((tab, index) => `
            <button
              data-tab="${index}"
              class="${index === 0 ? "active" : ""}"
            >
              ${["✦", "◈", "⌕", "▤", "✓", "⚗", "★"][index]}
              ${tab}
            </button>
          `).join("")}

        </aside>

        <article
          class="panel lesson-content"
          id="lessonBody"
        ></article>

      </div>
    `
  );

  showTab(0);

  $$("[data-tab]").forEach(button => {
    button.addEventListener("click", () => {
      $$("[data-tab]").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      showTab(Number(button.dataset.tab));
    });
  });
}

/* =========================================
   CHAPTER TABS
   ========================================= */

function showTab(index) {
  const chapter = currentChapter;
  const body = $("#lessonBody");

  if (!chapter || !body) return;

  let html = "";

  if (index === 0) {
    html = `
      <div class="eyebrow">
        کاوش علمی · فصل ${fa(chapter.id)}
      </div>

      <h2>${escapeHtml(chapter.title)}</h2>

      <p>${escapeHtml(chapter.intro || "")}</p>

      <h3>درس‌نامه</h3>

      <p>
        ${escapeHtml(
          chapter.lesson || "درس‌نامه‌ای برای این فصل ثبت نشده است."
        )}
      </p>

      <div class="info-box">

        <b>پیوند با زندگی روزمره</b>

        <br>

        ${escapeHtml(
          chapter.example || "برای این فصل مثالی ثبت نشده است."
        )}

      </div>
    `;
  }

  if (index === 1) {
    html = `
      <h2>نکات مفهومی</h2>

      ${(chapter.concepts || []).map(item => `
        <div class="info-box">
          ✦ ${escapeHtml(item)}
        </div>
      `).join("")}
    `;
  }

  if (index === 2) {
    html = `
      <h2>واژه‌نامهٔ علمی</h2>

      ${(chapter.glossary || []).map(item => `
        <div class="info-box">

          <b>${escapeHtml(item.term)}</b>

          <br>

          ${escapeHtml(item.definition)}

        </div>
      `).join("")}
    `;
  }

  if (index === 3) {
    const cards = chapter.flashcards || [];

    html = `
      <h2>فلش‌کارت‌های فصل</h2>

      <p>برای دیدن پاسخ روی کارت بزن.</p>

      <div id="flashDeck">

        ${cards.map((item, i) => `
          <button
            class="option flash"
            data-flash="${i}"
          >

            <b>${escapeHtml(item.front)}</b>

            <span hidden>
              ${escapeHtml(item.back)}
            </span>

          </button>
        `).join("")}

      </div>
    `;
  }

  if (index === 4) {
    html = `
      <h2>تمرین و آزمون پایان فصل</h2>

      <p>
        با پاسخ به پرسش‌ها، میزان یادگیری خودت را بررسی کن.
      </p>

      <div class="info-box">
        تعداد پرسش‌ها:
        ${fa((chapter.quiz || []).length)}
      </div>

      <button
        class="btn primary"
        id="startChapterQuiz"
      >
        شروع آزمون فصل
      </button>
    `;
  }

  if (index === 5) {
    const experiment = chapter.experiment || {};
    const variables = experiment.variables || [];

    html = `
      <h2>
        ${escapeHtml(experiment.title || "آزمایش مجازی")}
      </h2>

      <p>${escapeHtml(experiment.description || "")}</p>

      <div class="lab-controls">

        ${variables.map((variable, i) => `
          <label>

            ${escapeHtml(variable.name)}

            :

            <b id="var${i}">
              ${fa(variable.default)}
            </b>

            <input
              type="range"
              min="${variable.min}"
              max="${variable.max}"
              value="${variable.default}"
              id="range${i}"
            >

          </label>
        `).join("")}

      </div>

      <div class="lab-result" id="experimentResult">
        متغیرها را تغییر بده و نتیجه را بررسی کن.
      </div>

      <button
        class="btn primary"
        id="runExperiment"
      >
        اجرای آزمایش
      </button>
    `;
  }

  if (index === 6) {
    html = `
      <h2>چالش نهایی فصل</h2>

      <p>${escapeHtml(chapter.challenge || "")}</p>

      <textarea
        id="challengeText"
        class="search"
        style="width:100%;min-height:110px"
        placeholder="پاسخ خود را بنویس..."
      ></textarea>

      <div class="lesson-actions">

        <button
          class="btn primary"
          id="submitChallenge"
        >
          ثبت چالش و تکمیل فصل
        </button>

      </div>
    `;
  }

  body.innerHTML = html;

  bindTab(index);
}

/* =========================================
   TAB EVENTS
   ========================================= */

function bindTab(index) {
  const chapter = currentChapter;

  if (index === 3) {
    $$("[data-flash]").forEach(button => {
      button.onclick = () => {
        const answer = button.querySelector("span");
        answer.hidden = !answer.hidden;
      };
    });
  }

  if (index === 4) {
    $("#startChapterQuiz").onclick = () => {
      const questions = chapter.quiz || [];

      if (!questions.length) {
        toast("برای این فصل سؤالی ثبت نشده است.");
        return;
      }

      startQuiz(
        questions,
        `آزمون فصل ${chapter.id}`,
        () => {
          if (
            quizScore >= Math.ceil(questions.length * 0.6)
          ) {
            state.completed[chapter.id] = true;
            state.stage[chapter.id] = 6;

            award(90, 20, "دانشمند فصل");
          } else {
            award(20, 5);
            toast("برای تکمیل فصل، دوباره تمرین کن.");
          }
        }
      );
    };
  }

  if (index === 5) {
    const variables = chapter.experiment?.variables || [];

    variables.forEach((variable, i) => {
      const range = $(`#range${i}`);

      if (!range) return;

      range.oninput = () => {
        $(`#var${i}`).textContent = fa(range.value);
      };
    });

    $("#runExperiment").onclick = () => {
      const values = variables.map((variable, i) => ({
        name: variable.name,
        value: $(`#range${i}`)?.value
      }));

      $("#experimentResult").textContent =
        values.map(item =>
          `${item.name}: ${fa(item.value)}`
        ).join(" | ") +
        " — تغییر متغیرها را مشاهده و تحلیل کن.";

      award(15, 3);
    };
  }

  if (index === 6) {
    $("#submitChallenge").onclick = () => {
      const answer = $("#challengeText").value.trim();

      if (answer.length < 20) {
        toast("پاسخ را با چند جمله کامل‌تر کن.");
        return;
      }

      state.completed[chapter.id] = true;
      state.stage[chapter.id] = 6;

      award(60, 15, "کاوشگر کنجکاو");
      toast("چالش ثبت شد؛ فصل تکمیل شد.");
    };
  }
}

/* =========================================
   QUIZ SYSTEM
   ========================================= */

function startQuiz(items, title, onDone) {
  quizItems = [...items];
  quizIndex = 0;
  quizScore = 0;
  quizCallback = onDone;

  renderQuiz(title);
}

function renderQuiz(title) {
  const question = quizItems[quizIndex];

  if (!question) {
    closeModal();

    if (quizCallback) {
      quizCallback();
    }

    return;
  }

  const options = question.options || question.opts || [];
  const answer = Number(question.answer ?? question.a);

  openModal(`
    <div class="modal-head">

      <div>
        <div class="eyebrow">${escapeHtml(title)}</div>

        <b>
          پرسش ${fa(quizIndex + 1)}
          از ${fa(quizItems.length)}
        </b>
      </div>

      <button class="close" id="modalClose">
        ✕
      </button>

    </div>

    <div class="progress-track">
      <span
        style="width:${quizIndex / quizItems.length * 100}%"
      ></span>
    </div>

    <div class="question">
      ${escapeHtml(question.q)}
    </div>

    <div id="quizOptions">

      ${options.map((option, i) => `
        <button
          class="option"
          data-answer="${i}"
        >
          ${escapeHtml(option)}
        </button>
      `).join("")}

    </div>

    <div id="quizFeedback"></div>

    <button
      class="btn primary"
      id="nextQuestion"
      hidden
    >
      پرسش بعدی ←
    </button>
  `);

  $("#modalClose").onclick = closeModal;

  $$("[data-answer]").forEach(button => {
    button.onclick = () => {
      if (!$("#nextQuestion").hidden) return;

      const selected = Number(button.dataset.answer);
      const correct = selected === answer;

      $$("[data-answer]").forEach(option => {
        option.disabled = true;

        if (Number(option.dataset.answer) === answer) {
          option.classList.add("correct");
        }
      });

      if (!correct) {
        button.classList.add("wrong");
        state.wrong++;
      } else {
        quizScore++;
        state.correct++;
        award(12, 2);
      }

      save();

      $("#quizFeedback").innerHTML = `
        <div class="feedback">

          ${correct
            ? "آفرین! پاسخ درست است."
            : "این بار پاسخ درست نبود."
          }

          ${escapeHtml(question.why || "")}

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

/* =========================================
   MODAL
   ========================================= */

function openModal(content) {
  $("#modalRoot").innerHTML = `
    <div class="modal-backdrop">

      <div class="modal">
        ${content}
      </div>

    </div>
  `;
}

function closeModal() {
  $("#modalRoot").innerHTML = "";
}

/* =========================================
   GAME SYSTEM
   ========================================= */

function playGame(id) {
  activeGame = games.find(
    game => Number(game.id) === Number(id)
  );

  if (!activeGame || !activeGame.questions?.length) {
    toast("مراحل این بازی در دسترس نیست.");
    return;
  }

  gameIndex = 0;
  gameScore = 0;

  renderGame();
}

function renderGame() {
  const questions = activeGame.questions;
  const question = questions[gameIndex];

  if (!question) {
    closeModal();

    state.gamesPlayed++;

    if (
      gameScore >= Math.ceil(questions.length * 0.6)
    ) {
      award(80, 18, "قهرمان بازی");
    } else {
      award(25, 5);
    }

    save();

    return;
  }

  const options = question.opts || question.options || [];
  const answer = Number(question.a ?? question.answer);

  openModal(`
    <div class="modal-head">

      <div>
        <div class="eyebrow">
          مأموریت ${fa(activeGame.id)}
          / ${escapeHtml(activeGame.name)}
        </div>

        <b>
          مرحله ${fa(gameIndex + 1)}
          از ${fa(questions.length)}
        </b>
      </div>

      <button class="close" id="modalClose">
        ✕
      </button>

    </div>

    <div class="question">
      ${escapeHtml(question.q)}
    </div>

    ${options.map((option, i) => `
      <button
        class="option"
        data-gameanswer="${i}"
      >
        ${escapeHtml(option)}
      </button>
    `).join("")}

    <div id="gameFeedback"></div>

    <button
      class="btn primary"
      id="gameNext"
      hidden
    >
      مرحلهٔ بعد ←
    </button>

    <div class="card-foot">
      ${escapeHtml(activeGame.rules || "")}
    </div>
  `);

  $("#modalClose").onclick = closeModal;

  $$("[data-gameanswer]").forEach(button => {
    button.onclick = () => {
      if (!$("#gameNext").hidden) return;

      const selected = Number(button.dataset.gameanswer);
      const correct = selected === answer;

      $$("[data-gameanswer]").forEach(option => {
        option.disabled = true;

        if (Number(option.dataset.gameanswer) === answer) {
          option.classList.add("correct");
        }
      });

      if (!correct) {
        button.classList.add("wrong");
      } else {
        gameScore++;
      }

      $("#gameFeedback").innerHTML = `
        <div class="feedback">

          ${correct
            ? "درست است!"
            : "پاسخ صحیح مشخص شد."
          }

          ${escapeHtml(question.why || "")}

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

/* =========================================
   VIRTUAL LAB
   ========================================= */

function showLab() {
  page(
    "آزمایشگاه مجازی",
    "متغیرها را کنترل کن و نتیجه را مشاهده کن.",
    `
      <div class="panel lesson-content">

        <h2>مدل مدار الکتریکی ساده</h2>

        <p>
          در یک مدار ساده، شدت جریان از تقسیم ولتاژ بر مقاومت
          به دست می‌آید.
        </p>

        <div class="lab-controls">

          <label>

            ولتاژ باتری:
            <b id="voltVal">۶</b> ولت

            <input
              id="volt"
              type="range"
              min="1"
              max="12"
              value="6"
            >

          </label>

          <label>

            مقاومت:
            <b id="resVal">۳</b> اهم

            <input
              id="res"
              type="range"
              min="1"
              max="12"
              value="3"
            >

          </label>

        </div>

        <div class="lab-result" id="circuitResult">
          جریان مدار: ۲ آمپر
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
          این یک مدل آموزشی مجازی است.
          برای آزمایش واقعی از برق شهری استفاده نکن.
        </div>

      </div>
    `
  );

  function calculate() {
    const voltage = Number($("#volt").value);
    const resistance = Number($("#res").value);

    $("#voltVal").textContent = fa(voltage);
    $("#resVal").textContent = fa(resistance);

    const current = voltage / resistance;

    $("#circuitResult").textContent =
      `جریان مدار: ${fa(current.toFixed(2))} آمپر`;
  }

  $("#volt").oninput = calculate;
  $("#res").oninput = calculate;

  $("#simulateCircuit").onclick = () => {
    calculate();
    award(10, 2);
  };

  $("#resetCircuit").onclick = () => {
    $("#volt").value = 6;
    $("#res").value = 3;
    calculate();
  };
}

/* =========================================
   PROFILE
   ========================================= */

function showProfile() {
  page(
    "پروفایل دانش‌آموز",
    "مسیر پیشرفت و نشان‌های افتخار تو.",
    `
      <div class="profile-grid">

        <div class="panel lesson-content">

          <div class="avatar">🚀</div>

          <h2>کاوشگر تِرا</h2>

          <p>
            سطح ${fa(state.level)}
            · ${fa(state.xp)} امتیاز تجربه
          </p>

          <div class="progress-track">
            <span
              style="width:${state.xp % 250 / 250 * 100}%"
            ></span>
          </div>

          <p>
            ${fa(state.xp % 250)} از ۲۵۰ XP تا سطح بعدی
          </p>

        </div>

        <div class="panel lesson-content">

          <h2>آمار یادگیری</h2>

          <p>
            فصل‌های تکمیل‌شده:
            ${fa(Object.keys(state.completed).length)} از ۱۵
          </p>

          <p>
            بازی‌های انجام‌شده:
            ${fa(state.gamesPlayed)}
          </p>

          <p>
            پاسخ درست:
            ${fa(state.correct)}
          </p>

          <p>
            پاسخ نادرست:
            ${fa(state.wrong)}
          </p>

          <p>
            سکه‌ها:
            ${fa(state.coins)}
          </p>

        </div>

        <div
          class="panel lesson-content"
          style="grid-column:1/-1"
        >

          <h2>نشان‌های افتخار</h2>

          <div class="badge-list">

            ${
              state.badges.length
                ? state.badges.map(badge => `
                    <span class="badge-item">
                      🏅 ${escapeHtml(badge)}
                    </span>
                  `).join("")
                : '<span class="empty">هنوز نشانی نگرفته‌ای.</span>'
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
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  };
}

/* =========================================
   TERRA ASSISTANT
   ========================================= */

function showAssistant() {
  page(
    "دستیار هوشمند تِرا",
    "پرسش علمی خود را بنویس و پاسخ دریافت کن.",
    `
      <div class="panel lesson-content">

        <div class="chat">

          <div id="chatLog" class="chat-log">

            ${
              state.history.map(message => `
                <div class="bubble ${
                  message.role === "user" ? "user" : "bot"
                }">
                  ${escapeHtml(message.content)}
                </div>
              `).join("")
              ||
              `
                <div class="bubble bot">
                  سلام! من دستیار علمی تِرا هستم.
                  می‌توانم مفاهیم علوم نهم را ساده توضیح بدهم.
                </div>
              `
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

            <button
              class="btn primary"
              id="chatSend"
            >
              ارسال
            </button>

          </form>

        </div>

        <div class="info-box">
          تاریخچهٔ گفت‌وگو در مرورگر ذخیره می‌شود.
          برای پاسخ آنلاین باید کلید Groq در تنظیمات سرور ثبت شده باشد.
        </div>

      </div>
    `
  );

  $("#chatForm").onsubmit = sendChat;

  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}

/* =========================================
   CHAT HISTORY VALIDATION
   ========================================= */

function cleanChatHistory(history) {
  if (!Array.isArray(history)) {
    return [];
  }

  return history
    .filter(item => {
      return (
        item &&
        typeof item === "object" &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
      );
    })
    .slice(-12)
    .map(item => ({
      role: item.role,
      content: item.content.trim().slice(0, 1500)
    }));
}

/* =========================================
   SEND CHAT MESSAGE
   ========================================= */

async function sendChat(event) {
  event.preventDefault();

  const input = $("#chatInput");
  const button = $("#chatSend");
  const log = $("#chatLog");

  if (!input || !button || !log) return;

  const message = input.value.trim();

  if (!message) return;

  if (message.length > 1500) {
    toast("پیام نباید بیشتر از ۱۵۰۰ نویسه باشد.");
    return;
  }

  const previousHistory = cleanChatHistory(state.history);

  state.history = [
    ...previousHistory,
    {
      role: "user",
      content: message
    }
  ].slice(-20);

  input.value = "";
  input.disabled = true;
  button.disabled = true;

  log.innerHTML += `
    <div class="bubble user">
      ${escapeHtml(message)}
    </div>

    <div class="bubble bot" id="typing">
      تِرا در حال فکر کردن است…
    </div>
  `;

  log.scrollTop = log.scrollHeight;

  let answer = "";

  try {
    const history = cleanChatHistory(
      state.history.slice(0, -1)
    );

    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },

      body: JSON.stringify({
        message: message,
        history: history
      })
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("پاسخ سرور JSON معتبر نیست.");
    }

    if (!response.ok) {
      console.error("Chat API error:", response.status, data);

      throw new Error(
        data.error || `خطای سرور: ${response.status}`
      );
    }

    if (
      !data ||
      typeof data.reply !== "string" ||
      !data.reply.trim()
    ) {
      throw new Error("پاسخ دستیار خالی است.");
    }

    answer = data.reply.trim();

  } catch (error) {
    console.error("Terra chat error:", error);

    answer = offlineAnswer(message);

    toast("ارتباط آنلاین برقرار نشد؛ پاسخ آفلاین نمایش داده شد.");
  }

  $("#typing")?.remove();

  state.history.push({
    role: "assistant",
    content: answer
  });

  state.history = cleanChatHistory(state.history).slice(-20);

  save();

  log.innerHTML += `
    <div class="bubble bot">
      ${escapeHtml(answer)}
    </div>
  `;

  log.scrollTop = log.scrollHeight;

  input.disabled = false;
  button.disabled = false;
  input.focus();
}

/* =========================================
   OFFLINE ANSWERS
   ========================================= */

function offlineAnswer(question) {
  const text = question.toLowerCase();

  if (text.includes("نیرو") || text.includes("شتاب")) {
    return `
      نیرو می‌تواند حرکت جسم را تغییر دهد.

      طبق قانون دوم نیوتون:

      F = ma

      نیرو برابر جرم ضربدر شتاب است.
    `;
  }

  if (text.includes("فتوسنتز")) {
    return `
      فتوسنتز فرایندی است که گیاه با استفاده از انرژی نور،
      آب و کربن‌دی‌اکسید را به مواد آلی تبدیل می‌کند
      و اکسیژن آزاد می‌شود.
    `;
  }

  if (text.includes("اتم")) {
    return `
      اتم کوچک‌ترین واحد یک عنصر است که ویژگی‌های شیمیایی
      آن عنصر را حفظ می‌کند. اتم از هسته و الکترون‌ها تشکیل شده است.
    `;
  }

  if (text.includes("قلب")) {
    return `
      قلب اندامی ماهیچه‌ای است که خون را در بدن به گردش درمی‌آورد.
      دریچه‌های قلب به جریان یک‌طرفهٔ خون کمک می‌کنند.
    `;
  }

  if (text.includes("سلول")) {
    return `
      سلول واحد بنیادی ساختار و عملکرد موجودات زنده است.
      بسیاری از فرایندهای حیاتی درون سلول انجام می‌شوند.
    `;
  }

  return `
    در حال حاضر پاسخ آنلاین در دسترس نیست.

    می‌توانی از درس‌نامه‌ها، واژه‌نامه و آزمون‌های آفلاین
    آکادمی تِرا استفاده کنی.
  `;
}

/* =========================================
   NAVIGATION
   ========================================= */

function setView(view) {
  $$(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  const views = {
    home: renderHome,
    chapters: showChapters,
    games: showGames,
    lab: showLab,
    profile: showProfile,
    assistant: showAssistant
  };

  if (views[view]) {
    views[view]();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================
   GLOBAL CLICK EVENTS
   ========================================= */

document.addEventListener("click", event => {
  const viewButton = event.target.closest("[data-view]");

  if (viewButton) {
    event.preventDefault();

    setView(viewButton.dataset.view);

    return;
  }

  const chapterButton = event.target.closest("[data-chapter]");

  if (chapterButton) {
    showChapter(Number(chapterButton.dataset.chapter));
    return;
  }

  const gameButton = event.target.closest("[data-game]");

  if (gameButton) {
    playGame(Number(gameButton.dataset.game));
  }
});

/* =========================================
   SEARCH
   ========================================= */

document.addEventListener("input", event => {
  if (event.target.id === "chapterSearch") {
    const query = event.target.value.trim().toLowerCase();

    $$("#allChapters .chapter-card").forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  }

  if (event.target.id === "gameSearch") {
    const query = event.target.value.trim().toLowerCase();

    $$("#allGames .game-card").forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  }
});

/* =========================================
   THEME
   ========================================= */

function applyTheme() {
  document.body.classList.toggle(
    "light",
    state.theme === "light"
  );
}

$("#themeToggle")?.addEventListener("click", () => {
  state.theme =
    state.theme === "light" ? "dark" : "light";

  applyTheme();
  save();
});

$("#soundToggle")?.addEventListener("click", () => {
  state.sound = !state.sound;

  save();

  toast(
    state.sound
      ? "حالت صدا فعال شد."
      : "حالت صدا خاموش شد."
  );
});

/* =========================================
   MOBILE MENU
   ========================================= */

$("#mobileMenu")?.addEventListener("click", () => {
  const navigation = $(".desktop-nav");

  if (!navigation) return;

  navigation.style.display =
    navigation.style.display === "flex"
      ? "none"
      : "flex";

  if (navigation.style.display === "flex") {
    navigation.style.cssText = `
      display:flex;
      position:absolute;
      top:68px;
      right:10px;
      left:10px;
      flex-direction:column;
      padding:12px;
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:14px;
      z-index:100;
    `;
  }
});

/* =========================================
   LOAD JSON
   ========================================= */

async function loadJSON(filename) {
  const paths = [
    `/data/${filename}`,
    `/${filename}`
  ];

  let lastError = null;

  for (const path of paths) {
    try {
      const response = await fetch(path, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${path}`
        );
      }

      return await response.json();

    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error(
    `Cannot load ${filename}`
  );
}

/* =========================================
   DAILY STREAK
   ========================================= */

function updateStreak() {
  const today = new Date().toISOString().slice(0, 10);

  if (state.lastVisit === today) return;

  const yesterday = new Date(
    Date.now() - 86400000
  ).toISOString().slice(0, 10);

  state.streak = state.lastVisit === yesterday
    ? state.streak + 1
    : 1;

  state.lastVisit = today;

  save();
}

/* =========================================
   INITIALIZATION
   ========================================= */

async function init() {
  try {
    const [chapterData, gameData] = await Promise.all([
      loadJSON("chapters.json"),
      loadJSON("games.json")
    ]);

    if (!Array.isArray(chapterData)) {
      throw new Error(
        "chapters.json باید شامل آرایه باشد."
      );
    }

    if (!Array.isArray(gameData)) {
      throw new Error(
        "games.json باید شامل آرایه باشد."
      );
    }

    chapters = chapterData;
    games = gameData;

  } catch (error) {
    console.error("Terra data loading error:", error);

    $("#app").innerHTML = `
      <div class="empty">

        داده‌های آموزشی بارگذاری نشدند.

        <br>

        فایل‌های chapters.json و games.json را بررسی کن.

        <br>

        سپس صفحه را دوباره بارگذاری کن.

      </div>
    `;

    return;
  }

  applyTheme();

  updateStreak();
  updateStats();
  renderHome();

  console.log("Terra Academy loaded successfully.");
}

init();

