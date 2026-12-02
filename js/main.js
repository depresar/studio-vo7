/* =========================================================
   Studio VO7 — скрипты
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rub = (n) => `${Number(n).toLocaleString("ru-RU")} ₽`;

/* =========================================================
   Контент из админки: content/site.json (тексты) и content/products.json (товары).
   Загружаем свежие версии при каждом открытии страницы.
   ========================================================= */
const C = { rakoviny: "Раковины", posuda: "Посуда", interior: "Интерьерная керамика" };
let SITE = {};
let P = [];
let CONTACTS = { email: "140033olga@mail.ru", phone: "+7 926 231-53-88", phoneLink: "tel:+79262315388" };
const priceText = (p) => (p.price ? rub(p.price) : "Цена по запросу");
const byId = (id) => P.find((p) => String(p.id) === String(id));
const telLink = (phone) => { let d = String(phone).replace(/\D/g, ""); if (d[0] === "8") d = "7" + d.slice(1); return `tel:+${d}`; };
const lines = (v) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((s) => String(s).trim()).filter(Boolean);
const getPath = (obj, path) => path.split(".").reduce((v, k) => (v == null ? v : v[k]), obj);

async function loadJSON(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(`${url}?t=${Date.now()}`, { cache: "no-store", signal: ctrl.signal });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

/* Подставляет тексты, фото и ссылки из site.json в размеченные элементы страницы */
function applySite(site) {
  const val = (p) => getPath(site, p);
  $$("[data-c]").forEach((el) => { const v = val(el.dataset.c); if (v != null) el.textContent = v; });
  $$("[data-src]").forEach((el) => { const v = val(el.dataset.src); if (v) el.src = v; });
  $$("[data-poster]").forEach((el) => { const v = val(el.dataset.poster); if (v) el.poster = v; });
  $$("[data-vsrc]").forEach((el) => { const v = val(el.dataset.vsrc); if (v && el.getAttribute("src") !== v) el.src = v; });
  $$("[data-href]").forEach((el) => { const v = val(el.dataset.href); if (v) el.href = v; });
  $$("[data-list]").forEach((el) => { const v = val(el.dataset.list); if (Array.isArray(v)) el.innerHTML = v.map((x) => `<li>${esc(x)}</li>`).join(""); });
  $$("[data-chips]").forEach((el) => { const v = val(el.dataset.chips); if (Array.isArray(v)) el.innerHTML = v.map((x) => `<span>${esc(x)}</span>`).join(""); });
  const c = site.contacts || {};
  if (c.phone) {
    CONTACTS.phone = c.phone;
    CONTACTS.phoneLink = telLink(c.phone);
    $$("[data-tel]").forEach((el) => (el.href = CONTACTS.phoneLink));
  }
  if (c.email) {
    CONTACTS.email = c.email;
    $$("[data-mailto]").forEach((el) => (el.href = `mailto:${c.email}`));
  }
}

(async () => {
  const [site, prods] = await Promise.all([loadJSON("content/site.json"), loadJSON("content/products.json")]);
  if (site) { SITE = site; applySite(site); }
  P = (prods && Array.isArray(prods.products) ? prods.products : []).filter((p) => p && p.name && p.visible !== false && Array.isArray(p.images) && p.images.length);
  start();
})();

function start() {
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${CONTACTS.email}`;

/* ---------- Шапка: становится светлой при прокрутке ---------- */
const header = $(".header");
const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 40);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* ---------- Мобильное меню ---------- */
const burger = $(".burger");
const closeMenu = () => { document.body.classList.remove("menu-open"); burger?.setAttribute("aria-expanded", false); };
burger?.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", open);
});
$$(".mobile-menu a, .mobile-menu button").forEach((a) => a.addEventListener("click", closeMenu));

/* ---------- Появление блоков при прокрутке ---------- */
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
}), { threshold: 0.12 });
$$(".reveal").forEach((el) => io.observe(el));

/* ---------- Видео: играют, только когда видны ---------- */
const vio = new IntersectionObserver((entries) => entries.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting && v.offsetParent) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
}), { threshold: 0.3 });
$$("video[data-autoplay]").forEach((v) => vio.observe(v));

/* ---------- Мастер-классы: вкладки ---------- */
$$("[data-mk]").forEach((tab) => tab.addEventListener("click", () => {
  const n = tab.dataset.mk;
  $$("[data-mk]").forEach((t) => t.classList.toggle("is-active", t === tab));
  $$("[data-mk-panel]").forEach((p) => {
    const on = p.dataset.mkPanel === n;
    p.classList.toggle("is-on", on);
    const v = $("video", p);
    if (v) on ? (v.preload = "auto", v.play().catch(() => {})) : v.pause();
  });
  setSound(null); // при смене вкладки звук выключается
}));

/* ---------- Звук в видео мастер-классов (по умолчанию без звука) ---------- */
function setSound(btn) {
  $$("[data-sound]").forEach((b) => {
    const on = b === btn;
    const v = b.parentElement.querySelector("video");
    v.muted = !on;
    if (on) v.play().catch(() => {});
    $("[data-on]", b).hidden = !on;
    $("[data-off]", b).hidden = on;
    b.setAttribute("aria-label", on ? "Выключить звук" : "Включить звук");
  });
}
$$("[data-sound]").forEach((b) => b.addEventListener("click", () => {
  const v = b.parentElement.querySelector("video");
  setSound(v.muted ? b : null);
}));

/* =========================================================
   Формы: модальные окна, маска телефона, отправка на почту
   ========================================================= */
let lastFocus = null;
function openModal(m) {
  lastFocus = document.activeElement;
  $(".form", m).hidden = false;
  $(".done", m).hidden = true;
  m.classList.add("is-open");
  document.body.style.overflow = "hidden";
  $(".modal__box", m).scrollTop = 0;
  if (matchMedia("(hover: hover)").matches) setTimeout(() => $("input[name=name]", m)?.focus({ preventScroll: true }), 50);
}
function closeModal(m) {
  m.classList.remove("is-open");
  document.body.style.overflow = "";
  lastFocus?.focus?.({ preventScroll: true });
}
$$(".modal").forEach((m) => $$("[data-close]", m).forEach((el) => el.addEventListener("click", () => closeModal(m))));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $$(".modal.is-open").forEach(closeModal);
});

/* Маска телефона +7 (999) 999-99-99; первая «8» или «7» считается кодом страны */
$$("[data-phone]").forEach((phone) => {
  const digits = () => phone.value.replace(/\D/g, "");
  phone.addEventListener("beforeinput", (e) => {
    if (e.data && /^[78]$/.test(e.data) && digits() === "7") e.preventDefault();
  });
  phone.addEventListener("input", () => {
    let d = digits().replace(/^8/, "7");
    if (d.length > 11 && /^7[78]/.test(d)) d = "7" + d.slice(2);
    if (d && d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    phone.value = !d ? "" : "+7" + (p[0] ? ` (${p[0]}` : "") + (p[1] ? `) ${p[1]}` : "") + (p[2] ? `-${p[2]}` : "") + (p[3] ? `-${p[3]}` : "");
  });
  phone.addEventListener("focus", () => { if (!phone.value) phone.value = "+7"; });
  phone.addEventListener("blur", () => { if (phone.value === "+7") phone.value = ""; });
});

function validate(form) {
  const name = form.elements.name, phone = form.elements.phone;
  const nameOk = name.value.trim().length >= 2;
  const phoneOk = phone.value.replace(/\D/g, "").length === 11;
  name.closest(".field").classList.toggle("is-error", !nameOk);
  phone.closest(".field").classList.toggle("is-error", !phoneOk);
  (!nameOk ? name : !phoneOk ? phone : null)?.focus();
  return nameOk && phoneOk;
}
$$(".form input").forEach((i) => i.addEventListener("input", () => i.closest(".field")?.classList.remove("is-error")));

/* Отправка письма. Если сервис недоступен — предлагаем позвонить или написать письмо самим. */
async function sendMail(form, subject, lines) {
  const btn = $("[type=submit]", form);
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = "Отправляем…";
  const body = Object.fromEntries(lines.filter(([, v]) => v).map(([k, v]) => [k, v]));
  const box = form.closest(".modal");
  const done = $(".done", box);
  try {
    const r = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ ...body, _subject: subject, _template: "table", _captcha: "false" }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === "false") throw new Error(j.message || "send failed");
    $("[data-done-title]", done).textContent = "Спасибо! Заявка отправлена";
    $("[data-done-text]", done).textContent = "Ольга получит её на почту и свяжется с вами в ближайшее время.";
  } catch (e) {
    const text = lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
    const mailto = `mailto:${CONTACTS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    $("[data-done-title]", done).textContent = "Не получилось отправить";
    $("[data-done-text]", done).innerHTML =
      `Пожалуйста, позвоните Ольге: <a href="${CONTACTS.phoneLink}"><b>${CONTACTS.phone}</b></a> — или <a href="${mailto}"><b>отправьте письмо</b></a> на ${CONTACTS.email}, текст заявки уже будет в нём.`;
  }
  btn.disabled = false;
  btn.innerHTML = label;
  form.hidden = true;
  done.hidden = false;
  form.reset();
}

/* ---------- Форма «Написать Ольге» / «Заказать» ---------- */
const msg = $("#msg");
if (msg) {
  const form = $(".form", msg);
  const open = (title, product) => {
    $("[data-msg-title]", msg).textContent = title;
    form.elements.product.value = product || "";
    $("[data-msg-text]", msg).placeholder = product ? "Вопросы по изделию, доставка, удобное время для звонка" : "Ваш вопрос или пожелания";
    openModal(msg);
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-msg]");
    if (b) { e.preventDefault(); open(b.dataset.msg, b.dataset.product); }
  });
  window.openOrder = (p) => open(`Заказать «${p.name.replace(/[«»]/g, "")}»`, `${p.name} — ${priceText(p)}`);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    const f = form.elements;
    const product = f.product.value;
    sendMail(form, product ? `Заказ с сайта: ${product}` : "Сообщение с сайта Studio VO7", [
      ["Изделие", product],
      ["Имя", f.name.value.trim()],
      ["Телефон", f.phone.value],
      ["E-mail", f.email.value.trim()],
      ["Сообщение", f.message.value.trim()],
    ]);
  });
}

