/* =========================================================
   Админка Studio VO7
   - «Страница»: сайт открывается во фрейме; тексты правятся кликом,
     фото и видео заменяются кликом по ним.
   - «Товары»: карточки с фото, окно товара с галереей.
   - «Опубликовать»: все изменения и новые файлы уходят в GitHub одним коммитом,
     GitHub Pages обновляет сайт за 1–2 минуты.
   ========================================================= */
const REPO = "depresar/studio-vo7";
const BRANCH = "main";
const API = `https://api.github.com/repos/${REPO}`;
const CATS = { rakoviny: "Раковины", posuda: "Посуда", interior: "Интерьерная керамика" };
const IMG_MAX = 1600;      // максимальная сторона фото после сжатия
const IMG_QUALITY = 0.82;  // качество webp
const VIDEO_MAX_MB = 60;

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clone = (o) => JSON.parse(JSON.stringify(o));
const getPath = (o, p) => p.split(".").reduce((v, k) => (v == null ? v : v[k]), o);
const setPath = (o, p, val) => {
  const keys = p.split(".");
  const last = keys.pop();
  const parent = keys.reduce((v, k) => v[k], o);
  parent[last] = val;
};
const lines = (v) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((s) => String(s).trim()).filter(Boolean);

let token = "";
let base = { site: null, products: null }; // опубликованная версия
let draft = { site: null, products: null }; // то, что правим
const pending = new Map(); // путь на сайте → { blob, url } — новые файлы, ещё не опубликованные
const previews = new Map(); // путь → blob url (для показа и после публикации, пока сайт обновляется)

/* ---------- Сообщения ---------- */
let toastTimer;
function toast(msg, ms = 3500) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

/* =========================================================
   GitHub API
   ========================================================= */
async function gh(path, opts = {}) {
  const r = await fetch(path.startsWith("http") ? path : API + path, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: opts.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!r.ok) {
    const e = new Error(`GitHub ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return opts.raw ? r.text() : r.json();
}
const readJSON = async (file) => JSON.parse(await gh(`/contents/${file}?ref=${BRANCH}&t=${Date.now()}`, { raw: true }));

const b64text = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const b64blob = (blob) => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result).split(",")[1]);
  fr.onerror = rej;
  fr.readAsDataURL(blob);
});

/* Один коммит со всеми файлами: [{ path, text } | { path, blob }] */
async function commitFiles(files, message) {
  const ref = await gh(`/git/ref/heads/${BRANCH}`);
  const parent = ref.object.sha;
  const parentCommit = await gh(`/git/commits/${parent}`);
  const tree = [];
  let done = 0;
  for (const f of files) {
    const content = f.blob ? await b64blob(f.blob) : b64text(f.text);
    const blob = await gh(`/git/blobs`, { method: "POST", body: JSON.stringify({ content, encoding: "base64" }) });
    tree.push({ path: f.path.replace(/^\//, ""), mode: "100644", type: "blob", sha: blob.sha });
    setStatus(`Загрузка… ${++done}/${files.length}`);
  }
  const newTree = await gh(`/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree }) });
  const commit = await gh(`/git/commits`, { method: "POST", body: JSON.stringify({ message, tree: newTree.sha, parents: [parent] }) });
  await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
}

/* =========================================================
   Вход
   ========================================================= */
async function login(t) {
  token = t.trim();
  const repo = await gh("");
  if (!repo.permissions || !repo.permissions.push) throw Object.assign(new Error("no push"), { status: 403 });
  try { localStorage.setItem("vo7-token", token); } catch (e) {}
}

async function boot() {
  let saved = "";
  try { saved = localStorage.getItem("vo7-token") || ""; } catch (e) {}
  if (saved) {
    try { await login(saved); return start(); } catch (e) { /* ключ устарел — покажем вход */ }
  }
  $("#login").hidden = false;
}

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#login-err");
  err.hidden = true;
  const btn = $("button", e.target);
  btn.disabled = true;
  btn.textContent = "Проверяем…";
  try {
    await login($("#token").value);
    $("#login").hidden = true;
    start();
  } catch (ex) {
    err.textContent = ex.status === 401
      ? "Ключ не подошёл. Проверьте, что скопировали его целиком."
      : ex.status === 403 || ex.status === 404
        ? "У ключа нет доступа к сайту. Нужен доступ к репозиторию studio-vo7 с правом Contents: Read and write."
        : "Не получилось проверить ключ. Проверьте интернет и попробуйте ещё раз.";
    err.hidden = false;
  }
  btn.disabled = false;
  btn.textContent = "Войти";
});

