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
  // меню открывается ровно под шапкой (бегущая строка сверху может быть видна или уже уехать)
  const bottom = $(".header").getBoundingClientRect().bottom;
  document.documentElement.style.setProperty("--menu-top", `${Math.max(0, bottom)}px`);
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", open);
});
$$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => {
  document.body.classList.remove("menu-open");
  burger?.setAttribute("aria-expanded", false);
}));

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
  const render = () => {
    // все товары, сначала те, что в наличии
    const list = P.slice().sort((a, b) => !!a.badge - !!b.badge);
    track.innerHTML = list.map(cardHTML).join("");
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
  render();
}

/* ---------- Прелоадер: логотип + линия загрузки ---------- */
(() => {
  const pre = $(".preloader");
  const finish = () => {
    if (!pre || pre.classList.contains("is-done")) { document.documentElement.classList.add("is-loaded"); return; }
    pre.classList.add("is-done");
    setTimeout(() => {
      pre.classList.add("is-hidden");
      document.documentElement.classList.add("is-loaded"); // запускает появление названия
    }, 350);
  };
  const start = performance.now();
  const ready = () => setTimeout(finish, Math.max(0, 900 - (performance.now() - start)));
  if (document.readyState === "complete") ready();
  else window.addEventListener("load", ready);
  setTimeout(finish, 4000); // на медленном интернете не держим дольше 4 секунд
})();

/* ---------- Видео: играют, только когда видны ---------- */
const vio = new IntersectionObserver((entries) => entries.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
}), { threshold: 0.3 });
$$("video[data-autoplay]").forEach((v) => vio.observe(v));

/* ---------- Запись на мастер-класс ---------- */
$$("[data-mk-book]").forEach((b) => {
  b.href = waLink(`Здравствуйте! Хочу записаться на мастер-класс «${b.dataset.mkBook}».`);
  b.target = "_blank";
  b.rel = "noopener";
});

/* ---------- Страница каталога ---------- */
const grid = $("[data-catalog]");
if (grid) {
  const tabs = $("[data-catalog-tabs]");
  let cat = new URLSearchParams(location.search).get("cat") || "all";
  if (cat !== "all" && !C[cat]) cat = "all";
  const count = (c) => (c === "all" ? P.length : P.filter((p) => p.category === c).length);
  tabs.innerHTML = [["all", "Все"], ...Object.entries(C)]
    .map(([k, v]) => `<button class="tab" data-cat="${k}">${v} · ${count(k)}</button>`)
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