/* ---------- Форма записи на мастер-класс ---------- */
const bk = $("#bk");
if (bk) {
  const form = $(".form", bk);
  // Названия и цены берутся из админки (content/site.json → mk.classes), здесь — запасные значения
  const fromSite = (key) => ((SITE.mk && SITE.mk.classes) || []).find((c) => c.key === key) || {};
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : d);
  const F = fromSite("first"), U = fromSite("full"), E = fromSite("event");
  const MK = {
    first: { name: F.title || "Первое знакомство", min: 1, max: 6, price: () => num(F.price_number, 4000), hint: "до 6 человек", comment: "Что хотите слепить, удобное время" },
    full:  { name: U.title || "Полное погружение", min: 2, max: 3, price: (f) => (f === "solo" ? num(U.price_solo_number, 8000) : num(U.price_number, 5500)), hint: "в группе 2–3 человека", comment: "Ваша идея: ваза, светильник… Удобное время" },
    event: { name: E.title || "Ваше мероприятие", min: 2, max: 30, price: () => num(E.price_number, 0), hint: "примерное число гостей", comment: "Повод, пожелания, удобная дата и время" },
  };
  // подписи в форме: названия мастер-классов и цены форматов
  $$('input[name="mk"]', bk).forEach((r) => { const s = r.nextElementSibling; if (s && MK[r.value]) s.textContent = MK[r.value].name; });
  const fmt = $$('input[name="format"]', bk);
  if (fmt[0]) fmt[0].nextElementSibling.textContent = `В группе · ${rub(MK.full.price("group"))}`;
  if (fmt[1]) fmt[1].nextElementSibling.textContent = `Индивидуально · ${rub(MK.full.price("solo"))}`;
  const out = $("[data-bk-people]", bk);
  const minus = $('[data-step="-1"]', bk), plus = $('[data-step="1"]', bk);
  let people = 1;
  const state = () => {
    const key = form.elements.mk.value;
    const format = key === "full" ? form.elements.format.value : "";
    const solo = format === "solo";
    return { key, format, m: MK[key], min: solo ? 1 : MK[key].min, max: solo ? 1 : MK[key].max };
  };
  const update = () => {
    const { key, format, m, min, max } = state();
    people = Math.min(max, Math.max(min, people));
    out.textContent = people;
    minus.disabled = people <= min;
    plus.disabled = people >= max;
    $("[data-bk-format]", bk).hidden = key !== "full";
    $("[data-bk-title]", bk).textContent = m.name;
    $("[data-bk-people-label]", bk).textContent = key === "event" ? "Сколько гостей" : "Сколько человек";
    $("[data-bk-hint]", bk).textContent = format === "solo" ? "индивидуальное занятие" : m.hint;
    $("[data-bk-comment]", bk).placeholder = m.comment;
    const price = m.price(format);
    $("[data-bk-total]", bk).textContent = price ? (people > 1 ? `${rub(price)} × ${people} = ${rub(price * people)}` : rub(price)) : "рассчитаем индивидуально";
  };
  $$("[data-step]", bk).forEach((b) => b.addEventListener("click", () => { people += +b.dataset.step; update(); }));
  form.addEventListener("change", update);
  const t = new Date();
  $("[data-bk-date]", bk).min = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  $$("[data-book]").forEach((b) => b.addEventListener("click", () => {
    form.reset();
    form.elements.mk.value = b.dataset.book;
    people = MK[b.dataset.book].min;
    update();
    openModal(bk);
  }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    const { m, format, key } = state();
    const f = form.elements;
    const price = m.price(format);
    sendMail(form, `Запись на мастер-класс: ${m.name}`, [
      ["Мастер-класс", m.name + (format ? (format === "solo" ? " (индивидуально)" : " (в группе)") : "")],
      [key === "event" ? "Гостей" : "Человек", String(people)],
      ["Дата", f.date.value ? f.date.value.split("-").reverse().join(".") : "подобрать вместе"],
      ["Имя", f.name.value.trim()],
      ["Телефон", f.phone.value],
      ["E-mail", f.email.value.trim()],
      ["Комментарий", f.comment.value.trim()],
      ["Стоимость", price ? rub(price * people) : "рассчитать индивидуально"],
    ]);
    people = 1;
  });
  update();
}

