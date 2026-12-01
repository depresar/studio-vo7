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

/* ---------- Форма записи на мастер-класс ---------- */
const bk = $(".bk");
if (bk) {
  const form = $(".bk__form", bk);
  const done = $(".bk__done", bk);
  // Условия мастер-классов: цены, лимиты участников, фото
  const MK = {
    first: { name: "Первое знакомство", img: "video/mk-cup.webp", min: 1, max: 6, price: () => 4000, hint: "до 6 человек", comment: "Что хотите слепить: чашку, тарелку, подсвечник…" },
    full:  { name: "Полное погружение", img: "img/mk-rolling.webp", min: 2, max: 3, price: (f) => (f === "solo" ? 8000 : 5500), hint: "в группе 2–3 человека", comment: "Ваша идея: ваза, светильник…" },
    event: { name: "Ваше мероприятие", img: "video/mk-tile.webp", min: 2, max: 30, price: () => 0, hint: "сколько примерно гостей", comment: "Повод (день рождения, корпоратив), пожелания, нужен ли чай и угощения" },
  };
  const byName = Object.fromEntries(Object.entries(MK).map(([k, v]) => [v.name, k]));
  const peopleOut = $("[data-bk-people]", bk);
  const minus = $('[data-step="-1"]', bk);
  const plus = $('[data-step="1"]', bk);
  const rub = (n) => `${n.toLocaleString("ru-RU")} ₽`;
  let people = 1;

  const val = (name) => form.elements[name].value;
  const state = () => {
    const key = val("mk");
    const format = key === "full" ? val("format") : "";
    const m = MK[key];
    const min = format === "solo" ? 1 : m.min;
    const max = format === "solo" ? 1 : m.max;
    return { key, format, m, min, max };
  };

  const update = () => {
    const { key, format, m, min, max } = state();
    people = Math.min(max, Math.max(min, people));
    peopleOut.textContent = people;
    minus.disabled = people <= min;
    plus.disabled = people >= max;
    $("[data-bk-format]", bk).hidden = key !== "full";
    $("[data-bk-title]", bk).textContent = m.name;
    $("[data-bk-img]", bk).src = m.img;
    $("[data-bk-people-label]", bk).textContent = key === "event" ? "Гостей" : "Участников";
    $("[data-bk-people-hint]", bk).textContent = format === "solo" ? "индивидуальное занятие" : m.hint;
    $("[data-bk-comment]", bk).placeholder = m.comment;
    const price = m.price(format);
    $("[data-bk-total]", bk).textContent = price
      ? (people > 1 ? `${rub(price)} × ${people} = ${rub(price * people)}` : rub(price))
      : "рассчитаем индивидуально";
  };

  // Маска телефона: +7 (999) 999-99-99
  const phone = $("[data-bk-phone]", bk);
  const digits = () => phone.value.replace(/\D/g, "").replace(/^8/, "7");
  // Если после «+7» человек начинает номер с 8 или 7 (по привычке), считаем это кодом страны
  phone.addEventListener("beforeinput", (e) => {
    if (e.data && /^[78]$/.test(e.data) && phone.value.replace(/\D/g, "") === "7") e.preventDefault();
  });
  phone.addEventListener("input", () => {
    let d = digits();
    if (d.length > 11 && /^7[78]/.test(d)) d = "7" + d.slice(2); // вставили «+7 8 903…» или «+7 7 903…»
    if (d && d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    phone.value = !d ? "" : "+7" + (p[0] ? ` (${p[0]}` : "") + (p[1] ? `) ${p[1]}` : "") + (p[2] ? `-${p[2]}` : "") + (p[3] ? `-${p[3]}` : "");
  });
  phone.addEventListener("focus", () => { if (!phone.value) phone.value = "+7"; });
  phone.addEventListener("blur", () => { if (phone.value === "+7") phone.value = ""; });

  // Дата не раньше сегодняшней
  const today = new Date();
  $("[data-bk-date]", bk).min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  $$("[data-step]", bk).forEach((b) => b.addEventListener("click", () => { people += +b.dataset.step; update(); }));
  form.addEventListener("change", update);

  const validate = () => {
    const nameOk = val("name").trim().length >= 2;
    const phoneOk = digits().length === 11;
    const agreeOk = form.elements.agree.checked;
    form.elements.name.closest(".field").classList.toggle("is-error", !nameOk);
    phone.closest(".field").classList.toggle("is-error", !phoneOk);
    $(".err--agree", bk).classList.toggle("is-shown", !agreeOk);
    const bad = !nameOk ? form.elements.name : !phoneOk ? phone : !agreeOk ? form.elements.agree : null;
    bad?.focus();
    return !bad;
  };
  ["name", "phone"].forEach((n) => form.elements[n].addEventListener("input", (e) => e.target.closest(".field").classList.remove("is-error")));
  form.elements.agree.addEventListener("change", () => $(".err--agree", bk).classList.remove("is-shown"));

  const message = () => {
    const { m, format, key } = state();
    const date = val("date") ? val("date").split("-").reverse().join(".") : "подобрать вместе";
    const price = m.price(format);
    const lines = [
      "Здравствуйте! Заявка на мастер-класс с сайта Studio VO7",
      "",
      `Мастер-класс: ${m.name}${format ? (format === "solo" ? " (индивидуально)" : " (в группе)") : ""}`,
      `${key === "event" ? "Гостей" : "Участников"}: ${people}`,
      `Дата: ${date}`,
      `Время: ${val("time")}`,
      `Имя: ${val("name").trim()}`,
      `Телефон: ${phone.value}`,
      `Как связаться: ${val("contact")}`,
    ];
    if (val("comment").trim()) lines.push(`Комментарий: ${val("comment").trim()}`);
    lines.push(`Стоимость: ${price ? rub(price * people) : "рассчитать индивидуально"}`);
    return lines.join("\n");
  };

  const showDone = (title, text) => {
    $("[data-bk-done-title]", bk).textContent = title;
    $("[data-bk-done-text]", bk).textContent = text;
    form.hidden = true;
    done.hidden = false;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    window.open(waLink(message()), "_blank", "noopener");
    showDone("Заявка открыта в WhatsApp", "Отправьте сообщение в открывшемся чате — Ольга ответит и подтвердит запись.");
  });

  $("[data-bk-tg]", bk).addEventListener("click", async () => {
    if (!validate()) return;
    let copied = false;
    try { await navigator.clipboard.writeText(message()); copied = true; } catch (e) {}
    window.open(CONTACTS.telegram, "_blank", "noopener");
    showDone(
      copied ? "Заявка скопирована" : "Откройте Telegram",
      copied ? "В открывшемся чате Telegram вставьте текст (удерживайте поле ввода → «Вставить») и отправьте." : "Напишите Ольге в Telegram: мастер-класс, дату и количество участников."
    );
  });

  const openBk = (name) => {
    const key = byName[name] || "first";
    form.elements.mk.value = key;
    people = MK[key].min;
    form.hidden = false;
    done.hidden = true;
    update();
    bk.classList.add("is-open");
    document.body.style.overflow = "hidden";
    $(".bk__form", bk).scrollTop = 0;
  };
  const closeBk = () => {
    bk.classList.remove("is-open");
    document.body.style.overflow = "";
  };
  $$("[data-bk-close]", bk).forEach((el) => el.addEventListener("click", closeBk));
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeBk());
  $$("[data-mk-book]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openBk(b.dataset.mkBook); }));
  update();
}
