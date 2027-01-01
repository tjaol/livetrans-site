// 首页的演示动画。每个演示是一段按顺序走的剧本，只在看得见的时候播放，可以暂停。
// 系统设置了“减少动态效果”时不自动播放，页面上直接是最后的样子。
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STOP = Symbol('stop');
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

if (/Mac/.test(navigator.platform)) for (const key of all('[data-ctrl]')) key.textContent = 'Control';

// el：演示在哪里；name：给读屏软件念的名字；watch：看得见它才播放；only：只在这种屏幕宽度下播放
function scene(el, name, script, { watch = el, threshold = 0.3, only } = {}) {
  let stop = null, paused = STILL, seen = false;
  const button = document.createElement('button');
  button.type = 'button';
  const paint = () => {
    button.className = paused ? 'pp paused' : 'pp';
    button.ariaLabel = `${paused ? '播放' : '暂停'}动画：${name}`;
  };
  async function play() {
    if (stop) return;
    let cancel;
    stop = () => { stop = null; cancel(); };
    const wait = (ms) => new Promise((ok, no) => {
      const timer = setTimeout(ok, ms);
      cancel = () => { clearTimeout(timer); no(STOP); };
    });
    try { for (;;) await script(wait); } catch (e) { if (e !== STOP) throw e; }
  }
  const sync = () => (seen && !paused && !document.hidden && (!only || only.matches) ? play() : stop?.());
  const pause = (value) => { paused = value; paint(); sync(); };
  button.addEventListener('click', () => pause(!paused));
  document.addEventListener('visibilitychange', sync);
  only?.addEventListener('change', sync);
  new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; sync(); }, { threshold }).observe(watch);
  paint();
  el.append(button);
  return { pause, seen: () => seen, restart: () => { stop?.(); pause(false); } };
}

// 依次按下几个键，到最后一个按下时做 then，再一起松开
async function press(wait, keys, then) {
  for (const key of keys) { key.classList.add('down'); await wait(150); }
  then();
  await wait(320);
  lift(keys);
}
const lift = (keys) => keys.forEach((key) => key.classList.remove('down'));

// 回到开头时直接换，不播放倒退的过程
function cut(el, reset) {
  el.classList.add('cut');
  reset();
  el.getBoundingClientRect();
  el.classList.remove('cut');
}

// 鼠标移到 target 上，fx、fy 是落在它的哪个位置（0 到 1）
function point(box, target, fx = 0.5, fy = 0.6) {
  const from = box.getBoundingClientRect(), to = target.getBoundingClientRect();
  const cursor = $('.cur', box);
  cursor.style.transform = `translate(${to.left - from.left + to.width * fx - 5}px,${to.top - from.top + to.height * fy - 3}px)`;
  return cursor;
}
async function click(wait, cursor, target) {
  cursor.classList.add('hit'); target.classList.add('hit');
  await wait(170);
  cursor.classList.remove('hit'); target.classList.remove('hit');
}

// 首屏：按一次变中文，再按一次变回来
{
  const el = $('#hero-demo'), button = $('#hero-keys'), say = $('#hero-say'), keys = all('kbd', button);
  const show = (zh) => {
    el.classList.toggle('zh', zh);
    say.textContent = zh ? '整页变成中文了。再按一次，变回英文' : '变回英文了。再按一次，又变成中文';
  };
  const demo = scene(el, '按快捷键翻译整页', async (wait) => {
    lift(keys);
    if (el.classList.contains('zh')) { await wait(900); await press(wait, keys, () => show(false)); await wait(2400); }
    say.textContent = '按下这三个键';
    await wait(1500);
    await press(wait, keys, () => show(true));
    await wait(4800);
    await press(wait, keys, () => show(false));
    await wait(2400);
  }, { watch: button, threshold: 0.6 });
  // 访客自己按：不再自动播放，听访客的
  const turn = () => {
    demo.pause(true);
    lift(keys);
    show(!el.classList.contains('zh'));
    button.ariaPressed = String(el.classList.contains('zh'));
    const { top, bottom } = $('.win', el).getBoundingClientRect();
    if (innerHeight - top < Math.min(260, bottom - top)) el.scrollIntoView({ block: 'end' }); // 网页还在屏幕下面，露出来
  };
  button.addEventListener('click', turn);
  button.addEventListener('focus', () => { if (button.matches(':focus-visible')) demo.pause(true); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !e.ctrlKey || !e.shiftKey || !demo.seen()) return;
    e.preventDefault();
    if (e.repeat) return;
    turn();
    keys.forEach((key) => key.classList.add('down'));
    setTimeout(lift, 180, keys);
  });
}

