/*
  Каталог товаров.
  ВНИМАНИЕ: сейчас здесь ПРИМЕРЫ на фото с текущего сайта — названия и цены
  нужно заменить на реальные (выгрузка из Tilda: Магазин → Товары → Экспорт CSV).

  Поля:
    id       — уникальный код (латиницей)
    category — "rakoviny" | "posuda" | "interior"
    name     — название
    price    — цена числом (₽) или null, если «по запросу»
    image    — путь к фото
    desc     — короткое описание
    badge    — необязательная плашка («Под заказ», «В наличии», «Единственный экземпляр»)
*/
window.CATEGORIES = {
  rakoviny: "Раковины",
  posuda: "Посуда",
  interior: "Интерьерная керамика",
};

window.PRODUCTS = [
  {
    id: "sink-shell",
    category: "rakoviny",
    name: "Раковина «Жемчужина»",
    price: null,
    image: "img/sink-shell.webp",
    desc: "Накладная раковина ручной формовки с перламутровой глазурью и тёмным краем. Изготавливается под ваш размер и интерьер.",
    badge: "Под заказ",
  },
  {
    id: "bowl-spatter",
    category: "posuda",
    name: "Салатник «Брызги»",
    price: null,
    image: "img/bowl-spatter.webp",
    desc: "Глубокий салатник с рельефными кольцами и авторской росписью глазурями. Подходит для посудомоечной машины.",
    badge: "Единственный экземпляр",
  },
  {
    id: "vase-strawberry",
    category: "interior",
    name: "Ваза «Клубника»",
    price: null,
    image: "img/vase-strawberry.webp",
    desc: "Объёмная ваза с фактурой ягоды и глянцевой красной глазурью. Яркий акцент для кухни или гостиной.",
  },
  {
    id: "plate-poppy",
    category: "interior",
    name: "Блюдо «Мак»",
    price: null,
    image: "img/plate-poppy.webp",
    desc: "Декоративное блюдо в форме цветка мака с ручной лепкой лепестков.",
  },
];
