/* ===== Контакты — меняются в одном месте ===== */
const CONTACTS = {
  telegram: "https://t.me/+79262315388",
  whatsapp: "https://wa.me/79262315388",
};
const waLink = (text) => `${CONTACTS.whatsapp}?text=${encodeURIComponent(text)}`;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const P = window.PRODUCTS || [];
const C = window.CATEGORIES || {};
const price = (p) => (p.price ? `${p.price.toLocaleString("ru-RU")} ₽` : "Цена по запросу");
const byId = (id) => P.find((p) => p.id === id);

/* ---------- Мобильное меню ---------- */
const burger = $(".burger");
burger?.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", open);
});
$$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => document.body.classList.remove("menu-open")));

/* ---------- Карточка товара (HTML) ---------- */
const cardHTML = (p) => `
  <button class="card" data-product="${p.id}">
    <div class="card__img">
      <img src="${p.image}" alt="${esc(p.name)}" loading="lazy">
      ${p.badge ? `<span class="card__badge">${esc(p.badge)}</span>` : ""}
    </div>
    <div class="card__name">${esc(p.name)}</div>
    <div class="card__price">${price(p)}</div>
  </button>`;

/* ---------- Модалка товара ---------- */
const modal = $(".modal");
function openProduct(p) {
  if (!modal || !p) return;
  $(".modal__img img", modal).src = p.image;
  $(".modal__img img", modal).alt = p.name;
  $("[data-m-cat]", modal).textContent = C[p.category] || "";
  $("[data-m-name]", modal).textContent = p.name;
  $("[data-m-price]", modal).textContent = price(p);
  $(".modal__specs", modal).innerHTML = (p.specs || []).map((l) => `<li>${esc(l)}</li>`).join("");
  $(".modal__desc", modal).innerHTML = (p.text || []).map((l) => `<p>${esc(l)}</p>`).join("");
  $("[data-wa]", modal).href = waLink(`Здравствуйте! Хочу заказать «${p.name.replace(/[«»]/g, "")}».`);
  $("[data-tg]", modal).href = CONTACTS.telegram;
  $(".modal__body", modal).scrollTop = 0;
  modal.classList.add("is-open");
  document.body.style.overflow = "hidden";
  $(".modal__close", modal).focus();
}
function closeProduct() {
  modal?.classList.remove("is-open");
  document.body.style.overflow = "";
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-product]");
  if (el) openProduct(byId(el.dataset.product));
  if (e.target.closest("[data-close]")) closeProduct();
});
document.addEventListener("keydown", (e) => e.key === "Escape" && closeProduct());

/* ---------- Слайдер товаров на главной ---------- */
const slider = $("[data-slider]");
if (slider) {
  const track = $("[data-track]", slider);
  const bar = $(".progress i", slider);
  const tabs = $("[data-slider-tabs]");
  let cat = "all";
  const cats = [["all", "Все"], ...Object.entries(C)];
  tabs.innerHTML = cats.map(([k, v]) => `<button class="tab" data-cat="${k}">${v}</button>`).join("");
  const render = () => {
    $$(".tab", tabs).forEach((t) => t.classList.toggle("is-active", t.dataset.cat === cat));
    // сначала товары в наличии
    const list = (cat === "all" ? P : P.filter((p) => p.category === cat)).slice().sort((a, b) => !!a.badge - !!b.badge);
    track.innerHTML = list.map(cardHTML).join("");
    track.scrollLeft = 0;
    update();
  };
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const w = track.clientWidth / track.scrollWidth;
    bar.style.width = `${Math.min(1, w) * 100}%`;
    bar.style.left = `${max > 0 ? (track.scrollLeft / max) * (1 - w) * 100 : 0}%`;
  };
  const step = () => ($(".card", track)?.offsetWidth || 300) + 10;
  $("[data-prev]", slider).addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  $("[data-next]", slider).addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  tabs.addEventListener("click", (e) => {
    const t = e.target.closest(".tab");
    if (t) { cat = t.dataset.cat; render(); }
  });
  render();
}