/* =========================================================
   Старт: загрузка данных из репозитория
   ========================================================= */
async function start() {
  $("#app").hidden = false;
  setStatus("Загрузка…");
  try {
    const [site, prods] = await Promise.all([readJSON("content/site.json"), readJSON("content/products.json")]);
    base = { site, products: prods.products || [] };
    draft = clone(base);
  } catch (e) {
    setStatus("");
    toast("Не удалось загрузить данные сайта. Обновите страницу.", 8000);
    return;
  }
  fillSide();
  renderShop();
  loadFrame();
  updateDirty();
}

/* ---------- Состояние «есть изменения» ---------- */
function isDirty() {
  return pending.size > 0 || JSON.stringify(base.site) !== JSON.stringify(draft.site) || JSON.stringify(base.products) !== JSON.stringify(draft.products);
}
function setStatus(text, dirty = false) {
  const s = $("#status");
  s.textContent = text;
  s.classList.toggle("is-dirty", dirty);
}
function updateDirty() {
  const d = isDirty();
  $("#publish").disabled = !d;
  setStatus(d ? "Есть неопубликованные изменения" : "Всё опубликовано", d);
}
window.addEventListener("beforeunload", (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- Вкладки и меню ---------- */
$$(".tab").forEach((t) => t.addEventListener("click", () => {
  $$(".tab").forEach((x) => x.classList.toggle("is-active", x === t));
  $$(".pane").forEach((p) => (p.hidden = p.dataset.pane !== t.dataset.tab));
  $$("[data-only]").forEach((el) => (el.hidden = el.dataset.only !== t.dataset.tab));
  if (t.dataset.tab === "page") refreshFrame();
}));
$("#menu-btn").addEventListener("click", (e) => { e.stopPropagation(); $("#menu").hidden = !$("#menu").hidden; });
document.addEventListener("click", () => ($("#menu").hidden = true));
$("#logout").addEventListener("click", () => {
  if (isDirty() && !confirm("Есть неопубликованные изменения. Выйти без сохранения?")) return;
  try { localStorage.removeItem("vo7-token"); } catch (e) {}
  location.reload();
});
$("#discard").addEventListener("click", () => {
  if (!confirm("Отменить все неопубликованные изменения?")) return;
  draft = clone(base);
  pending.clear();
  fillSide();
  renderShop();
  loadFrame();
  updateDirty();
});

/* =========================================================
   Файлы: выбор, сжатие фото, видео
   ========================================================= */
function pickFile(accept, multiple = false) {
  return new Promise((res) => {
    const inp = $("#file-any");
    inp.value = "";
    inp.accept = accept;
    inp.multiple = multiple;
    inp.onchange = () => res([...inp.files]);
    inp.click();
  });
}
const slug = (name) => name.toLowerCase().replace(/\.[^.]+$/, "")
  .replace(/[а-яё]/g, (c) => ({ а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" }[c]))
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "file";
const uid = () => Math.random().toString(36).slice(2, 7);

async function toWebp(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, IMG_MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/webp", IMG_QUALITY));
  return blob && blob.type === "image/webp" ? { blob, ext: "webp" } : { blob: await new Promise((r) => c.toBlob(r, "image/jpeg", IMG_QUALITY)), ext: "jpg" };
}

/* Добавляет фото в очередь публикации и возвращает путь, по которому оно будет на сайте */
async function addImage(file) {
  const { blob, ext } = await toWebp(file);
  const path = `/img/uploads/${slug(file.name)}-${uid()}.${ext}`;
  const url = URL.createObjectURL(blob);
  pending.set(path, { blob, url });
  previews.set(path, url);
  return path;
}

async function addVideo(file) {
  if (file.size > VIDEO_MAX_MB * 1024 * 1024) {
    toast(`Видео слишком большое (${Math.round(file.size / 1048576)} МБ). Максимум ${VIDEO_MAX_MB} МБ — сожмите его, например, в приложении на телефоне.`, 9000);
    return null;
  }
  const path = `/img/uploads/${slug(file.name)}-${uid()}.mp4`;
  const url = URL.createObjectURL(file);
  pending.set(path, { blob: file, url });
  previews.set(path, url);
  // обложка видео — кадр с 1-й секунды
  let poster = null;
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.src = url;
    await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; });
    v.currentTime = Math.min(1, (v.duration || 2) / 2);
    await new Promise((r) => (v.onseeked = r));
    const c = document.createElement("canvas");
    const k = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.78));
    if (blob) {
      poster = path.replace(/\.mp4$/, ".webp");
      const purl = URL.createObjectURL(blob);
      pending.set(poster, { blob, url: purl });
      previews.set(poster, purl);
    }
  } catch (e) { /* без обложки */ }
  return { path, poster };
}
const show = (path) => previews.get(path) || path; // адрес для показа в админке

