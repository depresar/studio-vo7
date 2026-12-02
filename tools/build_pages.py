"""
Сборщик страниц Studio VO7.
Шапка, меню, подвал и формы описаны здесь один раз и подставляются
во все страницы: index.html, catalog.html, product.html.

Запуск:  python3 tools/build_pages.py
"""
import os
import time

# Номер версии меняется при каждой сборке — браузеры берут свежие стили и скрипты, а не старые из кэша
VER = time.strftime("%Y%m%d%H%M")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PHONE = "+7 926 231-53-88"
PHONE_LINK = "tel:+79262315388"
EMAIL = "140033olga@mail.ru"
TG = "https://t.me/studio_vo7"
VK = "https://vk.com/studio_vo7"
IG = "https://www.instagram.com/studio_vo7/"
ADDRESS = "Жуковский, ул. Гудкова, д. 20"

# ---------- Иконки ----------
I = {
    "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    "mail": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>',
    "tg": '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 3.6 2.9 10.8c-1.3.5-1.2 1.3-.2 1.6l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5zM9 13.5l8.8-5.5c.4-.3.8-.1.5.2l-7.3 6.6-.3 3.2L9 13.5z"/></svg>',
    "vk": '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 18c-6 0-9.5-4.1-9.6-11h3c.1 5 2.4 7.2 4.1 7.6V7h2.9v4.3c1.7-.2 3.5-2.1 4.1-4.3h2.8c-.5 2.6-2.4 4.5-3.7 5.3 1.3.6 3.5 2.3 4.3 5.3h-3.1c-.7-2.1-2.3-3.7-4.4-3.9V18H13z"/></svg>',
    "ig": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    "pin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    "close": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    "prev": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7"/></svg>',
    "next": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5l7 7-7 7"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
}

def socials():
    return f'''<div class="socials">
          <a class="social" href="{TG}" target="_blank" rel="noopener" aria-label="Telegram">{I["tg"]}</a>
          <a class="social" href="{VK}" target="_blank" rel="noopener" aria-label="ВКонтакте">{I["vk"]}</a>
          <a class="social" href="{IG}" target="_blank" rel="noopener" aria-label="Instagram">{I["ig"]}<sup>*</sup></a>
        </div>'''

def head(title, descr, light=False):
    return f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{descr}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{descr}">
  <meta property="og:image" content="img/plate-poppy.webp">
  <link rel="icon" href="img/logo-yellow.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500&family=Manrope:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css?v={VER}">
  <script>document.documentElement.classList.add("js")</script>
</head>
<body>
<div class="preloader" aria-hidden="true">
  <img src="img/logo-yellow.png" alt="">
  <div class="preloader__bar"><i></i></div>
</div>

<header class="header{' is-light' if light else ''}">
  <div class="header__inner">
    <a href="index.html" class="logo" aria-label="Studio VO7 — на главную"><img class="logo__dark" src="img/logo-yellow.png" alt="" width="40" height="39"><img class="logo__light" src="img/logo-yellow-white.png" alt="" width="40" height="39"><span>Studio_VO7</span></a>
    <nav class="nav" aria-label="Основное меню">
      <div class="nav__drop">
        <a href="catalog.html">Каталог</a>
        <div class="nav__menu">
          <a href="catalog.html?cat=rakoviny">Раковины</a>
          <a href="catalog.html?cat=posuda">Посуда</a>
          <a href="catalog.html?cat=interior">Интерьерная керамика</a>
        </div>
      </div>
      <a href="index.html#about">Обо мне</a>
      <a href="index.html#mk">Мастер-классы</a>
      <a href="index.html#contacts">Контакты</a>
    </nav>
    <div class="header__right">
      <a href="{PHONE_LINK}" class="header__phone" aria-label="Позвонить">{I["phone"]}<span>{PHONE}</span></a>
      <button class="burger" aria-label="Меню" aria-expanded="false"><span></span></button>
    </div>
  </div>
</header>

<div class="mobile-menu">
  <nav class="mm__nav">
    <a href="catalog.html">Каталог</a>
    <a href="catalog.html?cat=rakoviny" class="sub">Раковины</a>
    <a href="catalog.html?cat=posuda" class="sub">Посуда</a>
    <a href="catalog.html?cat=interior" class="sub">Интерьерная керамика</a>
    <a href="index.html#about">Обо мне</a>
    <a href="index.html#mk">Мастер-классы</a>
    <a href="index.html#contacts">Контакты</a>
  </nav>
  <div class="mm__foot">
    <a href="{PHONE_LINK}" class="btn btn--yellow">{I["phone"]}Позвонить</a>
    <button class="btn btn--line" data-msg="Написать Ольге">{I["mail"]}Написать на почту</button>
    <p class="mm__mail">{PHONE} · {EMAIL}</p>
  </div>
