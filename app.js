(async () => {
// 1. Khởi tạo dữ liệu và cập nhật danh sách cũ khi cần
const key = "net-kanji-v1";
const kanshudoMigration = "net-kanji-kanshudo-n5n4-v1";
const n3Migration = "net-kanji-kanshudo-n3-v1";
const n2n1Migration = "net-kanji-kanshudo-n2n1-v1";

function loadScript(src, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { clearTimeout(timer); script.remove(); reject(new Error("Không tải được " + src)); };
    const timer = setTimeout(fail, timeout);
    script.src = src;
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = fail;
    document.head.appendChild(script);
  });
}

function createKanji([kanji, jlpt, han, meaning, reading]) {
  return {
    id: "kanshudo-" + kanji.codePointAt(0).toString(16),
    kanji,
    jlpt,
    han,
    meaning,
    reading,
    learned: false,
  };
}

// Không ghi đè bản lưu không đọc được: cho phép tải dữ liệu thô để khôi phục.
const rawSaved = localStorage.getItem(key);
let items;
try {
  items = rawSaved === null ? null : JSON.parse(rawSaved);
  if (rawSaved !== null && (!Array.isArray(items) || !items.every((item) => item && typeof item.id === "string" && typeof item.kanji === "string" && typeof item.han === "string" && typeof item.meaning === "string"))) throw new Error("Dữ liệu không đúng định dạng");
} catch {
  document.body.innerHTML = `<main style="margin:40px auto;padding:24px;max-width:600px;width:auto;font-family:sans-serif;line-height:1.7"><h1>Không thể đọc dữ liệu đã lưu</h1><p>Dữ liệu cũ chưa bị thay đổi. Hãy tải bản dữ liệu thô để giữ lại, sau đó liên hệ để được hỗ trợ khôi phục. Không xóa dữ liệu trình duyệt.</p><button id="downloadRecovery">Tải dữ liệu gốc</button></main>`;
  document.getElementById("downloadRecovery").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rawSaved], {type:"application/json"}));
    link.download = "net-kanji-du-lieu-can-khoi-phuc.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  throw new Error("Dữ liệu đã lưu không hợp lệ; dừng để tránh ghi đè.");
}
// Tệp dữ liệu mặc định khá lớn: chỉ tải khi trình duyệt mới hoặc còn bước cập nhật chưa chạy.
const needsSeed = !Array.isArray(items) || [kanshudoMigration, n3Migration, n2n1Migration].some((flag) => !localStorage.getItem(flag));
if (needsSeed) {
  try {
    await loadScript("kanshudo-data.js?v=20261211-1");
  } catch {
    document.getElementById("exerciseContent").innerHTML = '<div class="empty"><b>Không tải được dữ liệu kanji.</b>Hãy kiểm tra kết nối rồi tải lại trang. Dữ liệu của bạn chưa bị thay đổi.</div>';
    return;
  }
}
if (!Array.isArray(items)) {
  // Trình duyệt mới: chỉ sử dụng một nguồn dữ liệu mặc định.
  items = kanshudoSeed.map(createKanji);
  localStorage.setItem(key, JSON.stringify(items));
  localStorage.setItem(kanshudoMigration, "1");
  localStorage.setItem(n3Migration, "1");
  localStorage.setItem(n2n1Migration, "1");
} else if (!localStorage.getItem(kanshudoMigration)) {
  // Dữ liệu cũ: chỉ bổ sung chữ còn thiếu và đồng bộ cấp độ một lần.
  // Không ghi đè nội dung tự sửa, ID hay tiến độ học.
  const byChar = new Map(items.map((item) => [item.kanji, item]));
  for (const row of kanshudoSeed.filter((row) => ["N5", "N4"].includes(row[1]))) {
    const existing = byChar.get(row[0]);
    if (existing) {
      existing.jlpt = row[1];
    } else {
      const entry = createKanji(row);
      items.push(entry);
      byChar.set(entry.kanji, entry);
    }
  }
  localStorage.setItem(key, JSON.stringify(items));
  localStorage.setItem(kanshudoMigration, "1");
}
// Thêm N3 một lần; không sửa hoặc khôi phục lại chữ người dùng đã có.
if (!localStorage.getItem(n3Migration)) {
  const existing = new Set(items.map((item) => item.kanji));
  for (const row of kanshudoSeed) {
    if (row[1] === "N3" && !existing.has(row[0])) {
      items.push(createKanji(row));
      existing.add(row[0]);
    }
  }
  localStorage.setItem(key, JSON.stringify(items));
  localStorage.setItem(n3Migration, "1");
}
// Điều chỉnh những mục mặc định đã được đối chiếu. Không ghi đè giá trị
// người dùng đã tự chỉnh sửa, không thay đổi ID, nghĩa hay tiến độ.
const readingsReviewKey = "net-kanji-readings-review-v1";
if (!localStorage.getItem(readingsReviewKey)) {
  const fixes = {
    "画": {old: "HOẠCH", corrected: "HỌA, HOẠCH"},
    "住": {old: "TRỤ", corrected: "TRÚ, TRỤ"},
    "両": {old: "LƯỢNG", corrected: "LƯỠNG, LƯỢNG"},
    "予": {old: "DƯ, DỮ", corrected: "DỰ, DƯ, DỮ"},
    "任": {old: "NHÂM, NHẬM", corrected: "NHIỆM, NHẬM, NHÂM"},
    "頂": {old: "ĐÍNH", corrected: "ĐỈNH, ĐÍNH"},
  };
  let changed = false;
  for (const item of items) {
    const fix = fixes[item.kanji];
    if (fix && item.han === fix.old) { item.han = fix.corrected; changed = true; }
  }
  if (changed) localStorage.setItem(key, JSON.stringify(items));
  localStorage.setItem(readingsReviewKey, "1");
}
// Bỏ biến thể trùng lặp うま- của 馬 theo KANJIDIC2, chỉ khi còn nguyên mặc định.
const japaneseReadingReviewKey = "net-kanji-reading-ja-review-v1";
if (!localStorage.getItem(japaneseReadingReviewKey)) {
  const horse = items.find((item) => item.kanji === "馬");
  if (horse && horse.reading === "バ、うま、うま-、ま") {
    horse.reading = "バ、うま、ま";
    localStorage.setItem(key, JSON.stringify(items));
  }
  localStorage.setItem(japaneseReadingReviewKey, "1");
}
// 2. Trạng thái phiên học và các hàm tiện ích
let current = null;
let answerRevealed = false;
// Lịch sử chỉ tồn tại trong phiên; không làm thay đổi trạng thái đã học.
let practiceHistory = [];
const trashKey = "net-kanji-trash-v1";
let deletedItems;
const rawTrash = localStorage.getItem(trashKey);
try {
  deletedItems = rawTrash === null ? [] : JSON.parse(rawTrash);
  if (!Array.isArray(deletedItems) || !deletedItems.every(x => x && x.item && typeof x.item.id === "string" && typeof x.item.kanji === "string")) throw new Error();
} catch {
  document.body.innerHTML = `<main style="margin:40px auto;padding:24px;max-width:600px;width:auto;font-family:sans-serif;line-height:1.7"><h1>Không thể đọc danh sách đã xóa</h1><p>Dữ liệu chưa bị thay đổi. Hãy tải cả bản danh sách và dữ liệu đã xóa để được hỗ trợ khôi phục; không xóa dữ liệu trình duyệt.</p><button id="downloadRecovery">Tải dữ liệu gốc</button></main>`;
  document.getElementById("downloadRecovery").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify({itemsRaw: localStorage.getItem(key), trashRaw: rawTrash})], {type:"application/json"}));
    link.download = "net-kanji-du-lieu-can-khoi-phuc.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  throw new Error("Dữ liệu thùng rác không hợp lệ");
}
// Chỉ thêm N2/N1 một lần; giữ nguyên mọi chỉnh sửa và chữ đã xóa gần đây.
if (!localStorage.getItem(n2n1Migration)) {
  const existing = new Set(items.map((item) => item.kanji));
  for (const entry of deletedItems) existing.add(entry.item.kanji);
  for (const row of kanshudoSeed) {
    if ((row[1] === "N2" || row[1] === "N1") && !existing.has(row[0])) {
      items.push(createKanji(row));
      existing.add(row[0]);
    }
  }
  localStorage.setItem(key, JSON.stringify(items));
  localStorage.setItem(n2n1Migration, "1");
}
let savedItemsSnapshot = localStorage.getItem(key);
let savedTrashSnapshot = rawTrash;
let practiceMode = "learning";
let recentIds = [];
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const sidebarToggle = $("sidebarToggle");
const sidebarToggleLabel = sidebarToggle.querySelector(".sidebar-toggle-label");
const sidebarPreferenceKey = "net-kanji-sidebar-collapsed-v1";