/* Замена фото/видео по пути в site.json */
async function replaceMedia(path) {
  const isVideo = /\.video$/.test(path);
  const [file] = await pickFile(isVideo ? "video/mp4,video/*" : "image/*");
  if (!file) return;
  toast(isVideo ? "Готовим видео…" : "Сжимаем фото…", 2000);
  if (isVideo) {
    const r = await addVideo(file);
    if (!r) return;
    setPath(draft.site, path, r.path);
    if (r.poster) setPath(draft.site, path.replace(/\.video$/, ".poster"), r.poster);
  } else {
    setPath(draft.site, path, await addImage(file));
  }
  applyToFrame();
  fillSide();
  updateDirty();
  toast("Заменено. Не забудьте нажать «Опубликовать».");
}

/* =========================================================
   Боковая панель (контакты, цены, медиа)
   ========================================================= */
function fillSide() {
  $$("[data-field]").forEach((inp) => {
    const v = getPath(draft.site, inp.dataset.field);
    inp.value = v ?? "";
  });
  $$("[data-media]").forEach((row) => {
    const p = row.dataset.media;
    const v = getPath(draft.site, p);
    let prev = $("img, video", row);
    if (prev) prev.remove();
    if (row.dataset.kind === "video") {
      prev = document.createElement("video");
      prev.muted = true;
      prev.src = show(v);
      prev.poster = show(getPath(draft.site, p.replace(/\.video$/, ".poster")));
    } else {
      prev = document.createElement("img");
      prev.src = show(v);
    }
    row.prepend(prev);
  });
}
$$("[data-field]").forEach((inp) => inp.addEventListener("input", () => {
  const v = inp.type === "number" ? (inp.value === "" ? 0 : Number(inp.value)) : inp.value;
  setPath(draft.site, inp.dataset.field, v);
  applyToFrame();
  updateDirty();
}));
$$("[data-media]").forEach((row) => row.addEventListener("click", () => replaceMedia(row.dataset.media)));

/* =========================================================
   Визуальный редактор: сайт во фрейме
   ========================================================= */
const frame = $("#frame");
let frameReady = false;

function loadFrame() {
  frameReady = false;
  frame.src = `/index.html?edit=1&t=${Date.now()}`;
}
frame.addEventListener("load", () => {
  const w = frame.contentWindow;
  // ждём, пока сайт загрузит свои данные, потом подставляем черновик
  let tries = 0;
  const wait = () => {
    const d = frame.contentDocument;
    if ((d && d.querySelector(".preloader.is-done")) || tries++ > 40) { setupFrame(); return; }
    setTimeout(wait, 100);
  };
  wait();
});
function refreshFrame() { if (frameReady) applyToFrame(); }

$$("[data-device]").forEach((b) => b.addEventListener("click", () => {
  $$("[data-device]").forEach((x) => x.classList.toggle("is-active", x === b));
  $("#stage").classList.toggle("is-mobile", b.dataset.device === "mobile");
}));

