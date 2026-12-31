import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { loadErisWgpuApp } from "./eris_wgpu_web.js";

const wasmPath = path.join(import.meta.dirname, "showcase_app.wasm");
const bytes = fs.readFileSync(wasmPath);

const app = await loadErisWgpuApp(bytes, { preferWebGPU: false });
assert.equal(app.runtime.backend, "software");

// Initial Light mode render
const draws0 = Number(app.step(16.666));
assert.ok(draws0 >= 1, `expected >= 1 draw call, got ${draws0}`);
assert.equal(Number(app.exports.web_theme_mode()), 0, "expected initial LIGHT theme");
const bgLight = Number(app.exports.web_bg_pixel());
assert.ok(bgLight > 600, `expected bright Light background sum, got ${bgLight}`);

// Click "+1 Counter" button (top-right: ~955, 116)
app.runtime.pushEvent(3, 955, 116);
app.runtime.pushEvent(4, 0, 0);
app.step(16.666);
assert.equal(Number(app.exports.web_click_count()), 1, "expected counter click to increment");

// Click "Dark Mode" toggle button (left of +1 Counter: ~815, 116)
app.runtime.pushEvent(3, 815, 116);
app.runtime.pushEvent(4, 0, 0);
app.step(16.666);
assert.equal(Number(app.exports.web_theme_mode()), 1, "expected theme to switch to DARK");
const bgDark = Number(app.exports.web_bg_pixel());
assert.ok(bgDark < 150, `expected dark background sum after toggle, got ${bgDark}`);

console.log(`PASS wgpui-kit web test: bytes=${bytes.length} draws=${draws0} bgLight=${bgLight} bgDark=${bgDark} clicks=1`);
