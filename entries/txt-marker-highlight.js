registerEntry({
  id: '#trrv5u',
  category: 'txt',
  title: 'Выделение маркером',
  tags: ['text', 'highlight', 'marker', 'accent', 'css'],
  weight: 'css',
  description: 'Фраза подчёркивается «маркером», который прочёркивается при наведении — акцент для лидов и заголовков. Один градиент плюс анимация background-size, без библиотек.',
  i18n: {
    en: {
      title: 'Marker highlight',
      description: 'A phrase gets underlined by a "marker" that strokes in on hover — an accent for leads and headings. One gradient plus a background-size animation, no libraries.',
      demo: {
        pre: 'Обычный текст, а потом ',
        phrase: 'важный фрагмент',
        post: ' — и вот акцент.',
      },
    },
  },
  demo: {
    pre: 'Обычный текст, а потом ',
    phrase: 'важный фрагмент',
    post: ' — и вот акцент.',
  },
  html: '<p class="trrv5u-line">{{pre}}<mark class="trrv5u-mark">{{phrase}}</mark>{{post}}</p>',
  css: [
    '.trrv5u-line { margin: 0; max-width: 340px; color: #e8eaf0; font: 500 18px/1.6 system-ui, sans-serif; }',
    '.trrv5u-mark {',
    '  color: inherit; background: none;',
    '  background-image: linear-gradient(100deg, rgba(255, 209, 102, .65), rgba(255, 209, 102, .45));',
    '  background-repeat: no-repeat;',
    '  background-position: 0 92%;',
    '  background-size: 0% 40%;',
    '  transition: background-size .45s cubic-bezier(.22, .61, .36, 1);',
    '}',
    '.trrv5u-line:hover .trrv5u-mark { background-size: 100% 40%; }',
  ].join('\n'),
  js: null,
});