const EDIT_CSS = `
  .preloader { display: none !important; }
  .reveal { opacity: 1 !important; transform: none !important; }
  [data-c] { outline: 1px dashed transparent; outline-offset: 3px; border-radius: 3px; transition: outline-color .15s, background .15s; cursor: text; }
  [data-c]:hover, [data-list] > *:hover, [data-chips] > *:hover { outline-color: #ffb938; background: rgba(255,185,56,.08); }
  [data-c]:focus, [data-list] > *:focus, [data-chips] > *:focus { outline: 2px solid #ffb938; background: rgba(255,185,56,.12); }
  [data-list] > *, [data-chips] > * { outline: 1px dashed transparent; outline-offset: 2px; cursor: text; }
  img[data-src] { cursor: pointer; transition: filter .15s; }
  img[data-src]:hover { filter: brightness(.85); }
  .vo7-imgbtn { position: absolute; z-index: 9999; pointer-events: none; background: #ffb938; color: #262321; font: 600 14px/1 system-ui, sans-serif; padding: 9px 14px; border-radius: 10px; box-shadow: 0 6px 18px -6px rgba(0,0,0,.4); }
  .vo7-vbtn { position: absolute; left: 12px; top: 12px; z-index: 5; background: #ffb938; color: #262321; border: 0; font: 600 13px/1 system-ui, sans-serif; padding: 9px 12px; border-radius: 10px; cursor: pointer; box-shadow: 0 6px 18px -6px rgba(0,0,0,.4); }
  .vo7-pop { position: absolute; z-index: 10000; background: #fff; border-radius: 12px; padding: 10px; box-shadow: 0 16px 40px -12px rgba(0,0,0,.45); display: flex; gap: 6px; width: 340px; font: 14px system-ui, sans-serif; }
  .vo7-pop input { flex: 1; min-width: 0; height: 38px; border: 1.5px solid #ffb938; border-radius: 8px; padding: 0 10px; font: inherit; }
  .vo7-pop button { height: 38px; border: 0; border-radius: 8px; background: #ffb938; font-weight: 700; padding: 0 12px; cursor: pointer; }
  .vo7-hint { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 9999; background: #262321; color: #fff; font: 13px system-ui, sans-serif; padding: 8px 14px; border-radius: 20px; pointer-events: none; opacity: .9; }
`;

/* Подставляет черновик в страницу и показывает новые фото до публикации */
function applyToFrame() {
  const w = frame.contentWindow, d = frame.contentDocument;
  if (!w || !d || !w.applySite) return;
  const active = d.activeElement;
  w.applySite(draft.site);
  $$("[data-src]", d).forEach((el) => { const p = getPath(draft.site, el.dataset.src); if (previews.has(p)) el.src = previews.get(p); });
  $$("[data-poster]", d).forEach((el) => { const p = getPath(draft.site, el.dataset.poster); if (previews.has(p)) el.poster = previews.get(p); });
  $$("[data-vsrc]", d).forEach((el) => { const p = getPath(draft.site, el.dataset.vsrc); if (previews.has(p) && el.src !== previews.get(p)) { el.src = previews.get(p); el.play && el.play().catch(() => {}); } });
  enableEditing();
  if (active && active.isConnected && active.focus) active.focus();
}

/* Фото под курсором: само фото или обложка плитки каталога (поверх неё лежат затемнение и подпись) */
const imgAt = (t) => {
  if (!t || !t.closest) return null;
  const img = t.closest("img[data-src]");
  if (img) return img;
  const tile = t.closest(".cat");
  return tile && !t.closest("[data-pop]") ? tile.querySelector("img[data-src]") : null;
};

/* Где кликом нельзя редактировать на месте (текст внутри кнопки или ссылки) — маленькое окошко */
const inControl = (el) => el.closest("button, a");

function enableEditing() {
  const d = frame.contentDocument;
  $$("[data-c]", d).forEach((el) => {
    if (inControl(el)) { el.removeAttribute("contenteditable"); el.dataset.pop = "1"; }
    else el.setAttribute("contenteditable", "plaintext-only");
  });
  $$("[data-list] > *, [data-chips] > *", d).forEach((el) => el.setAttribute("contenteditable", "plaintext-only"));
}

