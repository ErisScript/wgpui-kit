# wgpui-kit

**GPU-accelerated hybrid immediate/retained UI toolkit for [ErisScript](https://github.com/ErisScript/erisscript), built on [`eris-wgpu`](https://github.com/ErisScript/eris-wgpu) (WebGPU).**

Inspired by GPUI / WGPUI Kit, `wgpui-kit` combines retained reactive state (`Entity<T>`, `FocusManager`, `ActionRegistry`, `InputState`, `ListState`, `ToastQueue`), a flex layout & hit-testing engine, neutral Zinc shadcn-inspired Light/Dark themes, and **30+ styled components** that work identically with **zero-VDOM JSX** and **fluent chained methods**.

![wgpui-kit showcase](docs/images/wgpui_kit_showcase.png)

## Installation

Add `wgpui-kit` to your `eris.toml`:

```toml
[dependencies]
wgpui-kit = "0.1.0"
eris-wgpu = "0.3.0"
```

Then install dependencies (no C compiler required — uses prebuilt `eris-wgpu`):

```bash
eris install -r eris.toml
bash "$ERIS_HOME/store/registry/eris-wgpu-0.3.0/scripts/fetch-prebuilt.sh"
```

## Quick Start

### JSX Syntax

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

### Chained Method Syntax (Identical Tree)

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

## Running Tests & Showcase

```bash
eris build tests/test_wgpui_kit.ers --release -I "$WGPU/native" -I "$WGPU/native/vendor" -L "$WGPU/prebuilt/linux-x86_64" --link eris_wgpu --link wgpu_native -o /tmp/test_wgpui_kit
LD_LIBRARY_PATH="$WGPU/prebuilt/linux-x86_64" /tmp/test_wgpui_kit

eris build examples/showcase_app.ers --release -I "$WGPU/native" -I "$WGPU/native/vendor" -L "$WGPU/prebuilt/linux-x86_64" --link eris_wgpu --link wgpu_native -o /tmp/showcase_app
LD_LIBRARY_PATH="$WGPU/prebuilt/linux-x86_64" /tmp/showcase_app docs/images/wgpui_kit_showcase.png
```

## License

MIT — see [LICENSE](LICENSE).
