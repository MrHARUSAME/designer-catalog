registerEntry({
  id: '#l4k8vn',
  category: 'loader',
  title: 'Вращение вокруг центра',
  tags: ['loader', 'spinner', 'rotation', 'css'],
  weight: 'css',
  description: 'Кольцо с зазором ровно вращается вокруг своей оси — базовый спиннер загрузки. Дешевле индикаторов с тенью: один transform на кадр.',
  i18n: {
    en: {
      title: 'Center rotation',
      description: 'A ring with a gap spins evenly around its own axis — the basic loading spinner. Cheaper than shadowed indicators: one transform per frame.',
    },
  },
  demo: null,
  html: '<span class="l4k8vn-ring"></span>',
  css: [
    '.l4k8vn-ring {',
    '  width: 46px; height: 46px; border-radius: 50%;',
    '  border: 3px solid #2a2f3a; border-top-color: #6a5cff;',
    '  animation: l4k8vn-spin 1s linear infinite;',
    '}',
    '@keyframes l4k8vn-spin {',
    '  0% { transform: rotate(0deg); }',
    '  100% { transform: rotate(360deg); }',
    '}',
  ].join('\n'),
  js: null,
});
