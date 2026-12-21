// HOME のヒーローの文字の動き。HOME を開くたびに動かす。
//   歯車のカーソルで文字を範囲選択 → 選んだ枠と右上の歯車がロゴの形になる → 縮んでヘッダーのロゴに収まる
// 動かすかどうかは index.astro のヒーローの先頭のスクリプトが決め、data-intro="wait" を付ける。
// 動いている間もスクロールや操作はそのままできる。画面の幅が変わったときと、スマホのメニューを開いたときだけ、すぐ完成形にする。

const DURATION = 2300;

// ロゴの寸法（tomirobo-yoko-black.svg のマーク部分。504 四方、枠の太さ 36、歯車の中心は枠の内側の右上の角）
const MARK = 504;
const FRAME = 36;
const GEAR_RADIUS = 210.44;
const LOGO_TR =
  'M160.3 309.3V448.1H102.4V309.3H58.0V253.4H204.5V309.3Z M283.8 305.8V448.1H225.9V253.4H300.2Q334.1 253.4 352.8 270.2Q373.6 289.1 373.6 318.0Q373.6 347.5 347.8 367.8L381.2 448.1H320.4L292.3 385.3V335.3H296.9Q315.2 335.3 315.2 319.6Q315.2 305.8 294.0 305.8Z';