</div>
'''

def footer():
    return f'''
<footer class="footer">
  <div class="container">
    <div class="footer__grid">
      <div>
        <h5><a href="catalog.html">Каталог</a></h5>
        <ul>
          <li><a href="catalog.html?cat=rakoviny">Раковины</a></li>
          <li><a href="catalog.html?cat=posuda">Посуда</a></li>
          <li><a href="catalog.html?cat=interior">Интерьерная керамика</a></li>
        </ul>
      </div>
      <div>
        <h5><a href="index.html#mk">Мастер-классы</a></h5>
        <ul>
          <li><a href="index.html#mk">Первое знакомство</a></li>
          <li><a href="index.html#mk">Полное погружение</a></li>
          <li><a href="index.html#mk">Ваше мероприятие</a></li>
        </ul>
      </div>
      <div>
        <h5><a href="index.html#about">Обо мне</a></h5>
        <ul><li>{ADDRESS}</li></ul>
      </div>
      <div>
        <h5><a href="index.html#contacts">Контакты</a></h5>
        <ul>
          <li><a href="{PHONE_LINK}">{PHONE}</a></li>
          <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
        </ul>
      </div>
      <a href="index.html" class="footer__brand"><img src="img/logo-yellow.png" alt="">STUDIO VO7</a>
    </div>
    <div class="footer__bottom">
      <div>
        <p>© 2026 Studio VO7 · ИП Васильева Ольга Вячеславовна</p>
        <p>* Instagram принадлежит компании Meta, признанной экстремистской и запрещённой на территории РФ</p>
      </div>
      {socials()}
    </div>
  </div>
</footer>
'''

def msg_modal():
    """Универсальная форма: заказ товара / сообщение Ольге. Уходит на почту."""
    return f'''
<div class="modal" id="msg" role="dialog" aria-modal="true" aria-labelledby="msg-title">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="Закрыть">{I["close"]}</button>
    <form class="form" novalidate data-form="msg">
      <div class="form__head">
        <span class="muted" data-msg-sub>Ответ придёт на телефон или почту</span>
        <h2 class="h3" id="msg-title" data-msg-title>Написать Ольге</h2>
      </div>
      <input type="hidden" name="product">
      <div class="form__row">
        <label class="field"><span>Имя *</span><input type="text" name="name" autocomplete="name" placeholder="Как к вам обращаться"><small class="err">Укажите имя</small></label>
        <label class="field"><span>Телефон *</span><input type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" data-phone><small class="err">Проверьте номер телефона</small></label>
      </div>
      <label class="field"><span>E-mail</span><input type="email" name="email" autocomplete="email" placeholder="если удобнее ответ на почту"></label>
      <label class="field"><span>Сообщение</span><textarea name="message" rows="3" data-msg-text placeholder="Ваш вопрос или пожелания"></textarea></label>
      <button type="submit" class="btn btn--yellow">{I["mail"]}Отправить</button>
      <p class="form__note">Или позвоните: <a href="{PHONE_LINK}">{PHONE}</a></p>
    </form>
    {done_block()}
  </div>
</div>
'''

def done_block():
    return f'''<div class="done" hidden>
      <div class="done__icon">{I["check"]}</div>
      <h2 class="h3" data-done-title>Спасибо! Заявка отправлена</h2>
      <p data-done-text>Ольга свяжется с вами в ближайшее время.</p>
      <button type="button" class="btn btn--line" data-close>Вернуться на сайт</button>
    </div>'''

def booking_modal():
    return f'''