function setupFrame() {
  const w = frame.contentWindow, d = frame.contentDocument;
  if (!d || !w.applySite) { toast("Страница загружается медленно — попробуйте обновить админку.", 6000); return; }
  frameReady = true;
  const st = d.createElement("style");
  st.textContent = EDIT_CSS;
  d.head.appendChild(st);
  const hint = d.createElement("div");
  hint.className = "vo7-hint";
  hint.textContent = "Кликните на текст, чтобы поправить, или на фото, чтобы заменить";
  d.body.appendChild(hint);
  setTimeout(() => hint.remove(), 6000);

  // кнопки «Заменить видео»
  $$(".mk-video", d).forEach((box) => {
    const v = $("video[data-vsrc]", box);
    if (!v || $(".vo7-vbtn", box)) return;
    const b = d.createElement("button");
    b.className = "vo7-vbtn";
    b.type = "button";
    b.textContent = "🎬 Заменить видео";
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); replaceMedia(v.dataset.vsrc); });
    box.appendChild(b);
  });

  // подсказка «Заменить фото» у курсора
  const ib = d.createElement("div");
  ib.className = "vo7-imgbtn";
  ib.textContent = "📷 Заменить фото";
  ib.hidden = true;
  d.body.appendChild(ib);
  d.addEventListener("mouseover", (e) => {
    const img = imgAt(e.target);
    if (!img) { ib.hidden = true; return; }
    const r = img.getBoundingClientRect();
    ib.style.left = `${r.left + w.scrollX + 12}px`;
    ib.style.top = `${r.top + w.scrollY + 12}px`;
    ib.hidden = false;
  });

  // клики: замена фото, окошко для текста в кнопках, без переходов по ссылкам
  d.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest(".vo7-pop, .vo7-vbtn")) return;
    const img = imgAt(t);
    if (img) { e.preventDefault(); e.stopPropagation(); replaceMedia(img.dataset.src); return; }
    const pop = t.closest("[data-pop]");
    if (pop) { e.preventDefault(); e.stopPropagation(); const tab = pop.closest("[data-mk]"); if (tab) tab.click(); openPop(pop); return; }
    if (t.closest("[contenteditable]")) {
      // текст внутри редактируемого блока — не даём сработать кнопкам сайта
      if (t.closest("a, [data-book], [data-msg]")) e.preventDefault();
      return;
    }
    if (t.closest("[data-mk], [data-sound], .burger, .mm__nav a")) {
      if (t.closest("a")) e.preventDefault();
      return; // вкладки мастер-классов и звук пусть работают
    }
    if (t.closest("a, [data-book], [data-msg], form button")) { e.preventDefault(); e.stopPropagation(); toast("В режиме редактирования кнопки и ссылки не открываются."); }
  }, true);

  // ввод текста
  d.addEventListener("input", (e) => {
    const t = e.target;
    const one = t.closest && t.closest("[data-c]");
    if (one) {
      const v = one.textContent;
      setPath(draft.site, one.dataset.c, v);
      $$(`[data-c="${one.dataset.c}"]`, d).forEach((x) => { if (x !== one) x.textContent = v; });
      updateDirty();
      return;
    }
    const list = t.closest && t.closest("[data-list], [data-chips]");
    if (list) {
      const path = list.dataset.list || list.dataset.chips;
      setPath(draft.site, path, [...list.children].map((x) => x.textContent.trim()).filter(Boolean));
      updateDirty();
    }
  });

  // Enter: в пунктах списка — новый пункт, в остальном тексте — закончить правку
  d.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!(t.getAttribute && t.getAttribute("contenteditable"))) return;
    const list = t.parentElement && (t.parentElement.dataset.list || t.parentElement.dataset.chips) ? t.parentElement : null;
    if (e.key === "Enter") {
      e.preventDefault();
      if (list) {
        const n = d.createElement(t.tagName);
        n.setAttribute("contenteditable", "plaintext-only");
        t.after(n);
        n.focus();
      } else t.blur();
    }
    if (e.key === "Backspace" && list && !t.textContent && list.children.length > 1) {
      e.preventDefault();
      const prev = t.previousElementSibling || t.nextElementSibling;
      t.remove();
      prev.focus();
      setPath(draft.site, list.dataset.list || list.dataset.chips, [...list.children].map((x) => x.textContent.trim()).filter(Boolean));
      updateDirty();
    }
  });
  d.addEventListener("focusout", (e) => {
    const list = e.target.parentElement;
    if (list && (list.dataset.list || list.dataset.chips) && !e.target.textContent.trim() && list.children.length > 1) e.target.remove();
  });

  applyToFrame();
}

