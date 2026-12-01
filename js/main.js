/* ===== Контакты — меняются в одном месте ===== */
const CONTACTS = {
  phone: "79262315388",
  telegram: "https://t.me/+79262315388",
  whatsapp: "https://wa.me/79262315388",
};

const tgLink = () => CONTACTS.telegram;
const waLink = (text) => `${CONTACTS.whatsapp}?text=${encodeURIComponent(text)}`;

/* ---------- Шапка при скролле ---------- */
const header = document.querySelector(".header");
const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 20);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* ---------- Мобильное меню ---------- */
const burger = document.querySelector(".burger");
burger?.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", open);
});
document.querySelectorAll(".mobile-menu a").forEach((a) =>
  a.addEventListener("click", () => document.body.classList.remove("menu-open"))
);

/* ---------- Появление блоков ---------- */
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ---------- Запись на мастер-класс через WhatsApp ---------- */
document.querySelectorAll("[data-mk]").forEach((btn) => {
  btn.href = waLink(`Здравствуйте! Хочу записаться на мастер-класс «${btn.dataset.mk}».`);
  btn.target = "_blank";
  btn.rel = "noopener";
});

/* ---------- Cookie ---------- */
const cookie = document.querySelector(".cookie");
let cookieOk = false;
try { cookieOk = localStorage.getItem("cookie-ok") === "1"; } catch (e) {}
if (cookie && !cookieOk) cookie.hidden = false;
cookie?.querySelector("button").addEventListener("click", () => {
  cookie.hidden = true;
  try { localStorage.setItem("cookie-ok", "1"); } catch (e) {}
});

/* ---------- Каталог ---------- */
const grid = document.querySelector(".products");
if (grid && window.PRODUCTS) {
  const filters = document.querySelector(".filters");
  const params = new URLSearchParams(location.search);
  let current = params.get("cat") || "all";
  if (current !== "all" && !CATEGORIES[current]) current = "all";

  const fmt = (p) => (p.price ? `${p.price.toLocaleString("ru-RU")} ₽` : "Цена по запросу");
  const count = (c) => (c === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c).length);

  filters.innerHTML = [["all", "Все"], ...Object.entries(CATEGORIES)]
    .map(([k, v]) => `<button class="chip" data-cat="${k}">${v}<sup>${count(k)}</sup></button>`)
    .join("");

  const render = () => {
    filters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.cat === current));
    const list = current === "all" ? PRODUCTS : PRODUCTS.filter((p) => p.category === current);
    grid.innerHTML = list.length
      ? list
          .map(
            (p) => `
      <button class="product" data-id="${p.id}">
        <div class="product__img">
          <img src="${p.image}" alt="${p.name}" loading="lazy">
          ${p.badge ? `<span class="product__badge">${p.badge}</span>` : ""}
        </div>
        <div class="product__info">
          <div>
            <div class="product__cat">${CATEGORIES[p.category]}</div>
            <div class="product__name">${p.name}</div>
          </div>
          <div class="product__price">${fmt(p)}</div>
        </div>
      </button>`
          )
          .join("")
      : `<p class="empty">В этой категории пока пусто — напишите, и я сделаю изделие под заказ.</p>`;
  };

  filters.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    current = chip.dataset.cat;
    const url = new URL(location);
    current === "all" ? url.searchParams.delete("cat") : url.searchParams.set("cat", current);
    history.replaceState(null, "", url);
    render();
  });
  render();

  /* Модалка товара */
  const modal = document.querySelector(".modal");
  const open = (p) => {
    modal.querySelector(".modal__img img").src = p.image;
    modal.querySelector(".modal__img img").alt = p.name;
    modal.querySelector(".product__cat").textContent = CATEGORIES[p.category];
    modal.querySelector(".h3").textContent = p.name;
    modal.querySelector(".modal__price").textContent = fmt(p);
    const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    modal.querySelector(".modal__specs").innerHTML = (p.specs || []).map((l) => `<li>${esc(l)}</li>`).join("");
    modal.querySelector(".modal__desc").innerHTML = (p.text || []).map((l) => `<p>${esc(l)}</p>`).join("");
    modal.querySelector(".modal__img").scrollTop = 0;
    modal.querySelector(".modal__box").scrollTop = 0;
    modal.querySelector("[data-wa]").href = waLink(`Здравствуйте! Хочу заказать «${p.name}».`);
    modal.querySelector("[data-tg]").href = tgLink();
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal__close").focus();
  };
  const close = () => {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
  };
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".product");
    if (card) open(PRODUCTS.find((p) => p.id === card.dataset.id));
  });
  modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", close));
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
}
