registerEntry({
  id: '#t7x4qa',
  category: 'txt',
  title: 'Эффект печатной машинки',
  tags: ['typewriter', 'typing', 'caret', 'js'],
  weight: 'js',
  description: 'Текст печатается посимвольно рядом с мигающим кареткой-курсором. Живой акцент для подзаголовков и статусов; интервал очищается при перемонтировании демо.',
  i18n: {
    en: {
      title: 'Typewriter effect',
      description: 'The text types itself out character by character next to a blinking caret. A living accent for subtitles and statuses; its timer is cleaned up on remount.',
    },
  },
  html: '<span class="t7x4qa-text"></span><span class="t7x4qa-caret"></span>',
  css: [
    '.t7x4qa-text { font: 600 20px/1.4 ui-monospace, Consolas, monospace; color: #e8eaf0; }',
    '.t7x4qa-caret {',
    '  display: inline-block; width: 2px; height: 1.2em;',
    '  margin-left: 3px; vertical-align: text-bottom;',
    '  background: #ffd166; animation: t7x4qa-blink 1s steps(1) infinite;',
    '}',
    '@keyframes t7x4qa-blink { 50% { opacity: 0; } }',
  ].join('\n'),
  js: [
    "const textEl = root.querySelector('.t7x4qa-text');",
    'const phrase = "Скорость — это уважение к пользователю.";',
    'let i = 0;',
    'const timer = setInterval(() => {',
    '  textEl.textContent = phrase.slice(0, ++i);',
    '  if (i >= phrase.length) clearInterval(timer);',
    '}, 45);',
    'return () => clearInterval(timer);',
  ].join('\n'),
});