/* Окошко для текста внутри кнопок/ссылок */
function openPop(el) {
  const d = frame.contentDocument, w = frame.contentWindow;
  $$(".vo7-pop", d).forEach((p) => p.remove());
  const pop = d.createElement("form");
  pop.className = "vo7-pop";
  const r = el.getBoundingClientRect();
  pop.style.left = `${Math.max(8, Math.min(r.left + w.scrollX, w.scrollX + w.innerWidth - 356))}px`;
  pop.style.top = `${r.bottom + w.scrollY + 8}px`;
  pop.innerHTML = `<input><button>OK</button>`;
  const inp = $("input", pop);
  inp.value = el.textContent;
  d.body.appendChild(pop);
  inp.focus();
  inp.select();
  const save = () => {
    setPath(draft.site, el.dataset.c, inp.value);
    $$(`[data-c="${el.dataset.c}"]`, d).forEach((x) => (x.textContent = inp.value));
    pop.remove();
    updateDirty();
  };
  pop.addEventListener("submit", (e) => { e.preventDefault(); save(); });
  inp.addEventListener("keydown", (e) => { if (e.key === "Escape") pop.remove(); });
  setTimeout(() => d.addEventListener("mousedown", function off(ev) {
    if (!pop.contains(ev.target)) { save(); d.removeEventListener("mousedown", off); }
  }), 0);
}

/* =========================================================
   Товары
   ========================================================= */
let filter = "all";
let query = "";
$("#filters").innerHTML = [["all", "Все"], ...Object.entries(CATS)].map(([k, v]) => `<button data-f="${k}" class="${k === "all" ? "is-active" : ""}">${v}</button>`).join("");
$("#filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  filter = b.dataset.f;
  $$("[data-f]").forEach((x) => x.classList.toggle("is-active", x === b));
  renderShop();
});
$("#search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderShop(); });

const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (n) => (n ? `${Number(n).toLocaleString("ru-RU")} ₽` : "по запросу");

function renderShop() {
  const g = $("#pgrid");
  const list = draft.products.filter((p) => (filter === "all" || p.category === filter) && (!query || String(p.name).toLowerCase().includes(query)));
  g.innerHTML = list.map((p) => `
    <div class="pcard${p.visible === false ? " is-hidden" : ""}" draggable="true" data-id="${esc(p.id)}">
      <div class="pcard__img">${p.images && p.images[0] ? `<img src="${esc(show(p.images[0]))}" alt="" loading="lazy">` : ""}</div>
      ${p.badge ? `<span class="pcard__tag">${esc(p.badge)}</span>` : p.visible === false ? `<span class="pcard__tag">Скрыт</span>` : ""}
      <span class="pcard__count">📷 ${(p.images || []).length}</span>
      <div class="pcard__body">
        <div class="pcard__name">${esc(p.name || "Без названия")}</div>
        <div class="pcard__meta"><span>${esc(CATS[p.category] || "")}</span><b>${money(p.price)}</b></div>
      </div>
    </div>`).join("") || `<p class="muted">Ничего не найдено</p>`;
}

/* перетаскивание карточек — порядок на сайте */
let dragId = null;
$("#pgrid").addEventListener("dragstart", (e) => { const c = e.target.closest(".pcard"); if (!c) return; dragId = c.dataset.id; c.classList.add("is-drag"); });
$("#pgrid").addEventListener("dragend", () => { dragId = null; $$(".pcard").forEach((c) => c.classList.remove("is-drag", "is-over")); });
$("#pgrid").addEventListener("dragover", (e) => {
  const c = e.target.closest(".pcard");
  if (!dragId || !c) return;
  e.preventDefault();
  $$(".pcard").forEach((x) => x.classList.toggle("is-over", x === c && x.dataset.id !== dragId));
});
$("#pgrid").addEventListener("drop", (e) => {
  const c = e.target.closest(".pcard");
  if (!dragId || !c || c.dataset.id === dragId) return;
  e.preventDefault();
  const arr = draft.products;
  const from = arr.findIndex((p) => String(p.id) === dragId);
  const [item] = arr.splice(from, 1);
  const to = arr.findIndex((p) => String(p.id) === c.dataset.id);
  arr.splice(to, 0, item);
  renderShop();
  updateDirty();
});
$("#pgrid").addEventListener("click", (e) => { const c = e.target.closest(".pcard"); if (c) openProduct(c.dataset.id); });

$("#add-product").addEventListener("click", () => {
  const p = { id: `p-${Date.now().toString(36)}`, category: filter === "all" ? "interior" : filter, name: "Новый товар", price: null, images: [], specs: "Ручная работа", text: "", badge: "", visible: true };
  draft.products.unshift(p);
  renderShop();
  updateDirty();
  openProduct(p.id);
});

/* ---------- Окно товара ---------- */
const pm = $("#pmodal");
let cur = null;
let curImg = 0;
$("#pm-category").innerHTML = Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");

function openProduct(id) {
  cur = draft.products.find((p) => String(p.id) === String(id));
  if (!cur) return;
  cur.images = cur.images || [];
  curImg = 0;
  $("#pm-title").textContent = cur.name || "Товар";
  $("#pm-name").value = cur.name || "";
  $("#pm-category").value = cur.category || "interior";
  $("#pm-price").value = cur.price ?? "";
  $("#pm-badge").value = cur.badge || "";
  $("#pm-specs").value = lines(cur.specs).join("\n");
  $("#pm-text").value = lines(cur.text).join("\n");
  $("#pm-visible").checked = cur.visible !== false;
  renderPhotos();
  pm.hidden = false;
}
function closeProduct() {
  pm.hidden = true;
  cur = null;
  renderShop();
}
$$("[data-close]", pm).forEach((b) => b.addEventListener("click", closeProduct));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pm.hidden) closeProduct(); });

