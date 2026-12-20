
async function init() {
  try {
    const [chaptersResponse, gamesResponse] = await Promise.all([
      fetch("/chapters.json", { cache: "no-store" }),
      fetch("/games.json", { cache: "no-store" })
    ]);

    if (!chaptersResponse.ok) {
      throw new Error("فایل فصل‌ها بارگذاری نشد.");
    }

    if (!gamesResponse.ok) {
      throw new Error("فایل بازی‌ها بارگذاری نشد.");
    }

    chapters = await chaptersResponse.json();
    games = await gamesResponse.json();

    if (!Array.isArray(chapters) || chapters.length === 0) {
      throw new Error("اطلاعات فصل‌ها معتبر نیست.");
    }

    if (!Array.isArray(games) || games.length === 0) {
      throw new Error("اطلاعات بازی‌ها معتبر نیست.");
    }

  } catch (error) {
    console.error("Terra content loading error:", error);

    chapters = [];
    games = [];

    $("#app").innerHTML = `
      <div class="empty">
        <h2>بارگذاری اطلاعات با مشکل روبه‌رو شد</h2>
        <p>${escapeHtml(error.message)}</p>
        <button class="btn primary" onclick="location.reload()">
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

    state.streak =
      state.lastVisit === yesterday
        ? state.streak + 1
        : 1;

    state.lastVisit = today;
    save();
  }

  $("#app").innerHTML = homeMarkup;
  bindHome();

  console.log("Terra Academy loaded successfully:", {
    chapters: chapters.length,
    games: games.length
  });
}

init();
