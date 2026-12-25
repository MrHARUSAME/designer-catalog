registerEntry({
  id: '#l4n7cq',
  category: 'loader',
  title: 'Сегментный лоадер',
  tags: ['loader', 'spinner', 'ring', 'css'],
  weight: 'css',
  description: 'Кольцевой лоадер из конического градиента: дуга тикает дискретными шагами, ядро пульсирует. Чистый CSS — без JS и картинок.',
  i18n: {
    en: {
      title: 'Segment ring loader',
      description: 'A ring loader built from a conic gradient: the arc ticks in discrete steps while the core pulses. Pure CSS — no JS, no images.',
    },
  },
  html: '<div class="l4n7cq-stage"><div class="l4n7cq-ring"></div></div>',
  css: [
    '.l4n7cq-stage { width: 100%; height: 170px; display: flex; align-items: center; justify-content: center; border-radius: 14px; background: radial-gradient(120% 120% at 50% 0%, #10162e 0%, #090c18 70%); }',
    '.l4n7cq-ring { position: relative; width: 92px; height: 92px; border-radius: 50%; background: conic-gradient(from -90deg, #8ab4ff 0 268deg, rgba(138, 180, 255, 0.14) 268deg 360deg); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px)); mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 8px)); animation: l4n7cq-spin 1.2s steps(12, end) infinite; }',
    '.l4n7cq-ring::after { content: ""; position: absolute; inset: 35px; border-radius: 50%; background: #8ab4ff; box-shadow: 0 0 16px rgba(138, 180, 255, 0.8); animation: l4n7cq-pulse 1.2s ease-in-out infinite; }',
    '@keyframes l4n7cq-spin { to { transform: rotate(360deg); } }',
    '@keyframes l4n7cq-pulse { 0%, 100% { transform: scale(0.5); opacity: 0.45; } 50% { transform: scale(1); opacity: 1; } }',
  ].join('\n'),
  js: null,
});