/* ---------- Витрина раковин ---------- */
const spot = $("[data-spot]");
if (spot) {
  const list = P.filter((p) => p.category === "rakoviny");
  let i = 0;
  const show = () => {
    const p = list[i];
    const img = $("[data-spot-img]", spot);
    img.style.opacity = 0;
    setTimeout(() => { img.src = p.image; img.alt = p.name; img.style.opacity = 1; }, 150);
    $("[data-spot-name]", spot).textContent = p.name;
    $("[data-spot-meta]", spot).textContent = (p.specs || []).filter((s) => !/ручная работа/i.test(s)).join(" · ");
    $("[data-spot-price]", spot).textContent = price(p) + (p.badge ? ` · ${p.badge.toLowerCase()}` : "");
    $("[data-spot-count]", spot).textContent = `${i + 1} / ${list.length}`;
    $("[data-spot-more]", spot).dataset.product = p.id;
  };
  $("[data-spot-prev]", spot).addEventListener("click", () => { i = (i - 1 + list.length) % list.length; show(); });
  $("[data-spot-next]", spot).addEventListener("click", () => { i = (i + 1) % list.length; show(); });
  if (list.length) show();
}

/* ---------- Мастер-классы: вкладки + видео ---------- */
const mk = $("#mk");
if (mk) {
  const media = $$("[data-mk-media]", mk);
  const play = () => media.forEach((m) => {
    if (m.tagName !== "VIDEO") return;
    if (m.classList.contains("is-on") && mkVisible) { m.preload = "auto"; m.play().catch(() => {}); } else m.pause();
  });
  let mkVisible = false;
  new IntersectionObserver(([e]) => { mkVisible = e.isIntersecting; play(); }, { threshold: 0.25 }).observe(mk);
  $$("[data-mk]", mk).forEach((tab) =>
    tab.addEventListener("click", () => {
      const n = tab.dataset.mk;
      $$("[data-mk]", mk).forEach((t) => t.classList.toggle("is-active", t === tab));
      $$("[data-mk-panel]", mk).forEach((p) => p.classList.toggle("is-on", p.dataset.mkPanel === n));
      media.forEach((m) => m.classList.toggle("is-on", m.dataset.mkMedia === n));
      play();
    })
  );
  $$("[data-mk-book]", mk).forEach((b) => {
    b.href = waLink(`Здравствуйте! Хочу записаться на мастер-класс «${b.dataset.mkBook}».`);
    b.target = "_blank";
    b.rel = "noopener";
  });
}

/* ---------- Страница каталога ---------- */
const grid = $("[data-catalog]");
if (grid) {
  const tabs = $("[data-catalog-tabs]");
  let cat = new URLSearchParams(location.search).get("cat") || "all";
  if (cat !== "all" && !C[cat]) cat = "all";
  const count = (c) => (c === "all" ? P.length : P.filter((p) => p.category === c).length);
  tabs.innerHTML = [["all", "Все"], ...Object.entries(C)]
    .map(([k, v]) => `<button class="tab" data-cat="${k}">${v} <span class="label">${count(k)}</span></button>`)
    .join("");
  const render = () => {
    $$(".tab", tabs).forEach((t) => t.classList.toggle("is-active", t.dataset.cat === cat));
    const list = cat === "all" ? P : P.filter((p) => p.category === cat);
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : `<p class="empty">В этой категории пока пусто — напишите, и я сделаю изделие под заказ.</p>`;
  };
  tabs.addEventListener("click", (e) => {
    const t = e.target.closest(".tab");
    if (!t) return;
    cat = t.dataset.cat;
    const url = new URL(location);
    cat === "all" ? url.searchParams.delete("cat") : url.searchParams.set("cat", cat);
    history.replaceState(null, "", url);
    render();
  });
  render();
}

/* ---------- Cookie ---------- */
const cookie = $(".cookie");
let cookieOk = false;
try { cookieOk = localStorage.getItem("cookie-ok") === "1"; } catch (e) {}
if (cookie && !cookieOk) cookie.hidden = false;
cookie?.querySelector("button").addEventListener("click", () => {
  cookie.hidden = true;
  try { localStorage.setItem("cookie-ok", "1"); } catch (e) {}
});
