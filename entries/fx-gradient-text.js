registerEntry({
  id: '#v982bf',
  category: 'fx',
  title: 'Переливающийся градиентный текст',
  tags: ['text', 'gradient', 'shine', 'css'],
  weight: 'css',
  description: 'Заголовок переливается градиентом — готовый акцент для героя секции. background-clip: text плюс один бесконечный keyframe; текст остаётся выбираемым.',
  i18n: {
    en: {
      title: 'Shimmering gradient text',
      description: 'The headline shimmers with a gradient — a ready accent for a section hero. background-clip: text plus one infinite keyframe; the text stays selectable.',
      demo: { title: 'Shimmering headline' },
    },
  },
  demo: { title: 'Переливающийся заголовок' },
  html: '<h2 class="v982bf-text">{{title}}</h2>',
  css: [
    '.v982bf-text {',
    '  margin: 0; font: 800 30px/1.25 system-ui, sans-serif;',
    '  background: linear-gradient(90deg, #ffd166, #ef476f, #06d6a0, #ffd166);',
    '  background-size: 200% 100%;',
    '  -webkit-background-clip: text; background-clip: text;',
    '  color: transparent;',
    '  animation: v982bf-slide 6s linear infinite;',
    '}',
    '@keyframes v982bf-slide { to { background-position: 200% 0; } }',
  ].join('\n'),
  js: null,
});