/* =========================================================
   Каталог
   ========================================================= */
const cardHTML = (p) => `
  <a class="card" href="product.html?id=${p.id}">
    <div class="card__img">
      ${p.badge ? `<span class="card__badge">${esc(p.badge)}</span>` : ""}
      <img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy">
      ${p.images[1] ? `<img src="${esc(p.images[1])}" alt="" loading="lazy">` : ""}
    </div>
    <div class="card__name">${esc(p.name)}</div>
    <div class="card__specs">${lines(p.specs).map(esc).join("<br>")}</div>
    <div class="card__price">${priceText(p)}</div>
  </a>`;

const grid = $("[data-catalog]");
if (grid) {
  const filters = $("[data-filters]");
  let cat = new URLSearchParams(location.search).get("cat") || "all";
  if (cat !== "all" && !C[cat]) cat = "all";
  filters.innerHTML = [["all", "Все"], ...Object.entries(C)].map(([k, v]) => `<button class="filter" data-cat="${k}">${v}</button>`).join("");
  const render = () => {
    $$(".filter", filters).forEach((f) => f.classList.toggle("is-active", f.dataset.cat === cat));
    const list = cat === "all" ? P : P.filter((p) => p.category === cat);
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : `<p class="empty">Здесь пока пусто</p>`;
  };
  filters.addEventListener("click", (e) => {
    const f = e.target.closest(".filter");
    if (!f) return;
    cat = f.dataset.cat;
    const url = new URL(location);
    cat === "all" ? url.searchParams.delete("cat") : url.searchParams.set("cat", cat);
    history.replaceState(null, "", url);
    render();
  });
  render();
}

