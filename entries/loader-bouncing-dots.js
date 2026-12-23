registerEntry({
  id: '#l5k7xm',
  category: 'loader',
  title: 'Прыгающие точки',
  tags: ['loader', 'dots', 'bounce', 'loop'],
  weight: 'css',
  description: 'Три точки прыгают по очереди — классический индикатор загрузки. Сдвинутые задержки гонят волну слева направо.',
  i18n: {
    en: {
      title: 'Bouncing dots',
      description: 'Three dots bounce in sequence — a classic loading indicator. Staggered delays send the wave left to right.',
    },
  },
  html: [
    '<div class="l5k7xm-dots">',
    '  <span class="l5k7xm-dot"></span><span class="l5k7xm-dot"></span><span class="l5k7xm-dot"></span>',
    '</div>',
  ].join('\n'),
  css: [
    '.l5k7xm-dots { display: flex; gap: 10px; align-items: flex-end; height: 48px; }',
    '.l5k7xm-dot {',
    '  width: 14px; height: 14px; border-radius: 50%;',
    '  background: #7dd3a0;',
    '  animation: l5k7xm-hop 1.2s ease-in-out infinite;',
    '}',
    '.l5k7xm-dot:nth-child(2) { animation-delay: .15s; }',
    '.l5k7xm-dot:nth-child(3) { animation-delay: .3s; }',
    '@keyframes l5k7xm-hop {',
    '  0%, 60%, 100% { transform: translateY(0); opacity: .5; }',
    '  30% { transform: translateY(-18px); opacity: 1; }',
    '}',
  ].join('\n'),
  js: null,
});