const bind = (sel, key, conv = (v) => v) => $(sel).addEventListener("input", (e) => {
  if (!cur) return;
  cur[key] = conv(e.target.type === "checkbox" ? e.target.checked : e.target.value);
  if (key === "name") $("#pm-title").textContent = cur.name || "Товар";
  updateDirty();
});
bind("#pm-name", "name");
bind("#pm-category", "category");
bind("#pm-price", "price", (v) => (v === "" ? null : Math.max(0, Math.round(Number(v)))));
bind("#pm-badge", "badge");
bind("#pm-specs", "specs");
bind("#pm-text", "text");
bind("#pm-visible", "visible");
$("#pm-category").addEventListener("change", (e) => { if (cur) { cur.category = e.target.value; updateDirty(); } });
$("#pm-badge").addEventListener("change", (e) => { if (cur) { cur.badge = e.target.value; updateDirty(); } });

function renderPhotos() {
  const imgs = cur.images;
  curImg = Math.min(curImg, Math.max(0, imgs.length - 1));
  $("#pm-main").src = imgs[curImg] ? show(imgs[curImg]) : "";
  $("#pm-main").hidden = !imgs.length;
  $("#pm-empty").hidden = !!imgs.length;
  $("#pm-thumbs").innerHTML = imgs.map((src, i) => `
    <div class="thumb${i === curImg ? " is-active" : ""}" draggable="true" data-i="${i}">
      <img src="${esc(show(src))}" alt="">
      ${i === 0 ? `<span class="thumb__first">Обложка</span>` : ""}
      <button class="thumb__del" data-del="${i}" title="Удалить фото">✕</button>
    </div>`).join("");
}
$("#pm-thumbs").addEventListener("click", (e) => {
  const del = e.target.closest("[data-del]");
  if (del) {
    if (!confirm("Удалить это фото у товара?")) return;
    cur.images.splice(+del.dataset.del, 1);
    renderPhotos();
    updateDirty();
    return;
  }
  const t = e.target.closest(".thumb");
  if (t) { curImg = +t.dataset.i; renderPhotos(); }
});
let dragI = null;
$("#pm-thumbs").addEventListener("dragstart", (e) => { const t = e.target.closest(".thumb"); if (t) dragI = +t.dataset.i; });
$("#pm-thumbs").addEventListener("dragover", (e) => {
  const t = e.target.closest(".thumb");
  if (dragI === null || !t) return;
  e.preventDefault();
  $$(".thumb").forEach((x) => x.classList.toggle("is-over", x === t));
});
$("#pm-thumbs").addEventListener("drop", (e) => {
  const t = e.target.closest(".thumb");
  if (dragI === null || !t) return;
  e.preventDefault();
  const to = +t.dataset.i;
  const [m] = cur.images.splice(dragI, 1);
  cur.images.splice(to, 0, m);
  curImg = to;
  dragI = null;
  renderPhotos();
  updateDirty();
});
$("#pm-thumbs").addEventListener("dragend", () => { dragI = null; });