function setSidebarCollapsed(collapsed) {
  root.classList.toggle("sidebar-collapsed", collapsed);
  const label = collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên";
  sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
  sidebarToggle.setAttribute("aria-label", label);
  sidebarToggle.title = label;
  sidebarToggleLabel.textContent = label;
}

setSidebarCollapsed(localStorage.getItem(sidebarPreferenceKey) === "true");
sidebarToggle.addEventListener("click", () => {
  const collapsed = !root.classList.contains("sidebar-collapsed");
  setSidebarCollapsed(collapsed);
  localStorage.setItem(sidebarPreferenceKey, String(collapsed));
});

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function save() {
  if (localStorage.getItem(key) !== savedItemsSnapshot || localStorage.getItem(trashKey) !== savedTrashSnapshot) {
    alert("Dữ liệu đã thay đổi ở tab khác. Trang sẽ tải lại để tránh ghi đè; hãy thực hiện lại thao tác trên dữ liệu mới.");
    location.reload();
    throw new Error("Không lưu do dữ liệu đã thay đổi ở tab khác");
  }
  const nextItems = JSON.stringify(items);
  const nextTrash = JSON.stringify(deletedItems);
  try {
    // Lưu bản khôi phục trước khi xóa chữ khỏi danh sách.
    localStorage.setItem(trashKey, nextTrash);
    localStorage.setItem(key, nextItems);
  } catch (error) {
    try { if (savedTrashSnapshot === null) localStorage.removeItem(trashKey); else localStorage.setItem(trashKey, savedTrashSnapshot); } catch {}
    alert("Không thể lưu dữ liệu. Hãy xuất bản sao lưu và kiểm tra dung lượng hoặc quyền lưu trữ trình duyệt.");
    throw error;
  }
  savedItemsSnapshot = nextItems;
  savedTrashSnapshot = nextTrash;
}
document.getElementById("reloadData").onclick = () => location.reload();
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === trashKey || event.key === null) {
    const banner = document.getElementById("storageConflict");
    if (banner) banner.classList.remove("hidden");
  }
});
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
let toastTimer;
function toast(s) {
  clearTimeout(toastTimer);
  $("toast").textContent = s;
  $("toast").classList.add("show");
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2500);
}
// Giao diện được lưu riêng, không ảnh hưởng dữ liệu học.
const themeKey = "net-kanji-theme-v1";
const themes = { green: "Xanh lá", purple: "Tím nhạt", blue: "Xanh dương", miku: "Hatsune Miku" };
const swatches = [...document.querySelectorAll("[data-theme-choice]")];
function setTheme(theme) {
  const safeTheme = Object.hasOwn(themes, theme) ? theme : "green";
  root.dataset.theme = safeTheme;
  swatches.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === safeTheme)));
  $("themeName").textContent = themes[safeTheme];
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--surface").trim();
  localStorage.setItem(themeKey, safeTheme);
}
setTheme(localStorage.getItem(themeKey));
// Thanh nhịp nhạc của giao diện Miku nảy một lần khi có sự kiện.
function beat() {
  if (root.dataset.theme !== "miku") return;
  root.classList.remove("beat");
  void root.offsetWidth;
  root.classList.add("beat");
}
swatches.forEach((button) => button.addEventListener("click", () => {
  setTheme(button.dataset.themeChoice);
  recolorDrawing();
  beat();
}));

// 3. Chọn chữ ngẫu nhiên và hiển thị thẻ luyện tập
const levelInputs = [...document.querySelectorAll("#levelFilter input[value]")];
const levelPreferenceKey = "net-kanji-levels-v1";
const hardPreferenceKey = "net-kanji-hard-mode-v1";
let hardMode = localStorage.getItem(hardPreferenceKey) === "true";
const isHardLevel = (input) => input.value === "N2" || input.value === "N1";
const availableLevels = () => levelInputs.filter((input) => hardMode || !isHardLevel(input));
try {
  const savedLevels = JSON.parse(localStorage.getItem(levelPreferenceKey));
  if (Array.isArray(savedLevels)) {
    levelInputs.forEach((input) => { input.checked = savedLevels.includes(input.value); });
  }
} catch { /* Dùng mặc định nếu thiết lập cũ không hợp lệ. */ }

if (!hardMode) levelInputs.filter(isHardLevel).forEach((input) => { input.checked = false; });
$("hardMode").checked = hardMode;
document.querySelectorAll(".hard-level").forEach((label) => label.classList.toggle("hidden", !hardMode));
function updateLevelSummary() {
  const available = availableLevels();
  const selected = available.filter((input) => input.checked);
  $("levelAll").checked = selected.length === available.length;
  $("levelAll").indeterminate = selected.length > 0 && selected.length < available.length;
  $("levelSummary").textContent = selected.length === available.length
    ? "Tất cả cấp độ"
    : selected.length === 0
      ? "Chưa chọn cấp độ"
      : selected.map((input) => input.value === "none" ? "Chưa phân loại" : input.value).join(", ");
}
updateLevelSummary();