// 第一步：从商店安装，下载翻译模型
async function install(wait) {
  const box = $('#step1 .sheet'), add = $('.add', box), get = $('.setup .get', box);
  cut(box, () => { box.classList.remove('load', 'ok'); box.classList.add('store'); });
  const cursor = point(box, box, 0.85, 0.95);
  await wait(500);
  cursor.classList.add('on');
  point(box, add);
  await wait(950);
  await click(wait, cursor, add);
  await wait(250);
  box.classList.remove('store');
  await wait(1000);
  point(box, get);
  await wait(900);
  await click(wait, cursor, get);
  box.classList.add('load');
  await wait(600);
  cursor.classList.remove('on');
  await wait(1400);
  box.classList.add('ok');
  await wait(1500);
}

// 第二步：整页翻译，点开的下一页也跟着翻译
async function translate(wait) {
  const box = $('#step2 .sheet'), link = $('.one [lang^=zh] u', box), two = $('.two', box), keys = all('kbd', box);
  lift(keys);
  cut(box, () => { box.classList.remove('zh', 'next'); two.classList.add('raw'); });
  const cursor = point(box, box, 0.85, 0.95);
  cursor.classList.remove('on');
  await wait(1000);
  await press(wait, keys, () => box.classList.add('zh'));
  await wait(1400);
  cursor.classList.add('on');
  point(box, link);
  await wait(950);
  await click(wait, cursor, link);
  box.classList.add('next');
  await wait(800);
  two.classList.remove('raw');
  cursor.classList.remove('on');
  await wait(2200);
}

// 第三步：选中一句，单按 Ctrl
async function pick(wait) {
  const box = $('#step3 .sheet'), text = $('.pick', box), keys = all('kbd', box);
  lift(keys);
  cut(box, () => box.classList.remove('picked', 'tipped'));
  const cursor = point(box, text, 0, 0.3);
  await wait(400);
  cursor.classList.add('on');
  await wait(700);
  box.classList.add('picked');
  point(box, text, 0.72, 0.8);
  await wait(1250);
  await press(wait, keys, () => box.classList.add('tipped'));
  await wait(2400);
  cursor.classList.remove('on');
}

// 宽屏幕：三步排成一行，一步一步播，点哪张就从哪张开始。窄屏幕：看到哪张播哪张
{
  const cards = all('.cards li'), steps = [install, translate, pick];
  const wide = matchMedia('(min-width: 981px)'), narrow = matchMedia('(max-width: 980px)');
  let now = 0;
  const light = (n) => cards.forEach((card, i) => card.classList.toggle('on', i === n));
  const row = scene($('.steps'), '三步怎么用', async (wait) => {
    while (now < steps.length) { light(now); await steps[now](wait); now++; }
    now = 0;
    light(-1);
    await wait(1800);
  }, { only: wide });
  wide.addEventListener('change', () => light(-1));
  cards.forEach((card, i) => {
    scene($('.mini', card), `第${'一二三'[i]}步`, async (wait) => { await steps[i](wait); await wait(1600); }, { only: narrow });
    card.addEventListener('click', () => { if (wide.matches && !String(getSelection())) { now = i; row.restart(); } });
  });
}

// LLM 校对：一句一句检查，有错的改掉
{
  const el = $('#llm-demo'), rows = all('.row', el);
  scene(el, 'AI 改正译错的句子', async (wait) => {
    cut(el, () => rows.forEach((row) => row.classList.remove('now', 'done')));
    await wait(1600);
    for (const row of rows) {
      row.classList.add('now');
      await wait(1100);
      row.classList.add('done');
      await wait(900);
      row.classList.remove('now');
    }
    await wait(5600);
  });
}

// 代码和链接不动
{
  const win = $('#docs-demo .win'), keys = all('#docs-demo kbd');
  scene($('#docs-demo'), '代码不翻译', async (wait) => {
    lift(keys);
    cut(win, () => win.classList.remove('zh', 'lit'));
    await wait(1600);
    await press(wait, keys, () => win.classList.add('zh'));
    await wait(800);
    win.classList.add('lit');
    await wait(4800);
  });
}