<div class="modal" id="bk" role="dialog" aria-modal="true" aria-labelledby="bk-title">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="Закрыть">{I["close"]}</button>
    <form class="form" novalidate data-form="bk">
      <div class="form__head">
        <span class="muted">Запись на мастер-класс</span>
        <h2 class="h3" id="bk-title" data-bk-title>Первое знакомство</h2>
      </div>
      <div class="field"><span>Мастер-класс</span>
        <div class="chips">
          <label class="chip"><input type="radio" name="mk" value="first" checked><span>Первое знакомство</span></label>
          <label class="chip"><input type="radio" name="mk" value="full"><span>Полное погружение</span></label>
          <label class="chip"><input type="radio" name="mk" value="event"><span>Ваше мероприятие</span></label>
        </div>
      </div>
      <div class="field" data-bk-format hidden><span>Формат</span>
        <div class="chips">
          <label class="chip"><input type="radio" name="format" value="group" checked><span>В группе · 5 500 ₽</span></label>
          <label class="chip"><input type="radio" name="format" value="solo"><span>Индивидуально · 8 000 ₽</span></label>
        </div>
      </div>
      <div class="form__row">
        <div class="field"><span data-bk-people-label>Сколько человек</span>
          <div class="stepper">
            <button type="button" data-step="-1" aria-label="Меньше">−</button>
            <output data-bk-people>1</output>
            <button type="button" data-step="1" aria-label="Больше">+</button>
          </div>
          <small class="hint" data-bk-hint>до 6 человек</small>
        </div>
        <label class="field"><span>Желаемая дата</span><input type="date" name="date" data-bk-date><small class="hint">можно не указывать — подберём вместе</small></label>
      </div>
      <div class="form__row">
        <label class="field"><span>Имя *</span><input type="text" name="name" autocomplete="name" placeholder="Как к вам обращаться"><small class="err">Укажите имя</small></label>
        <label class="field"><span>Телефон *</span><input type="tel" name="phone" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" data-phone><small class="err">Проверьте номер телефона</small></label>
      </div>
      <label class="field"><span>E-mail</span><input type="email" name="email" autocomplete="email" placeholder="если удобнее ответ на почту"></label>
      <label class="field"><span>Комментарий</span><textarea name="comment" rows="2" data-bk-comment placeholder="Удобное время, пожелания"></textarea></label>
      <div class="form__total"><span>Стоимость</span><b data-bk-total>4 000 ₽</b></div>
      <button type="submit" class="btn btn--yellow">Записаться</button>
      <p class="form__note">Ольга перезвонит и подтвердит дату. Или позвоните сами: <a href="{PHONE_LINK}">{PHONE}</a></p>
    </form>
    {done_block()}
  </div>
</div>
'''

def lightbox():
    return f'''
<div class="lightbox" role="dialog" aria-modal="true" aria-label="Фото">
  <button class="lightbox__close" type="button" data-lb-close aria-label="Закрыть">{I["close"]}</button>
  <button class="g-arrow g-prev" type="button" data-lb-prev aria-label="Предыдущее фото">{I["prev"]}</button>
  <img src="" alt="">
  <button class="g-arrow g-next" type="button" data-lb-next aria-label="Следующее фото">{I["next"]}</button>
  <div class="lightbox__count" data-lb-count></div>
</div>
'''

def end(extra_scripts=""):
    return f'''
