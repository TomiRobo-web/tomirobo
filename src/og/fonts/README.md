# OGP 画像用のフォント

NEWS 記事の OGP 画像（`src/og/`）を作るときだけ使うフォントです。サイト共通の画像（`public/images/ogp.png`）は文字を組まないので使いません。`public/` の外に置いているので、サイトでは配信されません。
サイトの画面に使うフォントは、これまでどおり Google Fonts から読み込みます（`src/layouts/BaseLayout.astro`）。

どれも SIL Open Font License 1.1 です。ライセンス原文を同じフォルダーに置いています。

| ファイル | 用途 | 取得元 | ライセンス | SHA-256 |
|---|---|---|---|---|
| `MPLUS1-ExtraBold.ttf` | 題の和文（800） | https://raw.githubusercontent.com/coz-m/MPLUS_FONTS/master/fonts/MPLUS1/ttf/MPLUS1-ExtraBold.ttf | `OFL-MPLUS1.txt` | `0b827ab999e9895995229ec6053b76023c284a0fa4360b0385e93075f3517cbc` |
| `MPLUS1-Medium.ttf` | 日付の行の和文（500。「日付不明」「年度」） | https://raw.githubusercontent.com/coz-m/MPLUS_FONTS/master/fonts/MPLUS1/ttf/MPLUS1-Medium.ttf | `OFL-MPLUS1.txt` | `f352e55d7d7bdf75d2c0a96832134792806d600d4ca80347877f9e664df80577` |
| `ChakraPetch-Bold.ttf` | 題の英数字（実体は 700。800 として登録） | https://raw.githubusercontent.com/google/fonts/main/ofl/chakrapetch/ChakraPetch-Bold.ttf | `OFL-ChakraPetch.txt` | `65fbf76d95651697275e19db4d717c0e95a789ddd3476478b05292104db278a0` |
| `IBMPlexMono-Medium.ttf` | 日付の数字（500） | https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Medium.ttf | `OFL-IBMPlexMono.txt` | `a9b4c49bb299e05b5f6c481e7fb5e78943d2793249a0c8874ab574a2d1ea6755` |

ライセンス原文:

| ファイル | 取得元 | SHA-256 |
|---|---|---|
| `OFL-MPLUS1.txt` | https://raw.githubusercontent.com/coz-m/MPLUS_FONTS/master/OFL.txt | `04971e3fcee60b247395150d93b3616f6a0b092572332c96187b472976553abc` |
| `OFL-ChakraPetch.txt` | https://raw.githubusercontent.com/google/fonts/main/ofl/chakrapetch/OFL.txt | `13831d02389d917d22fcfa6c79f98f8acbf61d230add0e73a4d4dc5f3bfb9e56` |
| `OFL-IBMPlexMono.txt` | https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/OFL.txt | `37784b44044a4ffd9256702b7c0982c37e5c8887ba90c6dca0479aea93dc898d` |

- 取得日: 2026-12-22。
- `OFL-IBMPlexMono.txt` は取得元が CRLF 改行のため、リポジトリの決まり（`.gitattributes` の `eol=lf`）に合わせて LF にしてあります（本文は同じ）。上の SHA-256 は LF にした後の値です（取得元のままの値は `7e6b2818edbd8f6a01ae80641cc8f16a51080d08fb4e532be3a0b6f74adb07da`）。
- フォントを差し替えたら、この表の SHA-256 を直し、`npm test` と `npm run build` で画像を確かめてください。