/* =========================================================
   Страница товара: галерея + полноэкранный просмотр
   ========================================================= */
const pp = $("[data-product-page]");
if (pp) {
  const p = byId(new URLSearchParams(location.search).get("id")) || P[0];
  document.title = `${p.name} — Studio VO7`;
  $("[data-back]").href = `catalog.html?cat=${p.category}`;
  $("[data-p-cat]").textContent = C[p.category];
  $("[data-p-name]").textContent = p.name;
  $("[data-p-price]").innerHTML = priceText(p) + (p.badge ? `<small>${esc(p.badge)}</small>` : "");
  $("[data-p-specs]").innerHTML = lines(p.specs).map((s) => `<li>${esc(s)}</li>`).join("");
  $("[data-p-text]").innerHTML = lines(p.text).map((s) => `<p>${esc(s)}</p>`).join("");
  $("[data-p-order]").addEventListener("click", () => window.openOrder?.(p));
  $("[data-p-more]").innerHTML = P.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3).map(cardHTML).join("");

  const imgs = p.images;
  let i = 0;
  const main = $("[data-g-img]");
  const thumbs = $("[data-g-thumbs]");
  thumbs.innerHTML = imgs.map((src, n) => `<button class="thumb" data-n="${n}" aria-label="Фото ${n + 1}"><img src="${src}" alt="" loading="lazy"></button>`).join("");
  const lb = $(".lightbox");
  const lbImg = $("img", lb);
  const show = (n) => {
    i = (n + imgs.length) % imgs.length;
    main.style.opacity = 0;
    setTimeout(() => { main.src = imgs[i]; main.alt = `${p.name} — фото ${i + 1}`; main.style.opacity = 1; }, 120);
    lbImg.src = imgs[i];
    $("[data-g-count]").textContent = `${i + 1} / ${imgs.length}`;
    $("[data-lb-count]").textContent = `${i + 1} / ${imgs.length}`;
    $$(".thumb", thumbs).forEach((t) => t.classList.toggle("is-active", +t.dataset.n === i));
  };
  const one = imgs.length < 2;
  $$("[data-g-prev], [data-g-next], [data-g-count], [data-lb-prev], [data-lb-next]").forEach((el) => (el.hidden = one));
  if (one) thumbs.hidden = true;
  $("[data-g-prev]").addEventListener("click", (e) => { e.stopPropagation(); show(i - 1); });
  $("[data-g-next]").addEventListener("click", (e) => { e.stopPropagation(); show(i + 1); });
  thumbs.addEventListener("click", (e) => { const t = e.target.closest(".thumb"); if (t) show(+t.dataset.n); });

  // Полноэкранный просмотр: клик по большому фото
  const openLb = () => { lb.classList.add("is-open"); document.body.style.overflow = "hidden"; };
  const closeLb = () => { lb.classList.remove("is-open"); document.body.style.overflow = ""; };
  $("[data-g-main]").addEventListener("click", openLb);
  $("[data-lb-close]").addEventListener("click", closeLb);
  $("[data-lb-prev]").addEventListener("click", () => show(i - 1));
  $("[data-lb-next]").addEventListener("click", () => show(i + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  lbImg.addEventListener("click", () => show(i + 1));
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") show(i - 1);
    if (e.key === "ArrowRight") show(i + 1);
  });
  // Свайп пальцем на телефоне (и на большом фото, и в полноэкранном режиме)
  [$("[data-g-main]"), lb].forEach((el) => {
    let x0 = null;
    el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { show(dx < 0 ? i + 1 : i - 1); el._swiped = true; setTimeout(() => (el._swiped = false), 50); }
      x0 = null;
    });
  });
  show(0);
}

/* ---------- Прелоадер: логотип + линия загрузки ---------- */
(() => {
  const pre = $(".preloader");
  if (!pre) return;
  const finish = () => {
    if (pre.classList.contains("is-done")) return;
    pre.classList.add("is-done");
    setTimeout(() => { pre.classList.add("is-hidden"); document.documentElement.classList.add("is-loaded"); }, 300);
  };
  const t0 = performance.now();
  const ready = () => setTimeout(finish, Math.max(0, 700 - (performance.now() - t0)));
  document.readyState === "complete" ? ready() : window.addEventListener("load", ready);
  setTimeout(finish, 3500);
})();

/* ---------- Круглый логотип: крутится от прокрутки (+ медленно сам по себе) ---------- */
(() => {
  const img = $(".badge__in img");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let idle = 0, last = performance.now();
  const tick = (now) => {
    idle += (now - last) * 0.006; // ~6° в секунду, когда страницу не листают
    last = now;
    img.style.setProperty("--spin", `${window.scrollY * 0.35 + idle}deg`);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
}