<script src="js/products.js?v={VER}"></script>
<script src="js/main.js?v={VER}"></script>{extra_scripts}
</body>
</html>
'''

# ---------- Главная ----------
def mk_panel(n, video, poster, title, price, facts, items, book, active=False):
    media = (f'<video src="{video}" poster="{poster}" muted loop playsinline preload="metadata" data-autoplay></video>'
             if video else f'<img src="{poster}" alt="{title}" loading="lazy">')
    sound = ('<button class="mk-sound" type="button" data-sound aria-label="Включить звук">'
             '<svg data-off viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6M17 9l6 6"/></svg>'
             '<svg data-on hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>'
             '</button>') if video else ""
    facts_html = "".join(f"<span>{f}</span>" for f in facts)
    items_html = "".join(f"<li>{i}</li>" for i in items)
    return f'''
      <div class="mk-panel{' is-on' if active else ''}" data-mk-panel="{n}">
        <div class="mk-video">{media}{sound}</div>
        <div class="mk-body">
          <h3 class="h3">{title}</h3>
          <div class="mk-price">{price}</div>
          <div class="facts">{facts_html}</div>
          <ul class="mk-list">{items_html}</ul>
          <div class="mk-actions">
            <button class="btn btn--yellow" data-book="{book}">Записаться</button>
            <a class="btn btn--line" href="{PHONE_LINK}">{I["phone"]}Позвонить</a>
          </div>
          <div class="mk-place">{I["pin"]}{ADDRESS}</div>
        </div>
      </div>'''

index_main = f'''
<main>
  <!-- Первый экран: как на Тильде — блюдо «Мак», логотип, кнопка «Каталог» -->
  <section class="hero">
    <img class="hero__bg" src="img/plate-poppy.webp" alt="" fetchpriority="high">
    <div class="hero__inner">
      <h1 style="margin:0"><img class="hero__logo" src="img/logo-hero.png" alt="Studio_VO7 — керамика ручной работы" width="1200" height="444"></h1>
      <p class="hero__text">Посуда для дома, интерьерная керамика, раковины ручной работы</p>
      <a href="catalog.html" class="btn btn--yellow">Каталог</a>
    </div>
  </section>

  <div class="badge" aria-hidden="true"><div class="badge__in"><img src="img/logo-circle.png" alt=""></div></div>

  <!-- Обо мне: два фото и текст между ними -->
  <section class="section about" id="about">
    <div class="container">
      <h2 class="h2 title-yellow reveal">Обо мне</h2>
      <div class="about__grid">
        <div class="about__photo reveal"><img src="img/olga-portrait.webp" alt="Ольга — автор Studio VO7" loading="lazy" style="object-position:50% 20%"></div>
        <div class="about__text reveal">
          <p>Привет! Меня зовут Ольга, я создаю уникальную керамику ручной работы. Каждое изделие — это частичка вдохновения, тепла и внимания к деталям.</p>
          <h3 class="h3">Что я делаю:</h3>
          <ul class="does">
            <li>Эксклюзивные раковины из керамики — функциональные и эстетичные</li>
            <li>Декоративные предметы интерьера</li>
            <li>Посуду с индивидуальным дизайном</li>
          </ul>
          <p>Работаю с натуральными материалами, учитываю пожелания заказчика и создаю вещи, которые наполняют пространство уютом.</p>
          <p><b>Готова воплотить ваши идеи в жизнь! Давайте творить вместе</b></p>
        </div>
        <div class="about__side reveal">
          <div class="about__photo about__photo--right"><img src="img/olga-studio.webp" alt="Ольга в мастерской" loading="lazy" style="object-position:50% 30%"></div>
          <div class="about__contact"><span>Для связи</span>{socials()}</div>
        </div>
      </div>
    </div>
  </section>

  <!-- Каталог: три направления -->
  <section class="section" id="catalog" style="padding-top:0">
    <div class="container">
      <h2 class="h2 title-yellow reveal">Каталог</h2>
      <div class="cats">
        <a href="catalog.html?cat=rakoviny" class="cat reveal"><img src="img/sink-shell.webp" alt="" loading="lazy"><span class="cat__name">Раковины<small>Смотреть</small></span></a>
        <a href="catalog.html?cat=interior" class="cat reveal"><img src="img/vase-strawberry.webp" alt="" loading="lazy"><span class="cat__name">Интерьерная керамика<small>Смотреть</small></span></a>
        <a href="catalog.html?cat=posuda" class="cat reveal"><img src="img/bowl-spatter.webp" alt="" loading="lazy"><span class="cat__name">Посуда<small>Смотреть</small></span></a>
      </div>
    </div>
  </section>

  <!-- Мастер-классы: вкладки, видео и описание рядом -->
  <section class="section mk" id="mk">
    <div class="container">
      <div class="mk__head reveal">
        <h2 class="h2 title-yellow">Мастер-классы</h2>
        <p class="lead">Все материалы и обжиг изделий входят в стоимость. Готовые работы забираете после обжига.</p>
      </div>
      <div class="mk__tabs" role="tablist">
        <button class="mk-tab is-active" data-mk="0" role="tab"><b>Первое знакомство</b><span>4 000 ₽ · 3 часа</span></button>
        <button class="mk-tab" data-mk="1" role="tab"><b>Полное погружение</b><span>от 5 500 ₽ · 6 часов</span></button>
        <button class="mk-tab" data-mk="2" role="tab"><b>Ваше мероприятие</b><span>день рождения, друзья, корпоратив</span></button>
      </div>
{mk_panel(0, "video/mk-group.mp4", "video/mk-group.webp", "Первое знакомство", "4 000 ₽ <small>с человека</small>",
          ["3 часа", "группа до 6 человек"],
          ["Лепим чашку, тарелку с оттиском растений, салатник, подсвечник и т.п., расписываем ангобами",
           "Дату и время анонсирую в соцсетях — или свяжитесь со мной любым удобным способом, и я лично всё расскажу"],
          "first", active=True)}
{mk_panel(1, "video/mk-solo.mp4", "video/mk-solo.webp", "Полное погружение", "5 500 ₽ <small>в группе · 8 000 ₽ индивидуально</small>",
          ["6 часов", "группа 2–3 человека или индивидуально"],
          ["Лепим более сложные формы: ваза, светильник — можете предложить свои идеи",
           "О дате и времени договариваемся индивидуально: просто позвоните или напишите мне"],
          "full")}
{mk_panel(2, "video/mk-party.mp4", "video/mk-party.webp", "Ваше мероприятие", "по запросу",
          ["день рождения", "встреча друзей", "корпоратив"],
          ["Собираете компанию, и мы вместе решаем, как интересно и весело провести время в студии керамики",
           "Лепим, пьём чай, закусываем…",
           "Цена зависит от количества людей, ваших пожеланий и продолжительности мероприятия"],
          "event")}
    </div>
  </section>

  <!-- Контакты -->
  <section class="section" id="contacts">
    <div class="container contacts__grid">
      <div class="contacts__photo reveal"><img src="img/olga-shelves.webp" alt="Ольга в студии на фоне полок с керамикой" loading="lazy"></div>
      <div class="contacts__body reveal">
        <h2 class="h2 title-yellow">Контакты</h2>
        <p class="lead">Чтобы купить изделие, заказать своё или записаться на мастер-класс — позвоните или напишите на почту.</p>
        <div class="rows">
          <a href="{PHONE_LINK}"><span>Телефон</span><span>{PHONE}</span></a>
          <a href="mailto:{EMAIL}"><span>Почта</span><span>{EMAIL}</span></a>
          <div><span>Студия</span><span>{ADDRESS}</span></div>
          <div><span>Соцсети</span><span class="r-links"><a href="{TG}" target="_blank" rel="noopener">Telegram</a> · <a href="{VK}" target="_blank" rel="noopener">VK</a> · <a href="{IG}" target="_blank" rel="noopener">Instagram*</a></span></div>
        </div>
        <div class="contacts__btns">
          <a href="{PHONE_LINK}" class="btn btn--yellow">{I["phone"]}Позвонить</a>
          <button class="btn btn--line" data-msg="Написать Ольге">{I["mail"]}Написать на почту</button>
        </div>
      </div>
    </div>
  </section>
