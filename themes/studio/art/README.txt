Тема «Студия» = гаражный постер / уличная печать. Палитра строго: фон #11100e, поверхность #1a1815,
линии #2f2b25, текст #f2ede4, приглушённый #9d968a, акцент лайм #d7ff3a, редкий томат #ff5a36.
Текста в SVG нет, внешних ресурсов нет, свечений и градиентов нет (зерно feTurbulence только на статике).

hero.svg     1200x560. Баннер шапки, preserveAspectRatio slice: background-size:cover; center, либо
             <img style="object-fit:cover">. Слева сверху пусто под заголовок. Бутылки смещены к центру,
             на телефоне (высота 220-300px) в кадре. Анимация лишь лёгкая: пар и покачивание стикера.
bg.svg       512x512 бесшовный: бумажное зерно + едва заметный полутон. background:#11100e url(art/bg.svg).
sprite.svg   Иконки 24x24, currentColor, линия 2px «от руки»: ic-cart ic-search ic-filter ic-menu ic-plus
             ic-minus ic-check ic-spark (молния) ic-flame ic-bottle ic-tg.
             <svg><use href="art/sprite.svg#ic-cart"/></svg> (тот же origin) или вставить спрайт в DOM.
divider.svg  600x24. Рваная лаймовая лента; background center/contain no-repeat или <img> на всю ширину.
badge-new.svg      48x48 круглый лайм-штамп (наклон -5°).
badge-reserve.svg  48x48 прямоугольный бумажный штамп с галочкой (+3°).
badge-sale.svg     48x48 круглый томатный штамп со знаком процента (+5°).
             Ставить <img width="24..36">; тень и наклон уже внутри, свой rotate не нужен.
empty.svg    240x180. Пустая банка с вопросом (пустой поиск/корзина).
fx.js        ../fx.js: window.StudioFX={start(),stop(),running}. Canvas #studioFx fixed, z-index:0,
             pointer-events:none, 12-25 тихих частиц-«пылинок» (лайм/тёплый белый). Контенту нужен
             position:relative; z-index:1. Выкл.: localStorage["napivo-fx"]="off"; reduced-motion = статичный кадр.