function eligible() {
  const levels = new Set(availableLevels().filter((input) => input.checked).map((input) => input.value));
  return items.filter((item) => {
    const matchesMode = practiceMode === "review" ? item.learned : !item.learned && (practiceMode !== "focus" || item.focus === true);
    return matchesMode && levels.has(item.jlpt || "none");
  });
}
function updateStats() {
  const levels = new Set(availableLevels().filter((input) => input.checked).map((input) => input.value));
  let visibleTotal = 0, visibleLearned = 0, poolTotal = 0, done = 0;
  for (const item of items) {
    if (hardMode || (item.jlpt !== "N2" && item.jlpt !== "N1")) {
      visibleTotal++;
      if (item.learned) visibleLearned++;
    }
    if (levels.has(item.jlpt || "none")) {
      poolTotal++;
      if (item.learned) done++;
    }
  }
  $("totalStat").textContent = visibleTotal;
  $("learningStat").textContent = visibleTotal - visibleLearned;
  $("learnedStat").textContent = visibleLearned;
  $("navCount").textContent = items.length;
  const percent = poolTotal ? Math.round(done / poolTotal * 100) : 0;
  $("progressText").textContent = done + " / " + poolTotal + " chữ đã thuộc · " + percent + "%";
  $("progressNote").textContent = "Tiến độ ghi nhớ theo các cấp độ đang chọn.";
  $("progressBar").style.width = percent + "%";
}
function random() {
  let pool = eligible();
  if (pool.length > 1) pool = pool.filter((item) => item.id !== current);
  if (pool.length === 1 && pool[0].id === current) {
    toast("Không còn chữ khác trong chế độ và cấp độ đã chọn.");
    return;
  }
  // Ưu tiên tránh 5 chữ gần nhất; nếu bộ chữ nhỏ, giảm dần cửa sổ.
  let candidates = pool;
  for (let windowSize = Math.min(5, recentIds.length); windowSize > 0; windowSize--) {
    const recent = new Set(recentIds.slice(-windowSize));
    const filtered = pool.filter((item) => !recent.has(item.id));
    if (filtered.length) { candidates = filtered; break; }
  }
  const next = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)].id : null;
  if (next) { recentIds.push(next); if (recentIds.length > 20) recentIds.shift(); }
  if (current && current !== next) {
    practiceHistory.push({ id: current, revealed: answerRevealed });
    if (practiceHistory.length > 100) practiceHistory.shift();
  }
  current = next;
  answerRevealed = false;
  clearCanvas();
  renderPractice();
}

function previousKanji() {
  while (practiceHistory.length) {
    const previous = practiceHistory.pop();
    if (!items.some((item) => item.id === previous.id)) continue;
    current = previous.id;
    answerRevealed = previous.revealed;
    clearCanvas();
    renderPractice();
    return;
  }
  renderPractice();
}

