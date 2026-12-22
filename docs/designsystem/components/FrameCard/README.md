# FrameCard

ロゴと同じ、6px の黒い太枠の右上に枠で切れた歯車を置いた箱。いちばん強い強調。

- **1画面に2組まで**（横に並んだ同じ組は1組と数える）。短い班紹介、JOIN への誘導など。
- 中身は「題・短い説明」。説明は3行まで。
- 題の上に飾りの英字ラベル（`MECHANICAL` など）は置かない（v0.3 で廃止）。題は日本語で書く。
- リンクにするときは箱全体を `a` にする。ホバーで白黒が反転する。
- 角は丸めない。影を付けない。中に別の枠を入れない。

```html
<a class="tr-frame" href="/about/">
  <svg class="tr-frame__gear" aria-hidden="true" viewBox="-52 -52 104 104">…歯車（8枚歯）…</svg>
  <h3 class="tr-frame__title">設計班</h3>
  <p class="tr-frame__text">3DCADで機構を設計し、工作機械で形にします。</p>
</a>
```

歯車の SVG は、サイトでは `src/components/Gear.astro`、見本では `preview.html` にある形をそのまま使う（描き直さない）。色は CSS が付ける。

横に並べるときは `tr-grid` で包む。使う側が決めるもの：題、説明、リンク先。
