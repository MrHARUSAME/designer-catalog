registerEntry({
  id: '#3k7w2n',
  category: '3d',
  title: 'Монета',
  tags: ['3d', 'rotate', 'coin', 'loop'],
  weight: 'css',
  description: 'Монета вращается вокруг вертикальной оси — простой пример объёма без картинок. Перспектива задаётся контейнеру, иначе вращение выглядит плоским.',
  i18n: {
    en: {
      title: 'Spinning coin',
      description: 'The coin spins around its vertical axis — a simple volume demo without images. Perspective goes on the container, otherwise the spin looks flat.',
    },
  },
  html: [
    '<div class="th3k7w2n-scene">',
    '  <div class="th3k7w2n-coin"></div>',
    '</div>',
  ].join('\n'),
  css: [
    '.th3k7w2n-scene { perspective: 600px; width: 120px; height: 120px; }',
    '.th3k7w2n-coin {',
    '  width: 120px; height: 120px; border-radius: 50%;',
    '  background: radial-gradient(circle at 35% 30%, #ffe9a8, #f4b942 45%, #b97e1e 78%, #8a5c14);',
    '  box-shadow: inset 0 0 0 6px rgba(255, 235, 170, .3), 0 10px 24px rgba(0, 0, 0, .45);',
    '  animation: th3k7w2n-spin 2.6s linear infinite;',
    '}',
    '@keyframes th3k7w2n-spin {',
    '  from { transform: rotateY(0deg); }',
    '  to { transform: rotateY(360deg); }',
    '}',
  ].join('\n'),
  js: null,
});