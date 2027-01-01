# wgpui-kit

**GPU-accelerated hybrid immediate/retained UI toolkit for [ErisScript](https://github.com/ErisScript/erisscript), built on [`eris-wgpu`](https://github.com/ErisScript/eris-wgpu) (WebGPU).**

Inspired by GPUI / WGPUI Kit, `wgpui-kit` combines retained reactive state (`Entity<T>`, `FocusManager`, `ActionRegistry`, `InputState`, `ListState`, `TabState`, `ToastQueue`), a flex layout & hit-testing engine, neutral Zinc shadcn-inspired Light/Dark themes, and **30+ styled components** that work identically with **zero-VDOM JSX** and **fluent chained methods**.

![wgpui-kit showcase](docs/images/wgpui_kit_showcase.png)

## Installation / インストール

Add `wgpui-kit` to your `eris.toml`:

```toml
[dependencies]
wgpui-kit = "0.1.0"
eris-wgpu = "0.3.0"
```

Then install dependencies (no C compiler required — uses prebuilt `eris-wgpu`):

```bash
eris install -r eris.toml
bash "${ERIS_HOME:-$HOME/.eris}/store/registry/eris-wgpu-0.3.0/scripts/fetch-prebuilt.sh"
```

## Minimal Examples / 最小サンプル

### 1. JSX Syntax

```tsx
import { VStack, Card, HStack, Button, Badge, Text } from "wgpui-kit";

const ui = (
  <VStack width={400} height={200} p={16} gap={10}>
    <Card>
      <Text text="Hello wgpui-kit" />
      <HStack gap={8}>
        <Button label="Apply" variantName="primary" />
        <Badge label="v0.1.0" variantName="outline" />
      </HStack>
    </Card>
  </VStack>
);
```

### 2. Chained Method Syntax + Headless PNG Capture

```ts
import { vstack, card, hstack, button, badge, text, wgpuiInit, WindowOptions } from "wgpui-kit";

const ui = vstack().w(400.0).h(200.0).p(16.0).gap(10.0)
  .child(
    card()
      .child(text("Hello wgpui-kit"))
      .child(hstack().gap(8.0)
        .child(button("Apply").variantName("primary"))
        .child(badge("v0.1.0").variantName("outline"))
      )
  );

const app = wgpuiInit();
const win = app.openWindow(new WindowOptions("Demo", 400, 200));
win.captureToPng(ui, "out.png");
```

### 3. Reactive `Entity<T>` + `onClick` + Live OS Window

```ts
import { createEntity, vstack, heading, button, wgpuiInit, WindowOptions } from "wgpui-kit";

const count = createEntity<int>(0);
const app = wgpuiInit();

app.runWindow(new WindowOptions("Counter", 360, 200), () =>
  vstack().p(24.0).gap(16.0)
    .child(heading(`Count: ${count.read()}`))
    .child(button("Increment").w(140.0).onClick((): void => {
      count.update((v: int): int => v + 1);
    }))
);
```

## Complete API Reference / 全エクスポート API 一覧

### 1. Color (`src/color.ers`)

| Symbol | Description |
| --- | --- |
| `Rgba` | 色値クラス（`r`, `g`, `b`, `a`: 0.0–1.0）。メソッド: `withAlpha(a)`, `blend(other, t)`, `lighten(amt)`, `darken(amt)`, `toHex(): string` |
| `rgba(r, g, b, a): Rgba` / `rgb(r, g, b): Rgba` | 0.0–1.0 の浮動小数点から `Rgba` を作成 |
| `rgba255(r, g, b, a): Rgba` | 0–255 の整数値から `Rgba` を作成 |
| `hexColor(hex: string): Rgba` | `#rgb` / `#rrggbb` / `#rrggbbaa` から `Rgba` をパース |
| `hsla(h, s, l, a): Rgba` | HSL 色空間（`h`: 0–360）から `Rgba` を作成 |
| `colorTransparent()` / `colorWhite()` / `colorBlack()` | 透明 / 白 / 黒のショートカット |

### 2. Theme & Sizes (`src/theme.ers`)

| Symbol | Description |
| --- | --- |
| `THEME_LIGHT` (`0`) / `THEME_DARK` (`1`) | テーマモード定数 |
| `SIZE_XS` (`0`) / `SIZE_SM` (`1`) / `SIZE_MD` (`2`) / `SIZE_LG` (`3`) | サイズトークン定数 |
| `ThemeColor` | Neutral Zinc 系カラートークン一式（`background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `accent`, `border`, `input`, `ring`, `danger`, `success`, `warning`, `info` ほか） |
| `Theme` | テーマ設定（`mode`, `colors`, `radiusSm/Md/Lg`, `fontSizeSm/Md/Lg`, `spacingUnit`） |
| `themeLight(): Theme` / `themeDark(): Theme` | 標準 Light / Dark（Zinc-950）テーマを生成 |
| `activeTheme(): Theme` / `setTheme(t)` / `setThemeMode(mode)` | グローバルアクティブテーマの取得・変更 |

### 3. Reactive State & Input (`src/state.ers`)

| Symbol | Description |
| --- | --- |
| `Entity<T>` / `createEntity<T>(initial)` | 保持型リアクティブ状態ハンドル（`read()`, `set(v)`, `update(fn)`, `observe(cb)`, `notify()`, `version()`） |
| `FocusHandle` / `FocusManager` | キーボードフォーカス管理（`register`, `focus`, `blur`, `isFocused`, `focusNext`, `focusPrev`, `focusedId`） |
| `ActionRegistry` | キーバインド & アクションディスパッチ（`registerAction`, `bindKey`, `dispatchAction`, `dispatchKey`） |
| `InputState` | テキスト入力状態（`value`, `placeholder`, `cursor`, `disabled`, `setValue`, `insertText`, `backspace`, `clear`） |
| `ListState` | 仮想リストスクロール管理（`itemCount`, `itemHeight`, `scrollOffset`, `viewportHeight`, `maxScroll`, `scrollBy`, `scrollToIndex`, `visibleStart`, `visibleEnd`） |
| `TabState` | タブ選択状態（`activeIndex`, `select(index)`） |
| `ToastItem` / `ToastQueue` | 通知キュー（`push(title, msg, variant)`, `dismiss(id)`, `items()`, `clear()`） |

### 4. `Element` & Layout Primitives (`src/element.ers`, `src/layout.ers`)

| Symbol | Description |
| --- | --- |
| `DIR_COL` / `DIR_ROW` | Flex 方向定数 |
| `ALIGN_START/CENTER/END/STRETCH` | 交差軸アライメント定数 |
| `JUSTIFY_START/CENTER/END/BETWEEN` | 主軸配置定数 |
| `div()` / `Div()` | 汎用コンテナ要素 |
| `hstack()` / `HStack()` / `vstack()` / `VStack()` | 水平 / 垂直 Flex スタック |
| `spacer()` / `Spacer()` | 余白を自動伸縮して埋める要素 |
| `Element` Fluent/JSX Methods | `id`, `flex`, `flexRow`, `flexCol`, `flexGrow`, `gap`, `itemsStart/Center/End/Stretch`, `justifyStart/Center/End/Between`, `w`/`width`, `h`/`height`, `wFull`, `hFull`, `minW`, `minH`, `p`/`padding`, `px`, `py`, `pt`, `pr`, `pb`, `pl`, `bg`, `bgHex`, `textColor`, `colorHex`, `border`, `borderHex`, `borderWidth`, `rounded`/`radius`, `roundedFull`, `opacity`, `fontSize`, `text`, `label`, `placeholder`, `variantName`, `size`, `checked`, `disabled`, `selected`, `value`, `min`, `max`, `surface`, `onClick`, `onHover`, `onChange`, `onCustomDraw`, `child`, `children`, `when`, `nodeCount`, `toDebugString` |
| `LayoutBox` | レイアウト計算済み矩形（`element`, `x`, `y`, `w`, `h`, `children`, `contains(px, py)`） |
| `computeLayout(root, availW, availH): LayoutBox` | Flex レイアウトを再帰計算 |
| `hitTest(root, px, py): LayoutBox?` | 最前面のヒット要素を取得 |
| `dispatchClick(root, px, py): bool` | クリックイベントをバブル配送（`disabled` 要素は無視） |
| `dispatchHover(root, px, py): string` | ホバーコールバックを実行しヒット要素 ID を返す |

### 5. Styled Components (`src/components.ers` — camelCase & PascalCase 両対応)

| Category | Components |
| --- | --- |
| **Typography** | `text` / `Text`, `heading` / `Heading`, `mutedText` / `MutedText` |
| **Actions & Badges** | `button` / `Button`, `iconButton` / `IconButton`, `badge` / `Badge`, `tag` / `Tag` |
| **Form Controls** | `checkbox` / `Checkbox`, `toggleSwitch` / `Switch`, `radio` / `Radio`, `slider` / `Slider`, `progress` / `Progress`, `textInput` / `TextInput` |
| **Cards & Structure** | `card` / `Card`, `cardHeader` / `CardHeader`, `cardTitle` / `CardTitle`, `cardDescription` / `CardDescription`, `cardContent` / `CardContent`, `cardFooter` / `CardFooter`, `separator` / `Separator`, `avatar` / `Avatar`, `skeleton` / `Skeleton` |
| **Navigation & Layout** | `tabs` / `Tabs`, `sidebar` / `Sidebar`, `sidebarItem` / `SidebarItem`, `titleBar` / `TitleBar`, `statusBar` / `StatusBar`, `breadcrumb` / `Breadcrumb`, `splitPane` / `SplitPane` |
| **Data & Feedback** | `dataTable` / `DataTable`, `uniformList` / `UniformList`, `alert` / `Alert`, `modal` / `Modal`, `toastBanner` / `ToastBanner`, `emptyState` / `EmptyState` |
| **GPU & Diagnostics** | `wgpuSurface` / `WgpuSurface`, `canvasElement` / `CanvasElement`, `fpsOverlay` / `FpsOverlay` |

### 6. Renderer, Window, App & PNG (`src/renderer.ers`, `src/png.ers`)

| Symbol | Description |
| --- | --- |
| `WGPUI_KIT_VERSION` | `"0.1.0"` |
| `renderLayout(surface, box, theme): void` | `LayoutBox` ツリーを `eris-wgpu` `Surface` へ描画 |
| `WindowOptions(title, width, height)` | ウィンドウ起動設定（`resizable`） |
| `Window` | `renderToSurface(root)`, `captureToPng(root, path): int`, `handleClick(px, py)`, `handleHover(px, py)`, `lastDrawCalls` |
| `App` | `openWindow(opts): Window`, `runWindow(opts, buildFn)`（OS ウィンドウ＆イベントループ実行） |
| `wgpuiInit(): App` | アクティブテーマで `App` を初期化 |
| `writePngRgba(path, width, height, rgba): void` | 純 ErisScript PNG エンコーダでファイル保存 |

## Running Tests & Showcase

```bash
eris build tests/test_wgpui_kit.ers --release -I "$WGPU/native" -I "$WGPU/native/vendor" -L "$WGPU/prebuilt/linux-x86_64" --link eris_wgpu --link wgpu_native -o /tmp/test_wgpui_kit
LD_LIBRARY_PATH="$WGPU/prebuilt/linux-x86_64" /tmp/test_wgpui_kit

eris build examples/showcase_app.ers --release -I "$WGPU/native" -I "$WGPU/native/vendor" -L "$WGPU/prebuilt/linux-x86_64" --link eris_wgpu --link wgpu_native -o /tmp/showcase_app
LD_LIBRARY_PATH="$WGPU/prebuilt/linux-x86_64" /tmp/showcase_app docs/images/wgpui_kit_showcase.png
```

## Reference Applications / リファレンスアプリ (Roadmap #40)

実用サンプル集です。第1弾としてテーマ切替可能なコンポーネントカタログを収録しています（残り3本 — Markdown ノート / 小型コードエディタ / システムモニタ — は順次追加）。

### 1. Component Catalog (`examples/catalog_app.ers`)

同じカタログツリー（ボタン、バッジ、フォーム部品、タブ、データテーブル、アラート、レイアウト）を Light / Dark 両テーマで描画し、PNG にキャプチャします。

```bash
eris build examples/catalog_app.ers --release -I "$WGPU/native" -I "$WGPU/native/vendor" -L "$WGPU/prebuilt/linux-x86_64" --link eris_wgpu --link wgpu_native -o /tmp/catalog_app
/tmp/catalog_app both   # light | dark | both
```

| Light | Dark |
| --- | --- |
| ![Component catalog, light theme](docs/images/catalog_light.png) | ![Component catalog, dark theme](docs/images/catalog_dark.png) |

テーマ切替の仕組み自体は `tests/test_catalog.ers` で検証しています（テーマ背景色の一致、両テーマでの描画差分、前景の存在を実 GPU レンダリングで確認）。

## Web Support (WebAssembly + WebGPU / Canvas2D)

`wgpui-kit` v0.2.0 runs interactive GPU UI apps directly in web browsers using `App.startWeb(opts, buildFn)` / `WebAppSession`:

```bash
bash scripts/build-web.sh          # -> web/showcase_app.wasm
node web/test_web.mjs              # automated Light/Dark toggle & click test
python3 -m http.server 8080 --directory web
```

## License

MIT — see [LICENSE](LICENSE).

### Same code on desktop and Web

`app.runWindow(opts, buildFn)` blocks on desktop and, on the Web, registers the frame callback and returns (see `examples/web_showcase_app.ers`).
Requires eris-wgpu 0.4.0 and ErisScript >= v1.4.3.
