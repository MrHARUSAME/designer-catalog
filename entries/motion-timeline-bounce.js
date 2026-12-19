registerEntry({
  id: '#m2v7qa',
  category: 'motion',
  title: 'Таймлайн с прыжками (anime.js sequence)',
  tags: ['anime', 'timeline', 'sequence', 'bounce'],
  weight: 'js',
  description: 'Цепочка ключевых кадров — подскок, поворот, нажатие — играет одной секвенцией: так строят фирменные анимации логотипов. anime.timeline() с offset-ами; библиотека 17 КБ.',
  i18n: {
    en: {
      title: 'Timeline with bounces (anime.js sequence)',
      description: 'A chain of keyframes — hop, spin, press — plays as one sequence, the way signature logo animations are built. anime.timeline() with offsets; 17 KB library.',
    },
  },
  html: '<div class="m2v7qa-stage"><span class="m2v7qa-chip">✦</span></div>',
  css: [
    '.m2v7qa-stage { display: flex; align-items: center; justify-content: center; height: 120px; }',
    '.m2v7qa-chip {',
    '  display: inline-flex; align-items: center; justify-content: center;',
    '  width: 56px; height: 56px; border-radius: 16px;',
    '  background: linear-gradient(135deg, #ffd166, #fb7185);',
    '  color: #0b0c10; font-size: 24px;',
    '}',
  ].join('\n'),
  js: [
    'if (!window.anime) throw new Error("anime.js не загружен");',
    'const chip = root.querySelector(".m2v7qa-chip");',
    'anime.timeline({ loop: true })',
    '  .add({ targets: chip, translateY: [-28, 0], duration: 450, easing: "easeInQuad" })',
    '  .add({ targets: chip, scaleX: [1, 1.25, 1], scaleY: [1, .75, 1], duration: 180, easing: "easeOutQuad" }, "-=60")',
    '  .add({ targets: chip, rotate: [0, 180], duration: 400, easing: "easeInOutQuad" })',
    '  .add({ targets: chip, rotate: 180, translateY: [0, -10, 0], duration: 500, easing: "easeOutElastic(1, .5)" }, "+=300");',
  ].join('\n'),
});