function renderPractice() {
  updateStats();
  let item = items.find((x) => x.id === current);
  $("counter").textContent = eligible().length + (practiceMode === "review" ? " chữ để ôn" : practiceMode === "focus" ? " chữ đã chọn" : " chữ đang chờ");
  $("previousBtn").disabled = practiceHistory.length === 0;
  if (!item) {
    $("strokeArea").innerHTML = "";
    $("exerciseContent").innerHTML =
      `<div class="empty"><b>${practiceMode === "review" ? "Chưa có chữ đã học để ôn!" : practiceMode === "focus" ? "Danh sách đang học chưa có chữ phù hợp!" : "Không có chữ nào đang chờ!"}</b>${practiceMode === "review" ? "Hãy chọn cấp độ khác hoặc thêm chữ vào danh sách đã học." : practiceMode === "focus" ? "Hãy đổi cấp độ hoặc thêm chữ vào danh sách đang học sau khi xem đáp án." : "Hãy chọn cấp độ có chữ chưa thuộc, thêm chữ mới hoặc chọn học lại trong thư viện."}</div>`;
    return;
  }

  const isLearned = Boolean(item.learned);
  const isRevealed = practiceMode === "review" ? answerRevealed : isLearned || answerRevealed;
  const status = practiceMode === "review"
    ? (isRevealed ? "Đang ôn · Đáp án đã hiện" : "Đang ôn chữ đã học")
    : isLearned
    ? "✓ Đã thêm vào danh sách đã học"
    : isRevealed
      ? "Đáp án đã hiện · Chữ vẫn đang học"
      : "Chữ kanji đang được ẩn";
  const button = (id, kind, iconName, label) => `<button class="${kind}" id="${id}" type="button">${icon(iconName)} ${label}</button>`;
  const actions = practiceMode === "review"
    ? (isRevealed ? button("relearn", "secondary", "undo", "Đưa về đang học") : button("reveal", "primary", "eye", "Xem đáp án"))
    : isLearned
    ? button("relearn", "secondary", "undo", "Học lại chữ này")
    : isRevealed
      ? button("markLearned", "primary", "check", "Thêm vào danh sách đã học")
      : button("reveal", "primary", "eye", "Đã viết được · Xem đáp án");

  const vocabulary = isRevealed
    ? `<section class="vocab-area" aria-labelledby="vocabTitle">
        <div class="vocab-head">
          <h3 id="vocabTitle">Từ ngữ thường gặp</h3>
        </div>
        <div class="vocab-content" id="vocabContent" aria-live="polite" aria-busy="true">
          <div class="vocab-loading"><span class="vocab-spinner" aria-hidden="true"></span>Đang tải từ vựng…</div>
        </div>
        <p class="vocab-source">Nguồn: <a href="https://github.com/khangtran2403/hantu" target="_blank" rel="noopener">Hantu</a> · Nghĩa tham khảo, có thể thay đổi theo ngữ cảnh.</p>
      </section>`
    : "";

  $("exerciseContent").innerHTML =
    `<div class="clues">
        <span class="badge">${item.jlpt ? "JLPT " + esc(item.jlpt) : "Chưa phân loại"}</span>
        <h2 class="han" title="Âm Hán Việt: ${esc(item.han)}">${esc(shortHan(item.han))}</h2>
        <p class="meaning" title="Ý nghĩa">${esc(item.meaning)}</p>
      </div>
      <div class="kanji-display"><div class="pad">${isRevealed ? `<div class="revealed" lang="ja">${esc(item.kanji)}</div>` : '<div class="mystery" aria-label="Chữ đang được ẩn">?</div>'}</div></div>
      <div class="after">
      <p class="status">${status}${!isLearned && item.focus ? ' <span class="focus-indicator"> · Trong danh sách đang học</span>' : ""}</p>
      ${isRevealed && !isLearned ? `<div class="focus-action"><button class="focus-toggle ${item.focus ? "selected" : ""}" id="focusKanji" type="button" aria-pressed="${item.focus === true}">${item.focus ? "✓ Đã trong danh sách đang học · Bỏ chọn" : "＋ Thêm vào danh sách đang học"}</button></div>` : ""}
      <div class="exercise-actions">${actions}<div class="exercise-secondary-actions">${isRevealed && (!isLearned || practiceMode === "review") ? `<button class="secondary" id="hideKanji" type="button" aria-label="Ẩn lại chữ kanji">${icon("eyeoff")} Ẩn chữ</button>` : ""}<button class="secondary" id="randomBtn" type="button" title="Chọn một chữ khác">${icon("shuffle")} Chữ khác</button></div></div>
      ${vocabulary}</div>`;
  $("strokeArea").innerHTML = isRevealed
    ? `<div class="stroke-area"><p class="stroke-title">Thứ tự nét</p><div id="strokeContent">Đang tải hướng dẫn nét...</div>
      <p class="reading">Cách đọc: <span lang="ja">${esc(item.reading || "Chưa thêm")}</span> · Nguồn: <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a></p></div>`
    : "";

  if (isLearned && isRevealed) {
    if (practiceMode === "review") $("hideKanji").onclick = () => { answerRevealed = false; invalidateRecognition(); renderPractice(); };
    $("relearn").onclick = () => {
      item.learned = false;
      answerRevealed = false;
      save();
      if (practiceMode === "review") random(); else renderPractice();
      toast("Đã đưa chữ trở lại danh sách học");
    };
  } else if (isRevealed) {
    $("focusKanji").onclick = () => {
      item.focus = !item.focus;
      save();
      if (item.focus) {
        // Chữ vẫn chưa thuộc: giữ trong lượt random thông thường.
        const hasNext = eligible().some((candidate) => candidate.id !== item.id);
        if (hasNext) random();
        else renderPractice();
        toast(hasNext ? "Đã thêm vào danh sách đang học" : "Đã thêm vào danh sách đang học. Không còn chữ khác phù hợp.");
      } else {
        if (practiceMode === "focus") {
          current = null; practiceHistory = []; recentIds = []; random();
        } else renderPractice();
        toast("Đã bỏ khỏi danh sách đang học");
      }
    };
    $("hideKanji").onclick = () => {
      answerRevealed = false;
      invalidateRecognition();
      renderPractice();
    };
    $("markLearned").onclick = () => {
      item.learned = true;
      item.focus = false;
      save();
      random();
      toast("Đã thêm vào danh sách đã học");
    };
  } else {
    $("reveal").onclick = () => {
      answerRevealed = true;
      renderPractice();
      beat();
      checkDrawingAfterReveal(item);
    };
  }

  if (isRevealed) { loadStroke(item); loadVocabulary(item); }
  // Tải sẵn hình thứ tự nét để lúc xem đáp án hiện ra ngay.
  else getStrokeSvg(strokeCode(item.kanji)).catch(() => {});
}
// 4a. Từ vựng chỉ tải khi xem đáp án, không sửa dữ liệu cá nhân.
let vocabularyPromise = null;
function getVocabulary() {
  if (!vocabularyPromise) vocabularyPromise = fetch("vocabulary.json?v=20261212-1")
    .then((response) => { if (!response.ok) throw new Error("Không tải được từ vựng"); return response.json(); })
    .catch((error) => { vocabularyPromise = null; throw error; });
  return vocabularyPromise;
}
async function loadVocabulary(item) {
  const target = $("vocabContent");
  if (!target) return;
  const isCurrentTarget = () => $("vocabContent") === target;
  try {
    const data = await getVocabulary();
    if (!isCurrentTarget() || current !== item.id || !answerRevealed && !item.learned) return;
    const words = Array.isArray(data[item.kanji]) ? data[item.kanji] : [];
    target.setAttribute("aria-busy", "false");
    target.innerHTML = words.length
      ? `<ol class="vocab-list">${words.map(([word, reading, meaning], index) => `<li><span class="vocab-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><div class="vocab-entry"><div class="vocab-japanese"><span class="vocab-word" lang="ja">${esc(word)}</span><span class="vocab-reading" lang="ja">${esc(reading)}</span></div><p class="vocab-meaning">${esc(meaning)}</p></div></li>`).join("")}</ol>`
      : '<p class="vocab-empty">Chưa có từ ví dụ cho chữ này.</p>';
  } catch {
    if (isCurrentTarget()) {
      target.setAttribute("aria-busy", "false");
      target.innerHTML = '<p class="vocab-empty">Không tải được từ vựng. Hãy kiểm tra kết nối và thử xem đáp án lại.</p>';
    }
  }
}
// Tải sẵn từ vựng (khoảng 166 KB nén) lúc trình duyệt rảnh để lần xem đáp án đầu tiên hiện ngay.
if (!navigator.connection?.saveData) {
  const warm = () => getVocabulary().catch(() => {});
  if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 2500);
}
// 4. Tải SVG thứ tự nét từ KanjiVG
let strokeRequest = 0;
// Lưu SVG đã làm sạch trong phiên để không tải lại khi quay lại cùng chữ.
const strokeCache = new Map();
const strokePending = new Map();
function strokeCode(kanji) { return kanji.codePointAt(0).toString(16).padStart(5, "0"); }
async function getStrokeSvg(code) {
  if (strokeCache.has(code)) return strokeCache.get(code);
  if (strokePending.has(code)) return strokePending.get(code);
  const request = (async () => {
    const r = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${code}.svg`);
    if (!r.ok) throw new Error("Không tải được SVG");
    const text = await r.text();
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    const svg = doc.querySelector("svg");
    if (!svg || doc.querySelector("parsererror")) throw new Error("SVG không hợp lệ");
    svg.querySelectorAll("script, foreignObject, image, a").forEach((e) => e.remove());
    svg.querySelectorAll("*").forEach((e) => [...e.attributes].forEach((a) => {
      if (a.name.startsWith("on") || a.name.includes("href")) e.removeAttribute(a.name);
    }));
    if (strokeCache.size >= 100) strokeCache.delete(strokeCache.keys().next().value);
    strokeCache.set(code, svg);
    return svg;
  })();
  strokePending.set(code, request);
  try { return await request; } finally { strokePending.delete(code); }
}
async function loadStroke(item) {
  const requestId = ++strokeRequest;
  const targetElement = $("strokeContent");
  const code = strokeCode(item.kanji);
  try {
    const svg = await getStrokeSvg(code);
    let target = $("strokeContent");
    if (requestId === strokeRequest && target === targetElement && items.find((x) => x.id === current)?.kanji === item.kanji) {
      target.textContent = "";
      target.appendChild(document.importNode(svg, true));
      let note = document.createElement("div");
      note.textContent = "Các số nhỏ chỉ thứ tự viết từng nét.";
      target.appendChild(note);
    }
  } catch {
    let t = $("strokeContent");
    if (requestId === strokeRequest && t && t === targetElement)
      t.textContent =
        "Không tải được hướng dẫn nét. Hãy kiểm tra kết nối hoặc thử chữ khác.";
  }
}
// 5. Thư viện: tìm kiếm, lọc và chuyển trang
function normalizeSearch(value) {
  return (value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}
// Cache từng trường để tìm kiếm không dấu nhanh, vẫn cập nhật khi người dùng sửa dữ liệu.
const searchCache = new WeakMap();
function matchesSearch(item, query) {
  if (!query) return true;
  const fields = [item.kanji, item.han, item.meaning, item.reading, item.jlpt];
  let cached = searchCache.get(item);
  if (!cached || fields.some((value, index) => value !== cached.source[index])) {
    cached = { source: fields, normalized: fields.map(normalizeSearch) };
    searchCache.set(item, cached);
  }
  return cached.normalized.some((value) => value.includes(query));
}
// Hiển thị ngắn nếu có quá nhiều biến âm; không thay đổi dữ liệu đã lưu.
function shortHan(value) {
  return value.length > 45 ? value.split(",").slice(0, 2).join(",") + " …" : value;
}
let libraryPage = 1;
const libraryPageSize = 50;
function renderLibrary() {
  updateStats();
  let q = normalizeSearch($("search").value.trim()),
    f = $("libraryFilter").value,
    level = $("libraryLevel").value;
  let list = items.filter(
    (x) =>
      (level === "all" || (level === "none" ? !x.jlpt : x.jlpt === level)) &&
      (f === "all" || (f === "learned" ? x.learned : f === "focus" ? !x.learned && x.focus === true : !x.learned)) &&
      matchesSearch(x, q),
  );
  $("listCount").textContent = `${list.length} chữ`;
  const totalPages = Math.max(1, Math.ceil(list.length / libraryPageSize));
  libraryPage = Math.min(libraryPage, totalPages);
  $("libraryPagination").classList.toggle("hidden", totalPages <= 1);
  $("libraryPageLabel").textContent = `Trang ${libraryPage} / ${totalPages}`;
  $("libraryPrev").disabled = libraryPage <= 1;
  $("libraryNext").disabled = libraryPage >= totalPages;
  const visible = list.slice((libraryPage - 1) * libraryPageSize, libraryPage * libraryPageSize);
  $("libraryList").innerHTML = list.length
    ? visible
        .map(
          (x) =>
            `<div class="list-row">
      <div class="list-kanji" lang="ja">${esc(x.kanji)}</div>
      <div class="list-info"><b title="${esc(x.han)}">${esc(shortHan(x.han))} <span class="badge">${esc(x.jlpt || "—")}</span></b><small>${esc(x.meaning)}${x.reading ? " · " + esc(x.reading) : ""}</small></div><span class="list-status ${x.learned ? "done" : ""}">${x.learned ? "✓ Đã viết được" : x.focus ? "★ Danh sách đang học" : "Chưa thuộc"}</span><div class="row-actions">${!x.learned ? `<button class="row-btn" data-action="focus" data-id="${esc(x.id)}">${x.focus ? "Bỏ khỏi danh sách" : "Thêm vào danh sách"}</button>` : ""}<button class="row-btn" data-action="toggle" data-id="${esc(x.id)}">${x.learned ? "Học lại" : "Đánh dấu đã viết"}</button>
<button class="row-btn" data-action="edit" data-id="${esc(x.id)}">Sửa</button>
      <button class="row-btn delete" data-action="delete" data-id="${esc(x.id)}">Xóa</button></div></div>`,
        )
        .join("")
    : '<div class="card empty">Không tìm thấy chữ nào. Hãy thử tìm kiếm khác hoặc thêm chữ mới.</div>';
}
function showPage(page) {
  document
    .querySelectorAll(".nav")
    .forEach((n) => {
      n.classList.toggle("active", n.dataset.page === page);
      if (n.dataset.page === page) n.setAttribute("aria-current", "page");
      else n.removeAttribute("aria-current");
    });
  window.scrollTo(0, 0);
  $("practicePage").classList.toggle("hidden", page !== "practice");
  $("libraryPage").classList.toggle("hidden", page !== "library");
  if (page === "library") renderLibrary();
  else {
    let x = items.find((i) => i.id === current);
    if (!x || !eligible().some((i) => i.id === current))
      random();
    else renderPractice();
  }
}
document
  .querySelectorAll(".nav")
  .forEach((n) => (n.onclick = () => showPage(n.dataset.page)));
$("previousBtn").addEventListener("click", previousKanji);
$("exerciseContent").addEventListener("click", (event) => {
  if (event.target.closest("#randomBtn")) random();
});
$("practiceMode").addEventListener("change", (event) => {
  practiceMode = event.target.value;
  current = null; practiceHistory = []; recentIds = []; random();
});
$("hardMode").addEventListener("change", (event) => {
  hardMode = event.target.checked;
  localStorage.setItem(hardPreferenceKey, String(hardMode));
  if (!hardMode) levelInputs.filter(isHardLevel).forEach((input) => { input.checked = false; });
  document.querySelectorAll(".hard-level").forEach((label) => label.classList.toggle("hidden", !hardMode));
  localStorage.setItem(levelPreferenceKey, JSON.stringify(levelInputs.filter((input) => input.checked).map((input) => input.value)));
  updateLevelSummary();
  current = null; practiceHistory = []; recentIds = []; random();
});
$("levelFilter").addEventListener("change", (event) => {
  if (event.target.id === "levelAll") {
    availableLevels().forEach((input) => { input.checked = event.target.checked; });
  }
  updateLevelSummary();
  localStorage.setItem(levelPreferenceKey, JSON.stringify(levelInputs.filter((input) => input.checked).map((input) => input.value)));
  current = null;
  practiceHistory = [];
  recentIds = [];
  random();
});
document.addEventListener("click", (event) => {
  if (!$("levelPicker").contains(event.target)) $("levelPicker").open = false;
});
let searchTimer;
function resetLibraryPage() { clearTimeout(searchTimer); searchTimer = null; libraryPage = 1; renderLibrary(); }
$("search").oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(resetLibraryPage, 120); };
$("libraryFilter").onchange = resetLibraryPage;
$("libraryLevel").onchange = resetLibraryPage;
$("libraryPrev").onclick = () => { if (searchTimer) { resetLibraryPage(); return; } if (libraryPage > 1) { libraryPage--; renderLibrary(); } };
$("libraryNext").onclick = () => { if (searchTimer) { resetLibraryPage(); return; } libraryPage++; renderLibrary(); };
// 6. Thêm, chỉnh sửa và xóa chữ
function openForm(item) {
  $("kanjiForm").reset();
  $("editId").value = item?.id || "";
  $("modalTitle").textContent = item ? "Chỉnh sửa chữ kanji" : "Thêm chữ kanji";
  $("kanjiInput").value = item?.kanji || "";
  $("jlptInput").value = item?.jlpt || "";
  $("hanInput").value = item?.han || "";
  $("meaningInput").value = item?.meaning || "";
  $("readingInput").value = item?.reading || "";
  $("modal").classList.remove("hidden");
  $("kanjiInput").focus();
}
$("addBtn").onclick = () => openForm();
$("closeModal").onclick = $("cancelModal").onclick = () =>
  $("modal").classList.add("hidden");
$("kanjiForm").onsubmit = (e) => {
  e.preventDefault();
  let kanji = $("kanjiInput").value.trim();
  if (!/^\p{Script=Han}$/u.test(kanji)) {
    alert("Vui lòng nhập đúng một chữ kanji.");
    return;
  }
  let id = $("editId").value;
  if (items.some((x) => x.kanji === kanji && x.id !== id)) {
    alert("Chữ kanji này đã có trong thư viện.");
    return;
  }
  let data = {
    kanji,
    jlpt: $("jlptInput").value,
    han: $("hanInput").value.trim(),
    meaning: $("meaningInput").value.trim(),
    reading: $("readingInput").value.trim(),
  };
  if (!data.han || !data.meaning) return;
  if (id)
    Object.assign(
      items.find((x) => x.id === id),
      data,
    );
  else items.push({ id: crypto.randomUUID(), ...data, learned: false });
  save();
  $("modal").classList.add("hidden");
  renderLibrary();
  toast(id ? "Đã cập nhật chữ kanji" : "Đã thêm chữ kanji");
};
$("libraryList").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  let item = items.find((x) => x.id === b.dataset.id);
  if (!item) return;
  if (b.dataset.action === "edit") openForm(item);
  if (b.dataset.action === "focus" && !item.learned) {
    item.focus = !item.focus;
    save(); renderLibrary();
    toast(item.focus ? "Đã thêm vào danh sách đang học" : "Đã bỏ khỏi danh sách đang học");
  }
  if (b.dataset.action === "toggle") {
    item.learned = !item.learned;
    if (item.learned) item.focus = false;
    save();
    renderLibrary();
    toast(
      item.learned
        ? "Đã đánh dấu viết được"
        : "Đã đưa chữ trở lại danh sách học",
    );
  }
  if (
    b.dataset.action === "delete" &&
    confirm(`Xóa chữ ${item.kanji} khỏi thư viện?`)
  ) {
    const index = items.findIndex((x) => x.id === item.id);
    deletedItems.push({ item, index });
    items.splice(index, 1);
    save();
    renderLibrary();
    updateUndoNotice();
  }
};
// Có thể hoàn tác các lần xóa trong phiên hiện tại, theo thứ tự gần nhất.
function updateUndoNotice() {
  const last = deletedItems.at(-1);
  $("undoNotice").classList.toggle("hidden", !last);
  if (last) $("undoMessage").textContent = `Đã xóa chữ ${last.item.kanji}${deletedItems.length > 1 ? ` · ${deletedItems.length} chữ có thể khôi phục` : ""}`;
}
$("undoDelete").onclick = () => {
  const last = deletedItems.at(-1);
  if (!last) return;
  if (items.some((item) => item.id === last.item.id || item.kanji === last.item.kanji)) {
    toast("Không thể khôi phục vì chữ này đã có trong thư viện.");
    return;
  }
  deletedItems.pop();
  items.splice(Math.min(last.index, items.length), 0, last.item);
  save();
  renderLibrary();
  updateUndoNotice();
  toast("Đã khôi phục chữ kanji và tiến độ học");
};
$("dismissUndo").onclick = () => $("undoNotice").classList.add("hidden");
function renderTrash() {
  $("trashList").innerHTML = deletedItems.length ? deletedItems.map((entry, index) => `<div class="trash-row"><span><b>${esc(entry.item.kanji)}</b> &nbsp; ${esc(entry.item.han)}</span><button class="row-btn" data-restore="${index}">Khôi phục</button><button class="row-btn delete" data-remove="${index}">Xóa vĩnh viễn</button></div>`).reverse().join("") : '<p class="modal-description">Chưa có chữ nào được xóa.</p>';
}
$("trashBtn").onclick = () => { renderTrash(); $("trashModal").classList.remove("hidden"); };
$("closeTrash").onclick = () => $("trashModal").classList.add("hidden");
$("trashList").onclick = (event) => {
  const button = event.target.closest("button"); if (!button) return;
  const index = Number(button.dataset.restore ?? button.dataset.remove);
  const entry = deletedItems[index]; if (!entry) return;
  if (button.dataset.restore !== undefined) {
    if (items.some(item => item.id === entry.item.id || item.kanji === entry.item.kanji)) { toast("Chữ này đã có trong thư viện."); return; }
    items.splice(Math.min(entry.index, items.length), 0, entry.item);
  } else if (!confirm(`Xóa vĩnh viễn chữ ${entry.item.kanji}? Không thể hoàn tác thao tác này.`)) return;
  deletedItems.splice(index, 1); save(); renderTrash(); renderLibrary(); updateUndoNotice();
};
updateUndoNotice();
// 7. Sao lưu và khôi phục dữ liệu JSON
$("exportBtn").onclick = () => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(items, null, 2)], { type: "application/json" }),
  );
  a.download = "net-kanji-sao-luu.json";
  a.click();
  URL.revokeObjectURL(a.href);
};
$("importBtn").onclick = () => $("importFile").click();
let pendingImport = null;
$("importFile").onchange = async (event) => {
  try {
    const file = event.target.files[0]; if (!file) return;
    const arr = JSON.parse(await file.text());
    if (!Array.isArray(arr) || arr.length === 0) throw new Error("Tệp phải chứa ít nhất một chữ.");
    const seen = new Set();
    for (const [index, x] of arr.entries()) {
      if (!x || typeof x.kanji !== "string" || !/^\p{Script=Han}$/u.test(x.kanji) || typeof x.han !== "string" || !x.han.trim() || typeof x.meaning !== "string" || !x.meaning.trim()) throw new Error(`Mục ${index + 1} thiếu kanji, âm Hán Việt hoặc nghĩa hợp lệ.`);
      if (seen.has(x.kanji)) throw new Error(`Tệp có chữ ${x.kanji} bị trùng. Hãy sửa tệp trước khi nhập.`);
      if (x.jlpt && !["N5","N4","N3","N2","N1"].includes(x.jlpt)) throw new Error(`Cấp độ của ${x.kanji} không hợp lệ.`);
      if (x.reading != null && typeof x.reading !== "string") throw new Error(`Cách đọc của ${x.kanji} không hợp lệ.`);
      if (x.learned != null && typeof x.learned !== "boolean") throw new Error(`Trạng thái của ${x.kanji} không hợp lệ.`);
      if (x.focus != null && typeof x.focus !== "boolean") throw new Error(`Danh sách đang học của ${x.kanji} không hợp lệ.`);
      seen.add(x.kanji);
    }
    pendingImport = arr;
    const existing = new Set(items.map(x => x.kanji));
    const overlaps = arr.filter(x => existing.has(x.kanji)).length;
    $("importSummary").textContent = `Tệp có ${arr.length} chữ; ${overlaps} chữ đã có trong thư viện và ${arr.length - overlaps} chữ mới.`;
    $("importModal").classList.remove("hidden");
  } catch (error) {
    alert("Không thể nhập tệp: " + (error instanceof SyntaxError ? "JSON không hợp lệ." : error.message));
  } finally { event.target.value = ""; }
};
function closeImport() { pendingImport = null; $("importModal").classList.add("hidden"); }
$("closeImport").onclick = $("cancelImport").onclick = closeImport;
function commitImport(mode) {
  if (!pendingImport) return;
  if (mode === "replace" && !confirm("Thay thế toàn bộ danh sách hiện tại? Hãy xuất sao lưu trước khi tiếp tục.")) return;
  const existing = new Set(items.map(x => x.kanji));
  const source = mode === "merge" ? pendingImport.filter(x => !existing.has(x.kanji)) : pendingImport;
  const added = source.map(x => ({ id: crypto.randomUUID(), kanji: x.kanji, han: x.han.trim(), meaning: x.meaning.trim(), jlpt: x.jlpt || "", reading: x.reading || "", learned: x.learned === true, focus: x.learned !== true && x.focus === true }));
  items = mode === "merge" ? [...items, ...added] : added;
  save(); current = null; practiceHistory = []; recentIds = []; closeImport(); renderLibrary();
  toast(mode === "merge" ? `Đã thêm ${added.length} chữ mới` : "Đã thay thế danh sách");
}
$("mergeImport").onclick = () => commitImport("merge");
$("replaceImport").onclick = () => commitImport("replace");
// Lời nhắn thanh bên là tùy chọn riêng, không thay đổi thư viện và tiến độ.
const quoteKey = "net-kanji-personal-quote-v1";
const defaultQuote = { main: "Chậm một nét,\nnhớ thêm một chữ.", sub: "Mỗi ngày một chút, bạn nhé." };
let personalQuote = defaultQuote;
try {
  const saved = JSON.parse(localStorage.getItem(quoteKey));
  if (saved && typeof saved.main === "string" && typeof saved.sub === "string") personalQuote = saved;
} catch { /* Giữ lời nhắn mặc định nếu dữ liệu cũ không hợp lệ. */ }
function renderQuote() {
  $("quoteMain").textContent = personalQuote.main;
  $("quoteSub").textContent = personalQuote.sub;
  $("quoteMain").hidden = !personalQuote.main.trim();
  $("quoteSub").hidden = !personalQuote.sub.trim();
  document.querySelector(".side-quote").classList.toggle("quote-empty", !personalQuote.main.trim() && !personalQuote.sub.trim());
}
renderQuote();
$("editQuoteBtn").onclick = () => {
  $("quoteMainInput").value = personalQuote.main;
  $("quoteSubInput").value = personalQuote.sub;
  $("quoteModal").classList.remove("hidden");
  $("quoteMainInput").focus();
};
function closeQuote() { $("quoteModal").classList.add("hidden"); $("editQuoteBtn").focus(); }
$("closeQuote").onclick = $("cancelQuote").onclick = closeQuote;
$("quoteForm").onsubmit = (event) => {
  event.preventDefault();
  const next = { main: $("quoteMainInput").value.trim(), sub: $("quoteSubInput").value.trim() };
  try { localStorage.setItem(quoteKey, JSON.stringify(next)); }
  catch { alert("Không thể lưu lời nhắn. Hãy kiểm tra quyền hoặc dung lượng lưu trữ của trình duyệt."); return; }
  personalQuote = next; renderQuote(); closeQuote();
};
// 8. Hộp hướng dẫn
$("helpBtn").onclick = () => $("helpModal").classList.remove("hidden");
$("closeHelp").onclick = $("gotIt").onclick = () =>
  $("helpModal").classList.add("hidden");
document.querySelectorAll(".modal").forEach(
  (m) =>
    (m.onclick = (e) => {
      if (e.target === m) m.classList.add("hidden");
    }),
);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeImport();
  const quoteWasOpen = !$("quoteModal").classList.contains("hidden");
  document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
  if (quoteWasOpen) $("editQuoteBtn").focus();
  $("levelPicker").open = false;
});
// 9. Bảng tập viết bằng chuột hoặc cảm ứng
const canvas = $("canvas"),
  ctx = canvas.getContext("2d");
let activePointer = null;
let lastPoint = null;
let drawnStrokes = 0;
let drawingRevision = 0;
const penColor = () => getComputedStyle(root).getPropertyValue("--pen").trim() || "#315d4b";
// Đổi giao diện thì đổi luôn màu các nét đã viết (độ trong suốt giữ nguyên).
function recolorDrawing() {
  ctx.save();
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = penColor();
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}
function invalidateRecognition() {
  drawingRevision++;
  $("canvasWrap").classList.remove("recognition-match");
  $("recognitionResult").textContent = "";
}
function toCanvas(e, r) {
  return [
    ((e.clientX - r.left) * canvas.width) / r.width,
    ((e.clientY - r.top) * canvas.height) / r.height,
  ];
}
canvas.onpointerdown = (e) => {
  // Bỏ qua chuột phải và ngón tay/lòng bàn tay thứ hai khi đang viết.
  if (activePointer !== null || e.button !== 0) return;
  invalidateRecognition();
  ctx.strokeStyle = penColor();
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  activePointer = e.pointerId;
  drawnStrokes++;
  canvas.setPointerCapture(e.pointerId);
  lastPoint = toCanvas(e, canvas.getBoundingClientRect());
  ctx.beginPath();
  ctx.moveTo(...lastPoint);
  ctx.lineTo(lastPoint[0] + 0.1, lastPoint[1] + 0.1);
  ctx.stroke();
  $("canvasHint").style.display = "none";
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== activePointer) return;
  // Giữ các điểm trung gian do trình duyệt gộp lại khi viết nhanh.
  const points = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
  const rect = canvas.getBoundingClientRect();
  // Chỉ vẽ đoạn mới, không vẽ lại cả nét, để nét dài vẫn mượt.
  ctx.beginPath();
  ctx.moveTo(...lastPoint);
  for (const point of points.length ? points : [e]) {
    lastPoint = toCanvas(point, rect);
    ctx.lineTo(...lastPoint);
  }
  ctx.stroke();
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === activePointer) activePointer = null;
};
function clearCanvas() {
  invalidateRecognition();
  activePointer = null; drawnStrokes = 0;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  $("canvasHint").style.display = "";
}
$("clearCanvas").onclick = clearCanvas;
// DaKanji v2 ONNX: chỉ chạy khi người học xem đáp án; ảnh nét vẽ không rời trình duyệt.
// Dùng bản ONNX Runtime chỉ có WASM: tệp phải tải nhỏ hơn nhiều so với bản đầy đủ.
const ortBase = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const modelUrl = "recognition/char_classifier.onnx";
const labelsUrl = "recognition/char_classifier_labels.txt";
let recognizerPromise = null;
async function getRecognizer() {
  if (recognizerPromise) return recognizerPromise;
  recognizerPromise = (async () => {
    if (!window.ort) await loadScript(ortBase + "ort.wasm.min.js");
    window.ort.env.wasm.numThreads = 1;
    window.ort.env.wasm.wasmPaths = ortBase;
    const [session, labelResponse] = await Promise.all([
      window.ort.InferenceSession.create(modelUrl, { executionProviders: ["wasm"] }),
      fetch(labelsUrl)
    ]);
    if (!labelResponse.ok) throw new Error("Không tải được danh sách chữ của mô hình");
    const labels = Array.from((await labelResponse.text()).trim());
    if (labels.length !== 6507) throw new Error("Danh sách chữ không hợp lệ");
    return { session, labels };
  })();
  try { return await recognizerPromise; }
  catch (error) { recognizerPromise = null; throw error; }
}
function getDrawingTensor() {
  const width = canvas.width, height = canvas.height;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] > 20) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  const sourceWidth = maxX - minX + 1, sourceHeight = maxY - minY + 1;
  const scale = 56 / Math.max(sourceWidth, sourceHeight);
  const w = sourceWidth * scale, h = sourceHeight * scale;
  const temp = document.createElement("canvas"); temp.width = temp.height = 64;
  const t = temp.getContext("2d", { willReadFrequently: true });
  t.drawImage(canvas, minX, minY, sourceWidth, sourceHeight, (64 - w) / 2, (64 - h) / 2, w, h);
  const rgba = t.getImageData(0, 0, 64, 64).data;
  const data = new Float32Array(64 * 64);
  // Mô hình được huấn luyện bằng nét sáng trên nền đen; dùng alpha, không phụ thuộc màu theme.
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3];
  return data;
}
// Đáp án phải nằm trong top 3, đạt điểm tối thiểu và không quá yếu so với dự đoán đứng đầu.
async function checkDrawingAfterReveal(item) {
  const result = $("recognitionResult");
  if (activePointer !== null) return;
  let data;
  try { data = getDrawingTensor(); }
  catch { result.textContent = "Không đọc được nét viết; hãy tự đối chiếu đáp án."; return; }
  if (!data) return;
  const revision = drawingRevision, targetId = item.id, targetKanji = item.kanji, inputStrokes = drawnStrokes;
  const stillCurrent = () => drawingRevision === revision && answerRevealed && current === targetId && items.find((x) => x.id === targetId)?.kanji === targetKanji;
  result.textContent = "Đang đối chiếu nét viết…";
  try {
    const { session, labels } = await getRecognizer();
    if (!stillCurrent()) return;
    // DaKanji thiếu 2 chữ; dùng dị thể có trong mô hình, không đồng nhất mọi biến thể.
    const aliases = { "塡": "填", "頰": "頬" };
    const modelChar = labels.includes(targetKanji) ? targetKanji : aliases[targetKanji];
    const targetIndex = labels.indexOf(modelChar);
    if (targetIndex < 0) { result.textContent = "Chữ này chưa được mô hình hỗ trợ; hãy tự đối chiếu đáp án."; return; }
    const code = strokeCode(targetKanji);
    // Số nét chỉ là tín hiệu phụ, không kiểm tra thứ tự hay hướng.
    const referencePromise = Promise.race([
      getStrokeSvg(code).then((svg) => svg.querySelectorAll("path[id*='-s']").length).catch(() => 0),
      new Promise((resolve) => setTimeout(() => resolve(0), 1500))
    ]);
    const output = await session.run({ image: new window.ort.Tensor("float32", data, [1, 1, 64, 64]) });
    const expectedStrokes = await referencePromise;
    if (!stillCurrent()) return;
    const probs = output.probs.data;
    if (probs.length !== labels.length) throw new Error("Đầu ra mô hình không hợp lệ");
    const score = probs[targetIndex];
    let higher = 0, bestScore = 0;
    for (let i = 0; i < probs.length; i++) {
      if (probs[i] > score) higher++;
      if (probs[i] > bestScore) bestScore = probs[i];
    }
    // Điểm tương đối là ngưỡng thực nghiệm, không phải xác suất đúng của nét viết.
    const plausible = Number.isFinite(score) && score >= 0.10 && higher < 3 && score >= bestScore * 0.35;
    const strokeMismatch = expectedStrokes > 0 && expectedStrokes <= 3 && inputStrokes !== expectedStrokes;
    if (plausible && !strokeMismatch) {
      $("canvasWrap").classList.add("recognition-match");
      beat();
      result.textContent = modelChar === targetKanji
        ? "Nét viết có vẻ khớp với đáp án · Hãy tự kiểm tra lại các nét."
        : `Có vẻ khớp với dị thể ${modelChar} · Hãy đối chiếu thêm với đáp án.`;
    } else if (strokeMismatch && plausible) {
      result.textContent = `Chưa chắc chắn: bạn viết ${inputStrokes} nét, mẫu tham khảo có ${expectedStrokes} nét. Hãy tự đối chiếu.`;
    } else {
      result.textContent = "Chưa xác nhận được nét viết; hãy tự đối chiếu đáp án.";
    }
  } catch (error) {
    if (stillCurrent()) result.textContent = "Không tải được nhận diện; hãy tự đối chiếu đáp án và kiểm tra kết nối.";
    console.error("DaKanji recognition:", error);
  }
}
random();

})();
