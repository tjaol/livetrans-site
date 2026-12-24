// 首页的原文 / 译文切换示意
const box = document.getElementById('demo'), state = document.getElementById('state');
function show(lang) {
  box.dataset.lang = lang; box.lang = lang === 'en' ? 'en' : 'zh-CN';
  for (const el of box.querySelectorAll('[data-en]')) el.innerHTML = el.dataset[lang];
  state.textContent = lang === 'en' ? '翻译' : '变回原文';
}
document.getElementById('toggle').addEventListener('click', () => show(box.dataset.lang === 'en' ? 'zh' : 'en'));
box.addEventListener('click', (e) => e.preventDefault());
show('en');