</main>
'''

catalog_main = '''
<main class="page">
  <div class="container">
    <h1 class="h1 title-yellow page-title">Каталог</h1>
    <div class="filters" data-filters></div>
    <div class="grid" data-catalog></div>
  </div>
  <div style="height:var(--section)"></div>
</main>
'''

product_main = f'''
<main class="page">
  <div class="container">
    <a href="catalog.html" class="back" data-back>← Ещё товары</a>
    <div class="product" data-product-page>
      <div class="gallery">
        <div class="gallery__main" data-g-main>
          <img src="" alt="" data-g-img>
          <button class="g-arrow g-prev" type="button" data-g-prev aria-label="Предыдущее фото">{I["prev"]}</button>
          <button class="g-arrow g-next" type="button" data-g-next aria-label="Следующее фото">{I["next"]}</button>
          <span class="g-count" data-g-count></span>
        </div>
        <div class="gallery__thumbs" data-g-thumbs></div>
      </div>
      <div class="product__info">
        <span class="product__cat" data-p-cat></span>
        <h1 class="h2" data-p-name></h1>
        <div class="product__price" data-p-price></div>
        <div class="product__btns">
          <button class="btn btn--yellow" data-p-order>Заказать</button>
          <a href="{PHONE_LINK}" class="btn btn--line">{I["phone"]}Позвонить</a>
        </div>
        <ul class="specs" data-p-specs></ul>
        <div class="descr" data-p-text></div>
      </div>
    </div>
    <h2 class="h3 more-title">Ещё из этого раздела</h2>
    <div class="grid" data-p-more></div>
  </div>
  <div style="height:var(--section)"></div>
</main>
'''

pages = {
    "index.html": head("Studio VO7 — керамика ручной работы в Жуковском",
                       "Посуда для дома, интерьерная керамика и раковины ручной работы. Мастер-классы по керамике в Жуковском.")
                  + index_main + footer() + booking_modal() + msg_modal() + end(),
    "catalog.html": head("Каталог — Studio VO7, керамика ручной работы",
                         "Посуда, интерьерная керамика и раковины ручной работы Studio VO7.", light=True)
                    + catalog_main + footer() + msg_modal() + end(),
    "product.html": head("Изделие — Studio VO7", "Керамика ручной работы Studio VO7.", light=True)
                    + product_main + footer() + msg_modal() + lightbox() + end(),
}
for name, html in pages.items():
    with open(os.path.join(ROOT, name), "w", encoding="utf-8") as f:
        f.write(html)
    print("собрано:", name)