/** ロゴの歯車の、枠で切れる前の形（8枚歯。原点が中心） */
function gearPath(): string {
  const body = 144.05;
  const hole = 79.2;
  const tooth = [[-41.49, -137.95], [-28.76, -GEAR_RADIUS], [28.76, -GEAR_RADIUS], [41.49, -137.95]];
  const points = (i: number) => {
    const c = Math.cos((i * Math.PI) / 4);
    const s = Math.sin((i * Math.PI) / 4);
    return tooth.map(([x, y]) => `${(x * c - y * s).toFixed(2)} ${(x * s + y * c).toFixed(2)}`).join('L');
  };
  const teeth = Array.from({ length: 8 }, (_, i) => points(i)).join(`A${body} ${body} 0 0 1 `);
  return `M${teeth}A${body} ${body} 0 0 1 ${points(0).split('L')[0]}ZM${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** t が from から to へ進む間に 0 → 1 */
const seg = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const inOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const out = (k: number) => 1 - (1 - k) ** 4;

function svg<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>, parent?: Element) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  set(node, attrs);
  parent?.append(node);
  return node;
}
function set(node: Element, attrs: Record<string, string | number>) {
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
}

/** 枠と歯車を描く層。ヘッダーの上は黒、写真の上は白で描くため2枚重ねる */
function createLayer(root: SVGSVGElement, id: string, color: string) {
  const area = svg('rect', {}, svg('clipPath', { id: `${id}-area` }, root));
  const inner = svg('rect', {}, svg('clipPath', { id: `${id}-inner` }, root));
  const group = svg('g', { 'clip-path': `url(#${id}-area)`, style: `color: var(${color})` }, root);
  const selection = svg('rect', { style: 'fill: var(--ai-light)' }, group);
  const frame = svg('rect', { fill: 'none', stroke: 'currentColor' }, group);
  const d = gearPath();
  const cursor = svg('path', { d, fill: 'currentColor', 'fill-rule': 'evenodd' }, group);
  const cropped = svg('path', { d, fill: 'currentColor', 'fill-rule': 'evenodd' }, svg('g', { 'clip-path': `url(#${id}-inner)` }, group));
  return { area, inner, selection, frame, cursor, cropped };
}

function start(hero: HTMLElement, copy: HTMLElement, header: HTMLElement, logo: HTMLElement) {
  // 位置はすべてページの左上から測る。描く層もページと一緒に流れるので、途中でスクロールしてもずれない
  const box = (rect: DOMRect) => ({ x: rect.left + scrollX, y: rect.top + scrollY, w: rect.width, h: rect.height });
  const text = document.createRange();
  text.selectNodeContents(copy);
  const width = document.documentElement.clientWidth;
  const h1 = box(copy.getBoundingClientRect());
  const line = box(text.getBoundingClientRect());
  // ヘッダーはスクロール中に画面の上で待っているので、ページの一番上にあるときの位置に直す
  const headerRect = header.getBoundingClientRect();
  const logoRect = logo.getBoundingClientRect();
  const mark = { x: logoRect.left, y: logoRect.top - headerRect.top, h: logoRect.height };
  const unit = mark.h / MARK;
  const heroBox = box(hero.getBoundingClientRect());
  const headerBottom = header.clientHeight;
  const bottom = heroBox.y + heroBox.h;

  // 選ぶ範囲：文字のまわりに少し余白をとり、右は歯車の分だけ広げる
  const pad = Math.min(24, h1.x * 0.6);
  const from = { x: h1.x - pad, y: h1.y + h1.h + pad };
  const gearSize = (h1.h + pad * 2) * 0.3;
  const to = { x: Math.min(line.x + line.w + gearSize * 1.05, width - h1.x * 0.45), y: h1.y - pad };

  const root = svg('svg', { class: 'tr-hero-intro', 'aria-hidden': 'true', width, height: bottom });
  // ロゴの枠と歯車を隠し、TR だけ残す
  const cover = svg('g', { transform: `translate(${mark.x} ${mark.y}) scale(${unit})` }, root);
  svg('rect', { x: -12, y: -12, width: MARK + 24, height: MARK + 24, style: 'fill: var(--paper)' }, cover);
  svg('path', { d: LOGO_TR, style: 'fill: var(--ink)' }, cover);
  const onHeader = createLayer(root, 'intro-header', '--ink');
  const onPhoto = createLayer(root, 'intro-photo', '--on-ai');
  set(onHeader.area, { x: 0, y: 0, width, height: headerBottom });
  set(onPhoto.area, { x: 0, y: headerBottom, width, height: bottom - headerBottom });

  // 囲んでいる間に薄く見える下書きの文字
  const draft = document.createElement('div');
  draft.className = 'tr-hero__copy tr-hero__draft';
  draft.setAttribute('aria-hidden', 'true');
  draft.innerHTML = copy.innerHTML;
  draft.style.left = `${copy.offsetLeft}px`;
  draft.style.top = `${copy.offsetTop}px`;
  copy.after(draft);
  document.body.append(root);

  const show = (node: HTMLElement, left: number, top: number, right: number, low: number) => {
    node.style.clipPath = `polygon(${left}px ${top}px, ${right}px ${top}px, ${right}px ${low}px, ${left}px ${low}px)`;
  };

  function draw(t: number) {
    const appear = out(seg(t, 0, 220)); // カーソルが出る
    const drag = inOut(seg(t, 260, 1060)); // 範囲を選ぶ
    const decide = out(seg(t, 1120, 1420)); // 点線が太い枠に、カーソルが枠で切れた歯車に変わる
    const shrink = inOut(seg(t, 1660, 2240)); // ロゴへ縮む

    const x = mix(from.x, to.x, drag);
    const y = mix(from.y, to.y, drag);
    const left = mix(from.x, mark.x, shrink);
    const right = mix(x, mark.x + MARK * unit, shrink);
    const top = mix(y, mark.y, shrink);
    const low = mix(from.y, mark.y + MARK * unit, shrink);
    const stroke = mix(mix(2, 6, decide), FRAME * unit, shrink);
    const radius = mix(mix(15, gearSize, decide), GEAR_RADIUS * unit, shrink) * appear;
    const corner = { x: right - stroke, y: top + stroke };
    const gear = (gx: number, gy: number) => `translate(${gx} ${gy}) rotate(${-270 * drag}) scale(${radius / GEAR_RADIUS})`;

    show(draft, from.x - h1.x, y - h1.y, x - h1.x, from.y - h1.y);
    draft.style.opacity = String(1 - seg(t, 1300, 1400));
    show(copy, -pad, -pad, mix(-pad, line.w + pad * 2, inOut(seg(t, 1060, 1380))), h1.h + pad);

    const rect = { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, low - top) };
    const inset = (by: number) => ({ x: left + by, y: top + by, width: Math.max(0, rect.width - by * 2), height: Math.max(0, rect.height - by * 2) });
    for (const layer of [onHeader, onPhoto]) {
      set(layer.selection, { ...rect, opacity: 0.16 * (1 - seg(t, 1120, 1500)) });
      set(layer.frame, { ...inset(stroke / 2), 'stroke-width': stroke, 'stroke-dasharray': decide > 0 ? 'none' : '8 5', opacity: drag > 0 ? 1 : 0 });
      set(layer.inner, inset(stroke));
      set(layer.cursor, { transform: gear(mix(x, corner.x, decide), mix(y, corner.y, decide)), opacity: 1 - decide });
      set(layer.cropped, { transform: gear(corner.x, corner.y), opacity: decide > 0 ? 1 : 0 });
    }
    // 説明文と「↓」は、文字が出てから見せる
    if (t >= 1700) hero.dataset.intro = 'text';
  }

  let frame = 0;
  const finish = () => {
    cancelAnimationFrame(frame);
    root.remove();
    draft.remove();
    copy.style.clipPath = '';
    delete hero.dataset.intro;
  };

  draw(0);
  hero.dataset.intro = 'play';
  let begin: number | undefined;
  const tick = (now: number) => {
    begin ??= now;
    const t = now - begin;
    // スマホではスクロールで高さだけ変わるので、幅だけを見る
    const resized = document.documentElement.clientWidth !== width;
    if (t >= DURATION || resized || header.dataset.menu === 'open') return finish();
    draw(t);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

export async function playHeroIntro() {
  const hero = document.querySelector<HTMLElement>('.tr-hero[data-intro="wait"]');
  const copy = hero?.querySelector<HTMLElement>('.tr-hero__copy');
  const header = document.querySelector<HTMLElement>('.tr-header');
  const logo = header?.querySelector<HTMLElement>('.tr-header__logo img');
  if (!hero || !copy || !header || !logo) return;
  // 裏のタブで開かれたときは、見えるようになってから始める
  if (document.hidden) await new Promise((done) => document.addEventListener('visibilitychange', done, { once: true }));
  // 文字の幅を測るので、見出しのフォントを少しだけ待つ。ページの切り替えの動きが終わるのも待つ
  const font = document.fonts.load(`800 100px ${getComputedStyle(copy).fontFamily}`, copy.textContent ?? '');
  await Promise.race([Promise.allSettled([font, window.introAfter]), new Promise((done) => setTimeout(done, 1000))]);
  // 待っている間に時間切れで完成形になったときは動かさない
  if (hero.dataset.intro !== 'wait') return;
  // ヒーローより下から始まったとき（再読み込みなど）も動かさない
  if (hero.getBoundingClientRect().bottom <= 0) {
    delete hero.dataset.intro;
    return;
  }
  start(hero, copy, header, logo);
}

declare global {
  interface Window {
    /** ページの切り替えの動きが終わるのを待つ（index.astro の先頭のスクリプトが入れる） */
    introAfter?: Promise<unknown>;
  }
}