async function addPhotos(files) {
  const imgs = files.filter((f) => f.type.startsWith("image/"));
  if (!imgs.length || !cur) return;
  const target = cur;
  toast(`Сжимаем фото: ${imgs.length} шт…`, 2500);
  for (const f of imgs) {
    try { target.images.push(await addImage(f)); } catch (e) { toast(`Не получилось открыть файл ${f.name}`); }
  }
  if (cur === target) { curImg = target.images.length - 1; renderPhotos(); }
  updateDirty();
}
$("#pm-files").addEventListener("change", (e) => { const files = [...e.target.files]; e.target.value = ""; addPhotos(files); });
const drop = $("#pm-drop");
["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); drop.classList.add("is-over"); } }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("is-over")));
drop.addEventListener("drop", (e) => { e.preventDefault(); addPhotos([...e.dataTransfer.files]); });

$("#pm-del").addEventListener("click", () => {
  if (!cur || !confirm(`Удалить товар «${cur.name}»? Его можно будет вернуть, только если не нажимать «Опубликовать».`)) return;
  draft.products = draft.products.filter((p) => p !== cur);
  closeProduct();
  updateDirty();
});
$("#pm-dup").addEventListener("click", () => {
  if (!cur) return;
  const copy = { ...clone(cur), id: `p-${Date.now().toString(36)}`, name: `${cur.name} (копия)` };
  draft.products.splice(draft.products.indexOf(cur) + 1, 0, copy);
  updateDirty();
  openProduct(copy.id);
});

/* =========================================================
   Публикация
   ========================================================= */
$("#publish").addEventListener("click", async () => {
  const bad = draft.products.filter((p) => p.visible !== false && (!p.name || !(p.images || []).length));
  if (bad.length && !confirm(`У ${bad.length} товар(ов) нет названия или фото — они не будут видны на сайте. Всё равно опубликовать?`)) return;
  const btn = $("#publish");
  btn.disabled = true;
  btn.textContent = "Публикуем…";
  try {
    // загружаем только те новые файлы, которые реально используются
    const used = JSON.stringify(draft);
    const files = [];
    for (const [path, f] of pending) if (used.includes(path)) files.push({ path, blob: f.blob });
    if (JSON.stringify(base.site) !== JSON.stringify(draft.site)) files.push({ path: "content/site.json", text: JSON.stringify(draft.site, null, 2) + "\n" });
    if (JSON.stringify(base.products) !== JSON.stringify(draft.products)) files.push({ path: "content/products.json", text: JSON.stringify({ products: draft.products }, null, 2) + "\n" });
    if (files.length) await commitFiles(files, "Админка: обновление контента сайта");
    base = clone(draft);
    pending.clear();
    updateDirty();
    toast("Опубликовано! Сайт обновится через 1–2 минуты.", 7000);
  } catch (e) {
    updateDirty();
    toast(e.status === 401 ? "Ключ доступа больше не действует — выйдите и войдите с новым ключом." : "Не получилось опубликовать. Проверьте интернет и нажмите «Опубликовать» ещё раз.", 9000);
  }
  btn.textContent = "Опубликовать";
});

boot();
