// eris-wgpu Web Runtime (WebGPU + Canvas2D / headless RGBA software fallback).
// Zero dependencies. Implements all eris_wgpu_* C FFI symbols for wasm32-unknown-unknown.

const TEXT_DECODER = new TextDecoder("utf-8");
const TEXT_ENCODER = new TextEncoder();

const ERIS_WGPU_BLEND_COUNT = 13;
const MAX_EVENTS = 256;
const MAX_PRIMS = 512;
const MAX_SPANS = 256;
const MAX_CHARS = 8192;

// Standard 5x7 ASCII bitmap font (32..126), bit 4 is leftmost pixel — matches native/eris_wgpu.c.
const FONT_5X7 = [
  [0x00,0x00,0x00,0x00,0x00,0x00,0x00], // ' '
  [0x04,0x04,0x04,0x04,0x04,0x00,0x04], // '!'
  [0x0A,0x0A,0x00,0x00,0x00,0x00,0x00], // '"'
  [0x0A,0x0A,0x1F,0x0A,0x1F,0x0A,0x0A], // '#'
  [0x04,0x0F,0x14,0x0E,0x05,0x1E,0x04], // '$'
  [0x18,0x19,0x02,0x04,0x08,0x13,0x03], // '%'
  [0x08,0x14,0x14,0x08,0x15,0x12,0x0D], // '&'
  [0x04,0x04,0x08,0x00,0x00,0x00,0x00], // '''
  [0x02,0x04,0x08,0x08,0x08,0x04,0x02], // '('
  [0x08,0x04,0x02,0x02,0x02,0x04,0x08], // ')'
  [0x00,0x04,0x15,0x0E,0x15,0x04,0x00], // '*'
  [0x00,0x04,0x04,0x1F,0x04,0x04,0x00], // '+'
  [0x00,0x00,0x00,0x00,0x04,0x04,0x08], // ','
  [0x00,0x00,0x00,0x1F,0x00,0x00,0x00], // '-'
  [0x00,0x00,0x00,0x00,0x00,0x0C,0x0C], // '.'
  [0x01,0x01,0x02,0x04,0x08,0x10,0x10], // '/'
  [0x0E,0x11,0x13,0x15,0x19,0x11,0x0E], // '0'
  [0x04,0x0C,0x04,0x04,0x04,0x04,0x0E], // '1'
  [0x0E,0x11,0x01,0x06,0x08,0x10,0x1F], // '2'
  [0x1F,0x02,0x04,0x06,0x01,0x11,0x0E], // '3'
  [0x02,0x06,0x0A,0x12,0x1F,0x02,0x02], // '4'
  [0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E], // '5'
  [0x06,0x08,0x10,0x1E,0x11,0x11,0x0E], // '6'
  [0x1F,0x01,0x02,0x04,0x08,0x08,0x08], // '7'
  [0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E], // '8'
  [0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C], // '9'
  [0x00,0x0C,0x0C,0x00,0x0C,0x0C,0x00], // ':'
  [0x00,0x04,0x04,0x00,0x04,0x04,0x08], // ';'
  [0x02,0x04,0x08,0x10,0x08,0x04,0x02], // '<'
  [0x00,0x00,0x1F,0x00,0x1F,0x00,0x00], // '='
  [0x08,0x04,0x02,0x01,0x02,0x04,0x08], // '>'
  [0x0E,0x11,0x01,0x02,0x04,0x00,0x04], // '?'
  [0x0E,0x11,0x17,0x15,0x17,0x10,0x0E], // '@'
  [0x0E,0x11,0x11,0x1F,0x11,0x11,0x11], // 'A'
  [0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E], // 'B'
  [0x0E,0x11,0x10,0x10,0x10,0x11,0x0E], // 'C'
  [0x1C,0x12,0x11,0x11,0x11,0x12,0x1C], // 'D'
  [0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F], // 'E'
  [0x1F,0x10,0x10,0x1E,0x10,0x10,0x10], // 'F'
  [0x0E,0x11,0x10,0x17,0x11,0x11,0x0F], // 'G'
  [0x11,0x11,0x11,0x1F,0x11,0x11,0x11], // 'H'
  [0x0E,0x04,0x04,0x04,0x04,0x04,0x0E], // 'I'
  [0x07,0x02,0x02,0x02,0x02,0x12,0x0C], // 'J'
  [0x11,0x12,0x14,0x18,0x14,0x12,0x11], // 'K'
  [0x10,0x10,0x10,0x10,0x10,0x10,0x1F], // 'L'
  [0x11,0x1B,0x15,0x15,0x11,0x11,0x11], // 'M'
  [0x11,0x19,0x15,0x13,0x11,0x11,0x11], // 'N'
  [0x0E,0x11,0x11,0x11,0x11,0x11,0x0E], // 'O'
  [0x1E,0x11,0x11,0x1E,0x10,0x10,0x10], // 'P'
  [0x0E,0x11,0x11,0x11,0x15,0x12,0x0D], // 'Q'
  [0x1E,0x11,0x11,0x1E,0x14,0x12,0x11], // 'R'
  [0x0F,0x10,0x10,0x0E,0x01,0x01,0x1E], // 'S'
  [0x1F,0x04,0x04,0x04,0x04,0x04,0x04], // 'T'
  [0x11,0x11,0x11,0x11,0x11,0x11,0x0E], // 'U'
  [0x11,0x11,0x11,0x11,0x11,0x0A,0x04], // 'V'
  [0x11,0x11,0x11,0x15,0x15,0x1B,0x11], // 'W'
  [0x11,0x11,0x0A,0x04,0x0A,0x11,0x11], // 'X'
  [0x11,0x11,0x0A,0x04,0x04,0x04,0x04], // 'Y'
  [0x1F,0x01,0x02,0x04,0x08,0x10,0x1F], // 'Z'
  [0x0E,0x08,0x08,0x08,0x08,0x08,0x0E], // '['
  [0x10,0x10,0x08,0x04,0x02,0x01,0x01], // '\\'
  [0x0E,0x02,0x02,0x02,0x02,0x02,0x0E], // ']'
  [0x04,0x0A,0x11,0x00,0x00,0x00,0x00], // '^'
  [0x00,0x00,0x00,0x00,0x00,0x00,0x1F], // '_'
  [0x08,0x04,0x02,0x00,0x00,0x00,0x00], // '`'
  [0x00,0x00,0x0E,0x01,0x0F,0x11,0x0F], // 'a'
  [0x10,0x10,0x1E,0x11,0x11,0x11,0x1E], // 'b'
  [0x00,0x00,0x0E,0x11,0x10,0x11,0x0E], // 'c'
  [0x01,0x01,0x0F,0x11,0x11,0x11,0x0F], // 'd'
  [0x00,0x00,0x0E,0x11,0x1F,0x10,0x0E], // 'e'
  [0x06,0x09,0x08,0x1C,0x08,0x08,0x08], // 'f'
  [0x00,0x0F,0x11,0x11,0x0F,0x01,0x0E], // 'g'
  [0x10,0x10,0x16,0x19,0x11,0x11,0x11], // 'h'
  [0x04,0x00,0x0C,0x04,0x04,0x04,0x0E], // 'i'
  [0x02,0x00,0x06,0x02,0x02,0x12,0x0C], // 'j'
  [0x10,0x10,0x12,0x14,0x18,0x14,0x12], // 'k'
  [0x0C,0x04,0x04,0x04,0x04,0x04,0x0E], // 'l'
  [0x00,0x00,0x1A,0x15,0x15,0x11,0x11], // 'm'
  [0x00,0x00,0x16,0x19,0x11,0x11,0x11], // 'n'
  [0x00,0x00,0x0E,0x11,0x11,0x11,0x0E], // 'o'
  [0x00,0x00,0x1E,0x11,0x1E,0x10,0x10], // 'p'
  [0x00,0x00,0x0F,0x11,0x0F,0x01,0x01], // 'q'
  [0x00,0x00,0x16,0x19,0x10,0x10,0x10], // 'r'
  [0x00,0x00,0x0F,0x10,0x0E,0x01,0x1E], // 's'
  [0x08,0x08,0x1C,0x08,0x08,0x09,0x06], // 't'
  [0x00,0x00,0x11,0x11,0x11,0x13,0x0D], // 'u'
  [0x00,0x00,0x11,0x11,0x11,0x0A,0x04], // 'v'
  [0x00,0x00,0x11,0x11,0x15,0x15,0x0A], // 'w'
  [0x00,0x00,0x11,0x0A,0x04,0x0A,0x11], // 'x'
  [0x00,0x00,0x11,0x11,0x0F,0x01,0x0E], // 'y'
  [0x00,0x00,0x1F,0x02,0x04,0x08,0x1F], // 'z'
  [0x02,0x04,0x04,0x08,0x04,0x04,0x02], // '{'
  [0x04,0x04,0x04,0x04,0x04,0x04,0x04], // '|'
  [0x08,0x04,0x04,0x02,0x04,0x04,0x08], // '}'
  [0x00,0x08,0x15,0x02,0x00,0x00,0x00], // '~'
];

// Exact WGSL shaders from native/eris_wgpu.c
const BLIT_WGSL = `
@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var tex: texture_2d<f32>;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, };
@vertex fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
  var pos = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var uv = array<vec2<f32>, 3>(vec2<f32>(0.0, 1.0), vec2<f32>(2.0, 1.0), vec2<f32>(0.0, -1.0));
  var out: VsOut;
  out.pos = vec4<f32>(pos[vid], 0.0, 1.0);
  out.uv = uv[vid];
  return out;
}
@fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  return textureSample(tex, samp, clamp(in.uv, vec2<f32>(0.0), vec2<f32>(1.0)));
}`;

const SPRITE_WGSL = `
struct SpriteU {
  size: vec4<f32>,
  src: vec4<f32>,
  m0: vec4<f32>,
  m1: vec4<f32>,
  cm0: vec4<f32>,
  cm1: vec4<f32>,
  cm2: vec4<f32>,
  cm3: vec4<f32>,
  cmt: vec4<f32>,
};
@group(0) @binding(0) var<uniform> u: SpriteU;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var tex: texture_2d<f32>;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, };
@vertex fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 1.0),
    vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let c = corners[vid];
  let lx = c.x * u.src.z;
  let ly = c.y * u.src.w;
  let dx = u.m0.x * lx + u.m0.y * ly + u.m0.z;
  let dy = u.m1.x * lx + u.m1.y * ly + u.m1.z;
  let ndc_x = (dx / u.size.x) * 2.0 - 1.0;
  let ndc_y = 1.0 - (dy / u.size.y) * 2.0;
  var out: VsOut;
  out.pos = vec4<f32>(ndc_x, ndc_y, 0.0, 1.0);
  out.uv = vec2<f32>((u.src.x + c.x * u.src.z) / u.size.z, (u.src.y + c.y * u.src.w) / u.size.w);
  return out;
}
@fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  let t = textureSample(tex, samp, in.uv);
  let r = dot(t, u.cm0) + u.cmt.x;
  let g = dot(t, u.cm1) + u.cmt.y;
  let b = dot(t, u.cm2) + u.cmt.z;
  let a = dot(t, u.cm3) + u.cmt.w;
  return clamp(vec4<f32>(r, g, b, a), vec4<f32>(0.0), vec4<f32>(1.0));
}`;

const TRI_WGSL = `
struct TriU {
  dims: vec4<f32>,
  modes: vec4<f32>,
  cm0: vec4<f32>,
  cm1: vec4<f32>,
  cm2: vec4<f32>,
  cm3: vec4<f32>,
  cmt: vec4<f32>,
};
@group(0) @binding(0) var<uniform> tu: TriU;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var tex: texture_2d<f32>;
struct VsIn {
  @location(0) dst_pos: vec2<f32>,
  @location(1) src_pos: vec2<f32>,
  @location(2) color: vec4<f32>,
};
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
};
@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  let ndc_x = (in.dst_pos.x / tu.dims.x) * 2.0 - 1.0;
  let ndc_y = 1.0 - (in.dst_pos.y / tu.dims.y) * 2.0;
  out.pos = vec4<f32>(ndc_x, ndc_y, 0.0, 1.0);
  out.uv = vec2<f32>(in.src_pos.x / max(tu.dims.z, 1.0), in.src_pos.y / max(tu.dims.w, 1.0));
  out.color = in.color;
  return out;
}
@fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  var sample_uv = clamp(in.uv, vec2<f32>(0.0), vec2<f32>(1.0));
  let addr = tu.modes.x;
  if (addr > 0.5 && addr < 1.5) {
    sample_uv = fract(in.uv);
  }
  let tex_c = textureSample(tex, samp, sample_uv);
  var c = in.color;
  if (tu.modes.y > 0.5) {
    c = tex_c * in.color;
    if (addr < 0.5) {
      if (in.uv.x < 0.0 || in.uv.x > 1.0 || in.uv.y < 0.0 || in.uv.y > 1.0) {
        c = vec4<f32>(0.0);
      }
    }
  }
  let r = dot(c, tu.cm0) + tu.cmt.x;
  let g = dot(c, tu.cm1) + tu.cmt.y;
  let b = dot(c, tu.cm2) + tu.cmt.z;
  let a = dot(c, tu.cm3) + tu.cmt.w;
  return clamp(vec4<f32>(r, g, b, a), vec4<f32>(0.0), vec4<f32>(1.0));
}`;

const SHADER_PREFIX_WGSL = `
struct ShaderU {
  dims: vec4<f32>,
  rect: vec4<f32>,
  row0: vec4<f32>,
  row1: vec4<f32>,
  u: array<vec4<f32>, 8>,
};
@group(0) @binding(0) var<uniform> su: ShaderU;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var tex0: texture_2d<f32>;
@group(0) @binding(3) var tex1: texture_2d<f32>;
@group(0) @binding(4) var tex2: texture_2d<f32>;
@group(0) @binding(5) var tex3: texture_2d<f32>;
struct VsIn {
  @location(0) dst_pos: vec2<f32>,
  @location(1) src_pos: vec2<f32>,
  @location(2) color: vec4<f32>,
};
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_pos: vec2<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) color: vec4<f32>,
};
`;

const SHADER_SUFFIX_WGSL = `
@vertex fn vs_rect(@builtin(vertex_index) vid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 1.0),
    vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let c = corners[vid];
  let lx = c.x * su.rect.x;
  let ly = c.y * su.rect.y;
  let dx = su.row0.x * lx + su.row0.y * ly + su.row0.z;
  let dy = su.row1.x * lx + su.row1.y * ly + su.row1.z;
  let ndc_x = (dx / su.dims.x) * 2.0 - 1.0;
  let ndc_y = 1.0 - (dy / su.dims.y) * 2.0;
  var out: VsOut;
  out.pos = vec4<f32>(ndc_x, ndc_y, 0.0, 1.0);
  out.local_pos = vec2<f32>(lx, ly);
  out.uv = c;
  out.color = vec4<f32>(1.0);
  return out;
}
@vertex fn vs_tri(in: VsIn) -> VsOut {
  var out: VsOut;
  let ndc_x = (in.dst_pos.x / su.dims.x) * 2.0 - 1.0;
  let ndc_y = 1.0 - (in.dst_pos.y / su.dims.y) * 2.0;
  out.pos = vec4<f32>(ndc_x, ndc_y, 0.0, 1.0);
  out.local_pos = in.dst_pos;
  out.uv = vec2<f32>(in.src_pos.x / max(su.dims.z, 1.0), in.src_pos.y / max(su.dims.w, 1.0));
  out.color = in.color;
  return out;
}
@fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  return eris_fragment(in.local_pos, in.uv, in.color);
}`;

const VECTOR_WGSL = `
struct Globals {
  width: f32,
  height: f32,
  prim_count: u32,
  span_count: u32,
};
struct Prim {
  geom: vec4<f32>,
  fill: vec4<f32>,
  border: vec4<f32>,
  params: vec4<f32>,
};
struct TextSpan {
  pos_scale: vec4<f32>,
  color: vec4<f32>,
  span_info: vec4<u32>,
};
@group(0) @binding(0) var<uniform> g: Globals;
@group(0) @binding(1) var<storage, read> prims: array<Prim>;
@group(0) @binding(2) var<storage, read> spans: array<TextSpan>;
@group(0) @binding(3) var<storage, read> chars: array<u32>;
@group(0) @binding(4) var<storage, read> font_rows: array<u32>;
@vertex fn vs_main(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
  var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(pts[vid], 0.0, 1.0);
}
fn sd_rbox(p: vec2<f32>, b: vec2<f32>, r: f32) -> f32 {
  let rr = min(r, min(b.x, b.y));
  let q = abs(p) - b + vec2<f32>(rr, rr);
  return length(max(q, vec2<f32>(0.0, 0.0))) + min(max(q.x, q.y), 0.0) - rr;
}
fn sd_seg(p: vec2<f32>, a: vec2<f32>, b: vec2<f32>) -> f32 {
  let pa = p - a;
  let ba = b - a;
  let denom = max(dot(ba, ba), 0.0001);
  let h = clamp(dot(pa, ba) / denom, 0.0, 1.0);
  return length(pa - ba * h);
}
fn blend_over(dst: vec4<f32>, src: vec3<f32>, sa: f32) -> vec4<f32> {
  let oa = sa + dst.a * (1.0 - sa);
  if (oa <= 0.0001) { return vec4<f32>(0.0, 0.0, 0.0, 0.0); }
  let oc = (src * sa + dst.rgb * dst.a * (1.0 - sa)) / oa;
  return vec4<f32>(oc, oa);
}
@fragment fn fs_main(@builtin(position) frag: vec4<f32>) -> @location(0) vec4<f32> {
  let p = frag.xy;
  var acc = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  for (var i: u32 = 0u; i < g.prim_count; i = i + 1u) {
    let pr = prims[i];
    let kind = pr.params.z;
    if (kind < 0.5) {
      let half = pr.geom.zw * 0.5;
      let center = pr.geom.xy + half;
      let d = sd_rbox(p - center, half, pr.params.x);
      if (pr.fill.a > 0.001) {
        let cov = clamp(0.5 - d, 0.0, 1.0);
        if (cov > 0.0) { acc = blend_over(acc, pr.fill.rgb, pr.fill.a * cov); }
      }
      let bw = pr.params.y;
      if (bw > 0.0 && pr.border.a > 0.001) {
        let ring = abs(d + bw * 0.5) - bw * 0.5;
        let bcov = clamp(0.5 - ring, 0.0, 1.0);
        if (bcov > 0.0) { acc = blend_over(acc, pr.border.rgb, pr.border.a * bcov); }
      }
    } else if (kind < 1.5) {
      let d = length(p - pr.geom.xy) - pr.params.x;
      let sw = pr.params.y;
      if (sw <= 0.0) {
        let cov = clamp(0.5 - d, 0.0, 1.0);
        if (cov > 0.0) { acc = blend_over(acc, pr.fill.rgb, pr.fill.a * cov); }
      } else {
        let ring = abs(d) - sw * 0.5;
        let cov = clamp(0.5 - ring, 0.0, 1.0);
        if (cov > 0.0) { acc = blend_over(acc, pr.fill.rgb, pr.fill.a * cov); }
      }
    } else {
      let d = sd_seg(p, pr.geom.xy, pr.geom.zw) - pr.params.x * 0.5;
      let cov = clamp(0.5 - d, 0.0, 1.0);
      if (cov > 0.0) { acc = blend_over(acc, pr.fill.rgb, pr.fill.a * cov); }
    }
  }
  for (var s: u32 = 0u; s < g.span_count; s = s + 1u) {
    let sp = spans[s];
    let sc = sp.pos_scale.z;
    let lx = p.x - sp.pos_scale.x;
    let ly = p.y - sp.pos_scale.y;
    let n = sp.span_info.y;
    if (ly < 0.0 || ly >= 7.0 * sc || lx < 0.0 || lx >= f32(n) * 6.0 * sc) { continue; }
    let cell = u32(lx / (6.0 * sc));
    if (cell >= n) { continue; }
    let gx_f = (lx - f32(cell) * 6.0 * sc) / sc;
    if (gx_f >= 5.0) { continue; }
    let gx = u32(gx_f);
    let gy = u32(ly / sc);
    let ch = chars[sp.span_info.x + cell];
    if (ch < 32u || ch > 126u) { continue; }
    let row_bits = font_rows[(ch - 32u) * 7u + gy];
    if (((row_bits >> (4u - gx)) & 1u) != 0u) {
      acc = blend_over(acc, sp.color.rgb, sp.color.a);
    }
  }
  return acc;
}`;

function getWebGpuBlendState(mode) {
  const add = "add";
  switch (mode) {
    case 1: return { color: { srcFactor: "one", dstFactor: "zero", operation: add }, alpha: { srcFactor: "one", dstFactor: "zero", operation: add } };
    case 2: return { color: { srcFactor: "src-alpha", dstFactor: "one", operation: add }, alpha: { srcFactor: "one", dstFactor: "one", operation: add } };
    case 3: return { color: { srcFactor: "zero", dstFactor: "zero", operation: add }, alpha: { srcFactor: "zero", dstFactor: "zero", operation: add } };
    case 4: return { color: { srcFactor: "one-minus-dst-alpha", dstFactor: "one", operation: add }, alpha: { srcFactor: "one-minus-dst-alpha", dstFactor: "one", operation: add } };
    case 5: return { color: { srcFactor: "dst-alpha", dstFactor: "zero", operation: add }, alpha: { srcFactor: "dst-alpha", dstFactor: "zero", operation: add } };
    case 6: return { color: { srcFactor: "zero", dstFactor: "src-alpha", operation: add }, alpha: { srcFactor: "zero", dstFactor: "src-alpha", operation: add } };
    case 7: return { color: { srcFactor: "one-minus-dst-alpha", dstFactor: "zero", operation: add }, alpha: { srcFactor: "one-minus-dst-alpha", dstFactor: "zero", operation: add } };
    case 8: return { color: { srcFactor: "zero", dstFactor: "one-minus-src-alpha", operation: add }, alpha: { srcFactor: "zero", dstFactor: "one-minus-src-alpha", operation: add } };
    case 9: return { color: { srcFactor: "dst-alpha", dstFactor: "one-minus-src-alpha", operation: add }, alpha: { srcFactor: "dst-alpha", dstFactor: "one-minus-src-alpha", operation: add } };
    case 10: return { color: { srcFactor: "one-minus-dst-alpha", dstFactor: "src-alpha", operation: add }, alpha: { srcFactor: "one-minus-dst-alpha", dstFactor: "src-alpha", operation: add } };
    case 11: return { color: { srcFactor: "one-minus-dst-alpha", dstFactor: "one-minus-src-alpha", operation: add }, alpha: { srcFactor: "one-minus-dst-alpha", dstFactor: "one-minus-src-alpha", operation: add } };
    case 12: return { color: { srcFactor: "dst", dstFactor: "one-minus-src-alpha", operation: add }, alpha: { srcFactor: "dst-alpha", dstFactor: "one-minus-src-alpha", operation: add } };
    default: return { color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: add }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: add } };
  }
}

function clamp01(x) {
  return x < 0 ? 0 : (x > 1 ? 1 : x);
}

function clampBlend(m) {
  return m < 0 || m >= ERIS_WGPU_BLEND_COUNT ? 0 : m;
}

function mapDomKeyToEris(e) {
  const code = e.code || "";
  if (code === "Space") return 32;
  if (code === "Tab") return 128;
  if (code === "Enter" || code === "NumpadEnter") return 129;
  if (code === "Escape") return 130;
  if (code === "Backspace") return 131;
  if (code === "ArrowLeft") return 132;
  if (code === "ArrowRight") return 133;
  if (code === "ArrowUp") return 134;
  if (code === "ArrowDown") return 135;
  if (code === "ShiftLeft" || code === "ShiftRight") return 136;
  if (code === "ControlLeft" || code === "ControlRight") return 137;
  if (code === "AltLeft" || code === "AltRight") return 138;
  if (code.startsWith("Key") && code.length === 4) {
    return code.charCodeAt(3); // A-Z = 65..90
  }
  if (code.startsWith("Digit") && code.length === 6) {
    return code.charCodeAt(5); // 0-9 = 48..57
  }
  if (e.key && e.key.length === 1) {
    const ch = e.key.toUpperCase().charCodeAt(0);
    if ((ch >= 65 && ch <= 90) || (ch >= 48 && ch <= 57)) return ch;
  }
  return 0;
}

function blendPixelSoft(dst, off, sr, sg, sb, sa, mode) {
  const dr = dst[off] / 255;
  const dg = dst[off + 1] / 255;
  const db = dst[off + 2] / 255;
  const da = dst[off + 3] / 255;
  let or, og, ob, oa;
  switch (mode) {
    case 1: // Copy
      or = sr; og = sg; ob = sb; oa = sa;
      break;
    case 2: // Lighter (Additive)
      or = sr * sa + dr; og = sg * sa + dg; ob = sb * sa + db; oa = sa + da;
      break;
    case 3: // Clear
      or = 0; og = 0; ob = 0; oa = 0;
      break;
    case 4: // DestinationOver
      or = sr * (1 - da) + dr; og = sg * (1 - da) + dg; ob = sb * (1 - da) + db; oa = sa * (1 - da) + da;
      break;
    case 5: // SourceIn
      or = sr * da; og = sg * da; ob = sb * da; oa = sa * da;
      break;
    case 6: // DestinationIn
      or = dr * sa; og = dg * sa; ob = db * sa; oa = da * sa;
      break;
    case 7: // SourceOut
      or = sr * (1 - da); og = sg * (1 - da); ob = sb * (1 - da); oa = sa * (1 - da);
      break;
    case 8: // DestinationOut
      or = dr * (1 - sa); og = dg * (1 - sa); ob = db * (1 - sa); oa = da * (1 - sa);
      break;
    case 9: // SourceAtop
      or = sr * da + dr * (1 - sa); og = sg * da + dg * (1 - sa); ob = sb * da + db * (1 - sa); oa = sa * da + da * (1 - sa);
      break;
    case 10: // DestinationAtop
      or = sr * (1 - da) + dr * sa; og = sg * (1 - da) + dg * sa; ob = sb * (1 - da) + db * sa; oa = sa * (1 - da) + da * sa;
      break;
    case 11: // Xor
      or = sr * (1 - da) + dr * (1 - sa); og = sg * (1 - da) + dg * (1 - sa); ob = sb * (1 - da) + db * (1 - sa); oa = sa * (1 - da) + da * (1 - sa);
      break;
    case 12: // Multiply
      or = sr * dr + dr * (1 - sa); og = sg * dg + dg * (1 - sa); ob = sb * db + db * (1 - sa); oa = sa * da + da * (1 - sa);
      break;
    default: // SourceOver
      or = sr * sa + dr * (1 - sa);
      og = sg * sa + dg * (1 - sa);
      ob = sb * sa + db * (1 - sa);
      oa = sa + da * (1 - sa);
      break;
  }
  dst[off] = Math.round(clamp01(or) * 255);
  dst[off + 1] = Math.round(clamp01(og) * 255);
  dst[off + 2] = Math.round(clamp01(ob) * 255);
  dst[off + 3] = Math.round(clamp01(oa) * 255);
}

function sdRbox(px, py, bx, by, r) {
  const rr = Math.min(r, bx, by);
  const qx = Math.abs(px) - bx + rr;
  const qy = Math.abs(py) - by + rr;
  const ox = qx > 0 ? qx : 0;
  const oy = qy > 0 ? qy : 0;
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - rr;
}

function sdSeg(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const denom = Math.max(bax * bax + bay * bay, 0.0001);
  const h = clamp01((pax * bax + pay * bay) / denom);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function buildFontRowsU32() {
  const arr = new Uint32Array(95 * 7);
  for (let i = 0; i < 95; i++) {
    for (let r = 0; r < 7; r++) {
      arr[i * 7 + r] = FONT_5X7[i][r];
    }
  }
  return arr;
}

/**
 * Create an eris-wgpu Web runtime bound to a canvas (optional) and Wasm memory getter.
 * Auto-selects real browser WebGPU when available, falling back smoothly to Canvas2D / RGBA software.
 */
export async function createErisWgpuRuntime(options = {}) {
  let memory = options.memory || null;
  const getMemory = () => (typeof options.getMemory === "function" ? options.getMemory() : memory);

  const readCStr = (ptr) => {
    const mem = getMemory();
    if (!mem || !ptr) return "";
    const u8 = new Uint8Array(mem.buffer);
    let end = ptr >>> 0;
    while (end < u8.length && u8[end] !== 0) end++;
    return TEXT_DECODER.decode(u8.subarray(ptr >>> 0, end));
  };

  let canvas = options.canvas || null;
  const preferWebGPU = options.preferWebGPU !== false;

  // Try real WebGPU in browser environments.
  let gpuDevice = null;
  let gpuQueue = null;
  let gpuCtx = null;
  let canvasFormat = "bgra8unorm";
  let backend = "software";
  let adapterName = "Web Software RGBA (Canvas2D)";

  if (preferWebGPU && typeof navigator !== "undefined" && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        const device = await adapter.requestDevice();
        if (device) {
          gpuDevice = device;
          gpuQueue = device.queue;
          canvasFormat = navigator.gpu.getPreferredCanvasFormat ? navigator.gpu.getPreferredCanvasFormat() : "bgra8unorm";
          backend = "webgpu";
          const info = adapter.info || {};
          const desc = [info.vendor, info.architecture, info.description].filter(Boolean).join(" ").trim();
          adapterName = desc ? `WebGPU (${desc})` : "WebGPU (Browser)";
        }
      }
    } catch (_e) {
      gpuDevice = null;
      gpuQueue = null;
    }
  }

  let initialized = false;
  let lastErrorBytes = new Uint8Array(0);
  let adapterBytes = TEXT_ENCODER.encode(adapterName);
  let drawCallCount = 0;

  const setLastError = (msg) => {
    lastErrorBytes = TEXT_ENCODER.encode(String(msg || ""));
  };
  const setAdapterName = (name) => {
    adapterName = name;
    adapterBytes = TEXT_ENCODER.encode(name);
  };

  // Shared ColorM (4x4 + translation)
  let cm = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  let cmt = [0,0,0,0];

  // Shared image & shader registries
  let nextImageId = 1;
  const images = new Map();
  let nextShaderId = 1;
  const shaders = new Map();

  // Shared triangle builder
  let triVerts = []; // flat floats: dstX, dstY, srcX, srcY, r, g, b, a
  let triIndices = [];

  // Shared vector batch
  let vecDst = 0;
  let vecPrims = [];
  let vecSpans = [];
  let vecChars = [];

  // Shared readback buffer
  let readBuf = new Uint8Array(0);

  // Shared window / input event queue
  let winOpen = false;
  let winW = 800;
  let winH = 600;
  let ctx2d = null;
  let offscreenCanvas = null;
  let offscreenCtx = null;
  const events = [];
  let cleanupListeners = null;

  const pushEvent = (type, a, b) => {
    if (events.length >= MAX_EVENTS) return;
    events.push({ type: type | 0, a: a | 0, b: b | 0 });
  };

  // WebGPU pipeline resources (created on init when backend === "webgpu")
  let wgpuRes = null;

  function initWebGpuResources() {
    if (!gpuDevice || wgpuRes) return;
    const device = gpuDevice;
    const queue = gpuQueue;

    const whiteTex = device.createTexture({
      size: [1, 1, 1],
      format: "rgba8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    queue.writeTexture({ texture: whiteTex }, new Uint8Array([255, 255, 255, 255]), { bytesPerRow: 4 }, [1, 1, 1]);
    const whiteView = whiteTex.createView();

    const samplerNearest = device.createSampler({ magFilter: "nearest", minFilter: "nearest", addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });
    const samplerLinear = device.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });

    const spriteShader = device.createShaderModule({ code: SPRITE_WGSL });
    const spriteBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
      ],
    });
    const spritePl = device.createPipelineLayout({ bindGroupLayouts: [spriteBgl] });
    const spriteUbuf = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

    const triShader = device.createShaderModule({ code: TRI_WGSL });
    const triBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
      ],
    });
    const triPl = device.createPipelineLayout({ bindGroupLayouts: [triBgl] });
    const triUbuf = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

    const shaderBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
      ],
    });
    const shaderPl = device.createPipelineLayout({ bindGroupLayouts: [shaderBgl] });
    const shaderUbuf = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

    const vecShader = device.createShaderModule({ code: VECTOR_WGSL });
    const vecBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
        { binding: 4, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      ],
    });
    const vecPl = device.createPipelineLayout({ bindGroupLayouts: [vecBgl] });
    const vecPipe = device.createRenderPipeline({
      layout: vecPl,
      vertex: { module: vecShader, entryPoint: "vs_main" },
      fragment: { module: vecShader, entryPoint: "fs_main", targets: [{ format: "rgba8unorm", blend: getWebGpuBlendState(0) }] },
      primitive: { topology: "triangle-list" },
    });
    const vecGlobalsBuf = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const vecPrimsBuf = device.createBuffer({ size: MAX_PRIMS * 64, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    const vecSpansBuf = device.createBuffer({ size: MAX_SPANS * 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    const vecCharsBuf = device.createBuffer({ size: MAX_CHARS * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    const fontData = buildFontRowsU32();
    const vecFontBuf = device.createBuffer({ size: fontData.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    queue.writeBuffer(vecFontBuf, 0, fontData);
    const vecBg = device.createBindGroup({
      layout: vecBgl,
      entries: [
        { binding: 0, resource: { buffer: vecGlobalsBuf } },
        { binding: 1, resource: { buffer: vecPrimsBuf } },
        { binding: 2, resource: { buffer: vecSpansBuf } },
        { binding: 3, resource: { buffer: vecCharsBuf } },
        { binding: 4, resource: { buffer: vecFontBuf } },
      ],
    });

    const blitShader = device.createShaderModule({ code: BLIT_WGSL });
    const blitBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
      ],
    });
    const blitPl = device.createPipelineLayout({ bindGroupLayouts: [blitBgl] });
    const blitPipe = device.createRenderPipeline({
      layout: blitPl,
      vertex: { module: blitShader, entryPoint: "vs_main" },
      fragment: { module: blitShader, entryPoint: "fs_main", targets: [{ format: canvasFormat }] },
      primitive: { topology: "triangle-list" },
    });

    wgpuRes = {
      whiteTex, whiteView,
      samplerNearest, samplerLinear,
      spriteShader, spriteBgl, spritePl, spritePipes: new Array(ERIS_WGPU_BLEND_COUNT).fill(null), spriteUbuf,
      triShader, triBgl, triPl, triPipes: new Array(ERIS_WGPU_BLEND_COUNT).fill(null), triUbuf,
      triVbuf: null, triVbufCap: 0, triIbuf: null, triIbufCap: 0,
      shaderBgl, shaderPl, shaderUbuf,
      vecPipe, vecGlobalsBuf, vecPrimsBuf, vecSpansBuf, vecCharsBuf, vecFontBuf, vecBg,
      blitBgl, blitPipe,
    };
  }

  const vertexBufferLayout = [{
    arrayStride: 32,
    stepMode: "vertex",
    attributes: [
      { format: "float32x2", offset: 0, shaderLocation: 0 },
      { format: "float32x2", offset: 8, shaderLocation: 1 },
      { format: "float32x4", offset: 16, shaderLocation: 2 },
    ],
  }];

  function getSpritePipe(bm) {
    bm = clampBlend(bm);
    if (!wgpuRes.spritePipes[bm]) {
      wgpuRes.spritePipes[bm] = gpuDevice.createRenderPipeline({
        layout: wgpuRes.spritePl,
        vertex: { module: wgpuRes.spriteShader, entryPoint: "vs_main" },
        fragment: { module: wgpuRes.spriteShader, entryPoint: "fs_main", targets: [{ format: "rgba8unorm", blend: getWebGpuBlendState(bm) }] },
        primitive: { topology: "triangle-list" },
      });
    }
    return wgpuRes.spritePipes[bm];
  }

  function getTriPipe(bm) {
    bm = clampBlend(bm);
    if (!wgpuRes.triPipes[bm]) {
      wgpuRes.triPipes[bm] = gpuDevice.createRenderPipeline({
        layout: wgpuRes.triPl,
        vertex: { module: wgpuRes.triShader, entryPoint: "vs_main", buffers: vertexBufferLayout },
        fragment: { module: wgpuRes.triShader, entryPoint: "fs_main", targets: [{ format: "rgba8unorm", blend: getWebGpuBlendState(bm) }] },
        primitive: { topology: "triangle-list" },
      });
    }
    return wgpuRes.triPipes[bm];
  }

  function getShaderPipe(sh, isTri, bm) {
    bm = clampBlend(bm);
    const cache = isTri ? sh.triPipes : sh.rectPipes;
    if (!cache[bm]) {
      cache[bm] = gpuDevice.createRenderPipeline({
        layout: wgpuRes.shaderPl,
        vertex: isTri
          ? { module: sh.module, entryPoint: "vs_tri", buffers: vertexBufferLayout }
          : { module: sh.module, entryPoint: "vs_rect" },
        fragment: { module: sh.module, entryPoint: "fs_main", targets: [{ format: "rgba8unorm", blend: getWebGpuBlendState(bm) }] },
        primitive: { topology: "triangle-list" },
      });
    }
    return cache[bm];
  }

  function uploadImageGpu(img) {
    if (!img || !img.dirty || !gpuQueue || !img.tex) return;
    gpuQueue.writeTexture(
      { texture: img.tex },
      img.rgba,
      { bytesPerRow: img.w * 4, rowsPerImage: img.h },
      [img.w, img.h, 1]
    );
    img.dirty = false;
  }

  function uploadTriBuffersGpu() {
    const vCount = (triVerts.length / 8) | 0;
    const iCount = triIndices.length;
    if (vCount === 0 || iCount === 0) return false;
    const vArr = new Float32Array(triVerts);
    const iArr = new Uint32Array(triIndices);
    const vBytes = (vArr.byteLength + 15) & ~15;
    const iBytes = (iArr.byteLength + 15) & ~15;
    if (!wgpuRes.triVbuf || wgpuRes.triVbufCap < vBytes) {
      wgpuRes.triVbuf?.destroy?.();
      const cap = Math.max(4096, vBytes * 2);
      wgpuRes.triVbuf = gpuDevice.createBuffer({ size: cap, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      wgpuRes.triVbufCap = cap;
    }
    if (!wgpuRes.triIbuf || wgpuRes.triIbufCap < iBytes) {
      wgpuRes.triIbuf?.destroy?.();
      const cap = Math.max(4096, iBytes * 2);
      wgpuRes.triIbuf = gpuDevice.createBuffer({ size: cap, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
      wgpuRes.triIbufCap = cap;
    }
    gpuQueue.writeBuffer(wgpuRes.triVbuf, 0, vArr);
    gpuQueue.writeBuffer(wgpuRes.triIbuf, 0, iArr);
    return true;
  }

  function flushVecBatch() {
    if (vecDst === 0 || (vecPrims.length === 0 && vecSpans.length === 0)) {
      vecPrims = [];
      vecSpans = [];
      vecChars = [];
      vecDst = 0;
      return;
    }
    const dst = images.get(vecDst);
    if (!dst) {
      vecPrims = []; vecSpans = []; vecChars = []; vecDst = 0;
      return;
    }

    if (backend === "webgpu" && gpuDevice) {
      if (dst.dirty) uploadImageGpu(dst);
      const gl = new ArrayBuffer(16);
      const glF = new Float32Array(gl);
      const glU = new Uint32Array(gl);
      glF[0] = dst.w;
      glF[1] = dst.h;
      glU[2] = vecPrims.length;
      glU[3] = vecSpans.length;
      gpuQueue.writeBuffer(wgpuRes.vecGlobalsBuf, 0, gl);

      if (vecPrims.length > 0) {
        const pf = new Float32Array(vecPrims.length * 16);
        for (let i = 0; i < vecPrims.length; i++) {
          const p = vecPrims[i];
          const o = i * 16;
          pf[o] = p.g0; pf[o+1] = p.g1; pf[o+2] = p.g2; pf[o+3] = p.g3;
          pf[o+4] = p.fr; pf[o+5] = p.fg; pf[o+6] = p.fb; pf[o+7] = p.fa;
          pf[o+8] = p.br; pf[o+9] = p.bg; pf[o+10] = p.bb; pf[o+11] = p.ba;
          pf[o+12] = p.radius; pf[o+13] = p.borderW; pf[o+14] = p.kind; pf[o+15] = 0;
        }
        gpuQueue.writeBuffer(wgpuRes.vecPrimsBuf, 0, pf);
      }
      if (vecSpans.length > 0) {
        const sb = new ArrayBuffer(vecSpans.length * 48);
        const sf = new Float32Array(sb);
        const su = new Uint32Array(sb);
        for (let i = 0; i < vecSpans.length; i++) {
          const sp = vecSpans[i];
          const o = i * 12;
          sf[o] = sp.x; sf[o+1] = sp.y; sf[o+2] = sp.scale; sf[o+3] = 0;
          sf[o+4] = sp.r; sf[o+5] = sp.g; sf[o+6] = sp.b; sf[o+7] = sp.a;
          su[o+8] = sp.start; su[o+9] = sp.len; su[o+10] = 0; su[o+11] = 0;
        }
        gpuQueue.writeBuffer(wgpuRes.vecSpansBuf, 0, sb);
      }
      if (vecChars.length > 0) {
        gpuQueue.writeBuffer(wgpuRes.vecCharsBuf, 0, new Uint32Array(vecChars));
      }

      const enc = gpuDevice.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view: dst.view, loadOp: "load", storeOp: "store" }],
      });
      pass.setPipeline(wgpuRes.vecPipe);
      pass.setBindGroup(0, wgpuRes.vecBg);
      pass.draw(3, 1, 0, 0);
      pass.end();
      gpuQueue.submit([enc.finish()]);
      drawCallCount++;
    } else {
      // Software SDF + bitmap text rasterizer
      const rgba = dst.rgba;
      const dw = dst.w, dh = dst.h;
      for (let i = 0; i < vecPrims.length; i++) {
        const p = vecPrims[i];
        if (p.kind < 0.5) {
          // Rounded rect
          const hw = p.g2 * 0.5, hh = p.g3 * 0.5;
          const cx = p.g0 + hw, cy = p.g1 + hh;
          const x0 = Math.max(0, Math.floor(p.g0 - 1));
          const y0 = Math.max(0, Math.floor(p.g1 - 1));
          const x1 = Math.min(dw - 1, Math.ceil(p.g0 + p.g2 + 1));
          const y1 = Math.min(dh - 1, Math.ceil(p.g1 + p.g3 + 1));
          const bw = p.borderW;
          const hasFill = p.fa > 0.001;
          const hasBorder = bw > 0 && p.ba > 0.001;
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const d = sdRbox(x + 0.5 - cx, y + 0.5 - cy, hw, hh, p.radius);
              const off = (y * dw + x) * 4;
              if (hasFill) {
                const cov = clamp01(0.5 - d);
                if (cov > 0) blendPixelSoft(rgba, off, p.fr, p.fg, p.fb, p.fa * cov, 0);
              }
              if (hasBorder) {
                const ring = Math.abs(d + bw * 0.5) - bw * 0.5;
                const bcov = clamp01(0.5 - ring);
                if (bcov > 0) blendPixelSoft(rgba, off, p.br, p.bg, p.bb, p.ba * bcov, 0);
              }
            }
          }
        } else if (p.kind < 1.5) {
          // Circle
          const pad = p.radius + (p.borderW > 0 ? p.borderW * 0.5 : 0) + 1.5;
          const x0 = Math.max(0, Math.floor(p.g0 - pad));
          const y0 = Math.max(0, Math.floor(p.g1 - pad));
          const x1 = Math.min(dw - 1, Math.ceil(p.g0 + pad));
          const y1 = Math.min(dh - 1, Math.ceil(p.g1 + pad));
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const d = Math.hypot(x + 0.5 - p.g0, y + 0.5 - p.g1) - p.radius;
              const dd = p.borderW <= 0 ? d : (Math.abs(d) - p.borderW * 0.5);
              const cov = clamp01(0.5 - dd);
              if (cov > 0) blendPixelSoft(rgba, (y * dw + x) * 4, p.fr, p.fg, p.fb, p.fa * cov, 0);
            }
          }
        } else {
          // Line segment
          const halfW = p.radius * 0.5;
          const pad = halfW + 1.5;
          const x0 = Math.max(0, Math.floor(Math.min(p.g0, p.g2) - pad));
          const y0 = Math.max(0, Math.floor(Math.min(p.g1, p.g3) - pad));
          const x1 = Math.min(dw - 1, Math.ceil(Math.max(p.g0, p.g2) + pad));
          const y1 = Math.min(dh - 1, Math.ceil(Math.max(p.g1, p.g3) + pad));
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const d = sdSeg(x + 0.5, y + 0.5, p.g0, p.g1, p.g2, p.g3) - halfW;
              const cov = clamp01(0.5 - d);
              if (cov > 0) blendPixelSoft(rgba, (y * dw + x) * 4, p.fr, p.fg, p.fb, p.fa * cov, 0);
            }
          }
        }
      }
      for (let s = 0; s < vecSpans.length; s++) {
        const sp = vecSpans[s];
        const sc = sp.scale;
        const x0 = Math.max(0, Math.floor(sp.x));
        const y0 = Math.max(0, Math.floor(sp.y));
        const x1 = Math.min(dw - 1, Math.ceil(sp.x + sp.len * 6 * sc));
        const y1 = Math.min(dh - 1, Math.ceil(sp.y + 7 * sc));
        for (let y = y0; y <= y1; y++) {
          const ly = y + 0.5 - sp.y;
          if (ly < 0 || ly >= 7 * sc) continue;
          const gy = Math.floor(ly / sc);
          for (let x = x0; x <= x1; x++) {
            const lx = x + 0.5 - sp.x;
            if (lx < 0) continue;
            const cell = Math.floor(lx / (6 * sc));
            if (cell >= sp.len) continue;
            const gxf = (lx - cell * 6 * sc) / sc;
            if (gxf >= 5) continue;
            const gx = Math.floor(gxf);
            const ch = vecChars[sp.start + cell];
            if (ch < 32 || ch > 126) continue;
            if (((FONT_5X7[ch - 32][gy] >> (4 - gx)) & 1) !== 0) {
              blendPixelSoft(rgba, (y * dw + x) * 4, sp.r, sp.g, sp.b, sp.a, 0);
            }
          }
        }
      }
      drawCallCount++;
    }

    vecPrims = [];
    vecSpans = [];
    vecChars = [];
    vecDst = 0;
  }

  const ensureVecDst = (dstId) => {
    if (vecDst !== 0 && vecDst !== dstId) flushVecBatch();
    vecDst = dstId;
  };

  function sampleSoft(src, u, v, filterMode, addressMode) {
    let su = u, sv = v;
    if (addressMode === 1) {
      su = su - Math.floor(su);
      sv = sv - Math.floor(sv);
    } else if (addressMode === 0) {
      if (su < 0 || su > 1 || sv < 0 || sv > 1) return [0, 0, 0, 0];
    } else {
      su = clamp01(su);
      sv = clamp01(sv);
    }
    const px = su * (src.w - 1);
    const py = sv * (src.h - 1);
    if (filterMode === 0) {
      const ix = Math.max(0, Math.min(src.w - 1, Math.round(px)));
      const iy = Math.max(0, Math.min(src.h - 1, Math.round(py)));
      const o = (iy * src.w + ix) * 4;
      return [src.rgba[o]/255, src.rgba[o+1]/255, src.rgba[o+2]/255, src.rgba[o+3]/255];
    }
    const x0 = Math.floor(px), y0 = Math.floor(py);
    const x1 = Math.min(src.w - 1, x0 + 1), y1 = Math.min(src.h - 1, y0 + 1);
    const fx = px - x0, fy = py - y0;
    const o00 = (y0 * src.w + x0) * 4;
    const o10 = (y0 * src.w + x1) * 4;
    const o01 = (y1 * src.w + x0) * 4;
    const o11 = (y1 * src.w + x1) * 4;
    const d = src.rgba;
    const out = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) {
      const top = d[o00 + c] * (1 - fx) + d[o10 + c] * fx;
      const bot = d[o01 + c] * (1 - fx) + d[o11 + c] * fx;
      out[c] = (top * (1 - fy) + bot * fy) / 255;
    }
    return out;
  }

  function applyColorM(r, g, b, a, mat, tr) {
    return [
      clamp01(r*mat[0] + g*mat[1] + b*mat[2] + a*mat[3] + tr[0]),
      clamp01(r*mat[4] + g*mat[5] + b*mat[6] + a*mat[7] + tr[1]),
      clamp01(r*mat[8] + g*mat[9] + b*mat[10] + a*mat[11] + tr[2]),
      clamp01(r*mat[12] + g*mat[13] + b*mat[14] + a*mat[15] + tr[3]),
    ];
  }

  function drawImageInternal(dstId, srcId, sx, sy, sw, sh, m00, m01, m02, m10, m11, m12, mat, tr, blendMode, filterMode) {
    const dst = images.get(dstId);
    const src = images.get(srcId);
    if (!dst || !src || !initialized) return;
    flushVecBatch();
    if (backend === "webgpu" && gpuDevice) {
      if (src.dirty) uploadImageGpu(src);
      if (dst.dirty) uploadImageGpu(dst);
      const u = new Float32Array(36);
      u[0] = dst.w; u[1] = dst.h; u[2] = src.w; u[3] = src.h;
      u[4] = sx; u[5] = sy; u[6] = sw; u[7] = sh;
      u[8] = m00; u[9] = m01; u[10] = m02;
      u[12] = m10; u[13] = m11; u[14] = m12;
      u.set(mat, 16);
      u.set(tr, 32);
      gpuQueue.writeBuffer(wgpuRes.spriteUbuf, 0, u);
      const bg = gpuDevice.createBindGroup({
        layout: wgpuRes.spriteBgl,
        entries: [
          { binding: 0, resource: { buffer: wgpuRes.spriteUbuf, size: u.byteLength } },
          { binding: 1, resource: filterMode === 1 ? wgpuRes.samplerLinear : wgpuRes.samplerNearest },
          { binding: 2, resource: src.view },
        ],
      });
      const enc = gpuDevice.createCommandEncoder();
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: dst.view, loadOp: "load", storeOp: "store" }] });
      pass.setPipeline(getSpritePipe(blendMode));
      pass.setBindGroup(0, bg);
      pass.draw(6, 1, 0, 0);
      pass.end();
      gpuQueue.submit([enc.finish()]);
      drawCallCount++;
    } else {
      const det = m00 * m11 - m01 * m10;
      if (Math.abs(det) < 1e-8) return;
      const invDet = 1 / det;
      const corners = [
        [m02, m12],
        [m00 * sw + m02, m10 * sw + m12],
        [m01 * sh + m02, m11 * sh + m12],
        [m00 * sw + m01 * sh + m02, m10 * sw + m11 * sh + m12],
      ];
      let minX = dst.w, minY = dst.h, maxX = 0, maxY = 0;
      for (const [cx, cy] of corners) {
        if (cx < minX) minX = cx;
        if (cy < minY) minY = cy;
        if (cx > maxX) maxX = cx;
        if (cy > maxY) maxY = cy;
      }
      const x0 = Math.max(0, Math.floor(minX));
      const y0 = Math.max(0, Math.floor(minY));
      const x1 = Math.min(dst.w - 1, Math.ceil(maxX));
      const y1 = Math.min(dst.h - 1, Math.ceil(maxY));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - m02;
          const dy = y + 0.5 - m12;
          const lx = (m11 * dx - m01 * dy) * invDet;
          const ly = (-m10 * dx + m00 * dy) * invDet;
          if (lx < 0 || ly < 0 || lx > sw || ly > sh) continue;
          const u = (sx + lx) / Math.max(src.w, 1);
          const v = (sy + ly) / Math.max(src.h, 1);
          const sc = sampleSoft(src, u, v, filterMode, 2);
          const cc = applyColorM(sc[0], sc[1], sc[2], sc[3], mat, tr);
          blendPixelSoft(dst.rgba, (y * dst.w + x) * 4, cc[0], cc[1], cc[2], cc[3], blendMode);
        }
      }
      drawCallCount++;
    }
  }

  function rasterizeTriSoft(dst, src, v0, v1, v2, blendMode, filterMode, addressMode, useColorM) {
    const x0 = v0[0], y0 = v0[1], x1 = v1[0], y1 = v1[1], x2 = v2[0], y2 = v2[1];
    const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (Math.abs(area) < 1e-6) return;
    const invA = 1 / area;
    const bx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const by0 = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const bx1 = Math.min(dst.w - 1, Math.ceil(Math.max(x0, x1, x2)));
    const by1 = Math.min(dst.h - 1, Math.ceil(Math.max(y0, y1, y2)));
    const idMat = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
    const idTr = [0,0,0,0];
    const mat = useColorM ? cm : idMat;
    const tr = useColorM ? cmt : idTr;

    for (let y = by0; y <= by1; y++) {
      const py = y + 0.5;
      for (let x = bx0; x <= bx1; x++) {
        const px = x + 0.5;
        const w0 = ((x1 - px) * (y2 - py) - (y1 - py) * (x2 - px)) * invA;
        const w1 = ((x2 - px) * (y0 - py) - (y2 - py) * (x0 - px)) * invA;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        let r = v0[4]*w0 + v1[4]*w1 + v2[4]*w2;
        let g = v0[5]*w0 + v1[5]*w1 + v2[5]*w2;
        let b = v0[6]*w0 + v1[6]*w1 + v2[6]*w2;
        let a = v0[7]*w0 + v1[7]*w1 + v2[7]*w2;
        if (src) {
          const sx = v0[2]*w0 + v1[2]*w1 + v2[2]*w2;
          const sy = v0[3]*w0 + v1[3]*w1 + v2[3]*w2;
          const tc = sampleSoft(src, sx / Math.max(src.w, 1), sy / Math.max(src.h, 1), filterMode, addressMode);
          r *= tc[0]; g *= tc[1]; b *= tc[2]; a *= tc[3];
        }
        if (useColorM) {
          const cc = applyColorM(r, g, b, a, mat, tr);
          r = cc[0]; g = cc[1]; b = cc[2]; a = cc[3];
        }
        blendPixelSoft(dst.rgba, (y * dst.w + x) * 4, r, g, b, a, blendMode);
      }
    }
  }

  function attachDomListeners(targetCanvas) {
    if (cleanupListeners) { cleanupListeners(); cleanupListeners = null; }
    if (!targetCanvas || typeof window === "undefined") return;

    const toLocal = (e) => {
      const rect = targetCanvas.getBoundingClientRect();
      const sx = rect.width > 0 ? targetCanvas.width / rect.width : 1;
      const sy = rect.height > 0 ? targetCanvas.height / rect.height : 1;
      return [Math.round((e.clientX - rect.left) * sx), Math.round((e.clientY - rect.top) * sy)];
    };

    const onKeyDown = (e) => {
      const ek = mapDomKeyToEris(e);
      if (ek > 0) pushEvent(1, ek, 0);
      if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        pushEvent(8, e.key.codePointAt(0) || 0, 0);
      }
      if (ek === 32 || (ek >= 132 && ek <= 135) || ek === 128) e.preventDefault();
    };
    const onKeyUp = (e) => {
      const ek = mapDomKeyToEris(e);
      if (ek > 0) pushEvent(2, ek, 0);
    };
    const onMouseMove = (e) => {
      const [lx, ly] = toLocal(e);
      pushEvent(3, lx, ly);
    };
    const onMouseDown = (e) => {
      const [lx, ly] = toLocal(e);
      pushEvent(3, lx, ly);
      pushEvent(4, e.button === 1 ? 1 : (e.button === 2 ? 2 : 0), 0);
    };
    const onMouseUp = (e) => {
      pushEvent(5, e.button === 1 ? 1 : (e.button === 2 ? 2 : 0), 0);
    };
    const onWheel = (e) => {
      pushEvent(6, Math.round(e.deltaX), Math.round(-e.deltaY > 0 ? 1 : (e.deltaY > 0 ? -1 : 0)));
    };
    const onResize = () => {
      if (targetCanvas.width > 0 && targetCanvas.height > 0) {
        winW = targetCanvas.width;
        winH = targetCanvas.height;
        pushEvent(7, winW, winH);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    targetCanvas.addEventListener("mousemove", onMouseMove);
    targetCanvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    targetCanvas.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", onResize);

    cleanupListeners = () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      targetCanvas.removeEventListener("mousemove", onMouseMove);
      targetCanvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      targetCanvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
  }

  function ensureCanvas(w, h) {
    if (!canvas && typeof document !== "undefined") {
      canvas = document.querySelector("canvas") || document.createElement("canvas");
      if (!canvas.parentNode && document.body) {
        document.body.appendChild(canvas);
      }
    }
    if (canvas) {
      canvas.width = w;
      canvas.height = h;
      if (backend === "webgpu" && gpuDevice) {
        gpuCtx = canvas.getContext("webgpu");
        if (gpuCtx) {
          gpuCtx.configure({ device: gpuDevice, format: canvasFormat, alphaMode: "opaque" });
        } else {
          backend = "software";
          setAdapterName("Web Software RGBA (Canvas2D)");
          ctx2d = canvas.getContext("2d");
        }
      } else {
        ctx2d = canvas.getContext("2d");
      }
      attachDomListeners(canvas);
    }
  }

  // All 51 eris_wgpu_* imports matching native/eris_wgpu.h
  const imports = {
    eris_wgpu_init() {
      if (initialized) return 0;
      if (backend === "webgpu" && gpuDevice) {
        initWebGpuResources();
      }
      initialized = true;
      return 0;
    },
    eris_wgpu_shutdown() {
      flushVecBatch();
      for (const img of images.values()) {
        img.tex?.destroy?.();
      }
      images.clear();
      shaders.clear();
      if (cleanupListeners) { cleanupListeners(); cleanupListeners = null; }
      initialized = false;
    },
    eris_wgpu_print_adapter() {
      console.log(`GPU Adapter: ${adapterName}`);
    },
    eris_wgpu_adapter_len() {
      return adapterBytes.length;
    },
    eris_wgpu_adapter_u8(idx) {
      if (idx < 0 || idx >= adapterBytes.length) return -1;
      return adapterBytes[idx];
    },

    eris_wgpu_image_create(width, height) {
      if (width <= 0 || height <= 0) return -1;
      const id = nextImageId++;
      const rgba = new Uint8ClampedArray(width * height * 4);
      const img = { id, w: width, h: height, rgba, dirty: false, tex: null, view: null };
      if (backend === "webgpu" && gpuDevice) {
        img.tex = gpuDevice.createTexture({
          size: [width, height, 1],
          format: "rgba8unorm",
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
        });
        img.view = img.tex.createView();
      }
      images.set(id, img);
      return id;
    },
    eris_wgpu_image_destroy(id) {
      const img = images.get(id);
      if (!img) return;
      if (vecDst === id) flushVecBatch();
      img.tex?.destroy?.();
      images.delete(id);
    },
    eris_wgpu_image_width(id) {
      const img = images.get(id);
      return img ? img.w : 0;
    },
    eris_wgpu_image_height(id) {
      const img = images.get(id);
      return img ? img.h : 0;
    },
    eris_wgpu_image_clear(id, r, g, b, a) {
      const img = images.get(id);
      if (!img) return;
      if (vecDst === id) { vecPrims = []; vecSpans = []; vecChars = []; vecDst = 0; }
      else if (vecDst !== 0) flushVecBatch();
      const br = Math.round(clamp01(r) * 255);
      const bg = Math.round(clamp01(g) * 255);
      const bb = Math.round(clamp01(b) * 255);
      const ba = Math.round(clamp01(a) * 255);
      const d = img.rgba;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = br; d[i+1] = bg; d[i+2] = bb; d[i+3] = ba;
      }
      img.dirty = false;
      if (backend === "webgpu" && gpuDevice && img.tex) {
        const enc = gpuDevice.createCommandEncoder();
        const pass = enc.beginRenderPass({
          colorAttachments: [{
            view: img.view,
            loadOp: "clear",
            storeOp: "store",
            clearValue: { r: clamp01(r), g: clamp01(g), b: clamp01(b), a: clamp01(a) },
          }],
        });
        pass.end();
        gpuQueue.submit([enc.finish()]);
      }
    },
    eris_wgpu_image_set_pixel(id, x, y, r, g, b, a) {
      const img = images.get(id);
      if (!img || x < 0 || y < 0 || x >= img.w || y >= img.h) return;
      const off = (y * img.w + x) * 4;
      img.rgba[off] = r & 0xFF;
      img.rgba[off + 1] = g & 0xFF;
      img.rgba[off + 2] = b & 0xFF;
      img.rgba[off + 3] = a & 0xFF;
      img.dirty = true;
    },
    eris_wgpu_image_upload(id) {
      const img = images.get(id);
      if (!img || !img.dirty) return;
      if (backend === "webgpu" && gpuDevice) uploadImageGpu(img);
      else img.dirty = false;
    },
    eris_wgpu_flush() {
      flushVecBatch();
    },

    eris_wgpu_colorm_reset() {
      cm = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
      cmt = [0,0,0,0];
    },
    eris_wgpu_colorm_set_row(row, c0, c1, c2, c3, c4) {
      if (row < 0 || row > 3) return;
      const o = row * 4;
      cm[o] = c0; cm[o+1] = c1; cm[o+2] = c2; cm[o+3] = c3;
      cmt[row] = c4;
    },

    eris_wgpu_draw_image(dstId, srcId, sx, sy, sw, sh, m00, m01, m02, m10, m11, m12, cr, cg, cb, ca, blendMode, filterMode) {
      drawImageInternal(
        dstId, srcId, sx, sy, sw, sh, m00, m01, m02, m10, m11, m12,
        [cr,0,0,0, 0,cg,0,0, 0,0,cb,0, 0,0,0,ca], [0,0,0,0],
        blendMode, filterMode
      );
    },
    eris_wgpu_draw_image_cm(dstId, srcId, sx, sy, sw, sh, m00, m01, m02, m10, m11, m12, blendMode, filterMode) {
      drawImageInternal(
        dstId, srcId, sx, sy, sw, sh, m00, m01, m02, m10, m11, m12,
        cm, cmt, blendMode, filterMode
      );
    },

    eris_wgpu_tri_begin() {
      triVerts = [];
      triIndices = [];
    },
    eris_wgpu_tri_vertex(dstX, dstY, srcX, srcY, r, g, b, a) {
      triVerts.push(dstX, dstY, srcX, srcY, r, g, b, a);
    },
    eris_wgpu_tri_index(idx) {
      triIndices.push(idx >>> 0);
    },
    eris_wgpu_tri_draw(dstId, srcId, blendMode, filterMode, addressMode, useColorM) {
      const dst = images.get(dstId);
      if (!dst || !initialized || triVerts.length === 0 || triIndices.length === 0) return;
      flushVecBatch();
      const src = (srcId > 0 && srcId !== dstId) ? images.get(srcId) : null;
      if (backend === "webgpu" && gpuDevice) {
        if (src && src.dirty) uploadImageGpu(src);
        if (dst.dirty) uploadImageGpu(dst);
        if (!uploadTriBuffersGpu()) return;
        const u = new Float32Array(28);
        u[0] = dst.w; u[1] = dst.h;
        u[2] = src ? src.w : 1; u[3] = src ? src.h : 1;
        u[4] = addressMode; u[5] = src ? 1 : 0;
        if (useColorM) {
          u.set(cm, 8);
          u.set(cmt, 24);
        } else {
          u[8] = 1; u[13] = 1; u[18] = 1; u[23] = 1;
        }
        gpuQueue.writeBuffer(wgpuRes.triUbuf, 0, u);
        const bg = gpuDevice.createBindGroup({
          layout: wgpuRes.triBgl,
          entries: [
            { binding: 0, resource: { buffer: wgpuRes.triUbuf, size: u.byteLength } },
            { binding: 1, resource: filterMode === 1 ? wgpuRes.samplerLinear : wgpuRes.samplerNearest },
            { binding: 2, resource: src ? src.view : wgpuRes.whiteView },
          ],
        });
        const enc = gpuDevice.createCommandEncoder();
        const pass = enc.beginRenderPass({ colorAttachments: [{ view: dst.view, loadOp: "load", storeOp: "store" }] });
        pass.setPipeline(getTriPipe(blendMode));
        pass.setBindGroup(0, bg);
        pass.setVertexBuffer(0, wgpuRes.triVbuf, 0, triVerts.length * 4);
        pass.setIndexBuffer(wgpuRes.triIbuf, "uint32", 0, triIndices.length * 4);
        pass.drawIndexed(triIndices.length, 1, 0, 0, 0);
        pass.end();
        gpuQueue.submit([enc.finish()]);
        drawCallCount++;
      } else {
        for (let i = 0; i + 2 < triIndices.length; i += 3) {
          const i0 = triIndices[i] * 8;
          const i1 = triIndices[i + 1] * 8;
          const i2 = triIndices[i + 2] * 8;
          rasterizeTriSoft(
            dst, src,
            triVerts.slice(i0, i0 + 8),
            triVerts.slice(i1, i1 + 8),
            triVerts.slice(i2, i2 + 8),
            blendMode, filterMode, addressMode, !!useColorM
          );
        }
        drawCallCount++;
      }
    },

    eris_wgpu_shader_create(wgslPtr) {
      const body = readCStr(wgslPtr);
      if (!body || !body.includes("fn eris_fragment")) {
        setLastError("WGSL shader must define fn eris_fragment(...)");
        return -1;
      }
      const id = nextShaderId++;
      const sh = {
        id,
        body,
        u: new Float32Array(32), // 8 * vec4
        module: null,
        rectPipes: new Array(ERIS_WGPU_BLEND_COUNT).fill(null),
        triPipes: new Array(ERIS_WGPU_BLEND_COUNT).fill(null),
      };
      if (backend === "webgpu" && gpuDevice) {
        const full = SHADER_PREFIX_WGSL + body + SHADER_SUFFIX_WGSL;
        gpuDevice.pushErrorScope("validation");
        const mod = gpuDevice.createShaderModule({ code: full });
        sh.module = mod;
        gpuDevice.popErrorScope().then((err) => {
          if (err) setLastError(err.message);
        });
      }
      shaders.set(id, sh);
      setLastError("");
      return id;
    },
    eris_wgpu_shader_destroy(id) {
      shaders.delete(id);
    },
    eris_wgpu_shader_set_vec4(id, slot, x, y, z, w) {
      const sh = shaders.get(id);
      if (!sh || slot < 0 || slot >= 8) return;
      const o = slot * 4;
      sh.u[o] = x; sh.u[o+1] = y; sh.u[o+2] = z; sh.u[o+3] = w;
    },
    eris_wgpu_draw_rect_shader4(dstId, shaderId, w, h, src0Id, src1Id, src2Id, src3Id, m00, m01, m02, m10, m11, m12, blendMode, filterMode) {
      const dst = images.get(dstId);
      const sh = shaders.get(shaderId);
      if (!dst || !sh || !initialized) return;
      flushVecBatch();
      const s0 = (src0Id > 0 && src0Id !== dstId) ? images.get(src0Id) : null;
      const s1 = (src1Id > 0 && src1Id !== dstId) ? images.get(src1Id) : null;
      const s2 = (src2Id > 0 && src2Id !== dstId) ? images.get(src2Id) : null;
      const s3 = (src3Id > 0 && src3Id !== dstId) ? images.get(src3Id) : null;
      if (backend === "webgpu" && gpuDevice && sh.module) {
        if (s0?.dirty) uploadImageGpu(s0);
        if (s1?.dirty) uploadImageGpu(s1);
        if (s2?.dirty) uploadImageGpu(s2);
        if (s3?.dirty) uploadImageGpu(s3);
        if (dst.dirty) uploadImageGpu(dst);
        const u = new Float32Array(48);
        u[0] = dst.w; u[1] = dst.h; u[2] = s0 ? s0.w : 1; u[3] = s0 ? s0.h : 1;
        u[4] = w; u[5] = h; u[6] = s1 ? s1.w : 1; u[7] = s1 ? s1.h : 1;
        u[8] = m00; u[9] = m01; u[10] = m02;
        u[12] = m10; u[13] = m11; u[14] = m12;
        u.set(sh.u, 16);
        gpuQueue.writeBuffer(wgpuRes.shaderUbuf, 0, u);
        const bg = gpuDevice.createBindGroup({
          layout: wgpuRes.shaderBgl,
          entries: [
            { binding: 0, resource: { buffer: wgpuRes.shaderUbuf, size: u.byteLength } },
            { binding: 1, resource: filterMode === 1 ? wgpuRes.samplerLinear : wgpuRes.samplerNearest },
            { binding: 2, resource: s0 ? s0.view : wgpuRes.whiteView },
            { binding: 3, resource: s1 ? s1.view : wgpuRes.whiteView },
            { binding: 4, resource: s2 ? s2.view : wgpuRes.whiteView },
            { binding: 5, resource: s3 ? s3.view : wgpuRes.whiteView },
          ],
        });
        const enc = gpuDevice.createCommandEncoder();
        const pass = enc.beginRenderPass({ colorAttachments: [{ view: dst.view, loadOp: "load", storeOp: "store" }] });
        pass.setPipeline(getShaderPipe(sh, false, blendMode));
        pass.setBindGroup(0, bg);
        pass.draw(6, 1, 0, 0);
        pass.end();
        gpuQueue.submit([enc.finish()]);
        drawCallCount++;
      } else {
        // Software fallback: copy/blend src0 if provided, else subtle procedural gradient from uniforms
        if (s0) {
          drawImageInternal(dstId, src0Id, 0, 0, s0.w, s0.h, m00 * (w / Math.max(s0.w, 1)), m01, m02, m10, m11 * (h / Math.max(s0.h, 1)), m12, [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1], [0,0,0,0], blendMode, filterMode);
        } else {
          const x0 = Math.max(0, Math.floor(m02));
          const y0 = Math.max(0, Math.floor(m12));
          const x1 = Math.min(dst.w - 1, Math.ceil(m02 + w));
          const y1 = Math.min(dst.h - 1, Math.ceil(m12 + h));
          const t = sh.u[0] || 0;
          const rw = Math.max(1, x1 - x0), rh = Math.max(1, y1 - y0);
          for (let y = y0; y <= y1; y++) {
            const v = (y - y0) / rh;
            for (let x = x0; x <= x1; x++) {
              const u = (x - x0) / rw;
              const sr = clamp01(0.05 + 0.14 * u + 0.08 * Math.sin(t * 0.5 + v * 3.0));
              const sg = clamp01(0.07 + 0.10 * (1 - v) + 0.05 * Math.cos(t * 0.4 + u * 2.5));
              const sb = clamp01(0.16 + 0.22 * v + 0.08 * Math.sin(u * 2.0 + t * 0.3));
              blendPixelSoft(dst.rgba, (y * dst.w + x) * 4, sr, sg, sb, 1.0, blendMode);
            }
          }
          drawCallCount++;
        }
      }
    },
    eris_wgpu_draw_rect_shader(dstId, shaderId, w, h, src0Id, src1Id, m00, m01, m02, m10, m11, m12, blendMode, filterMode) {
      imports.eris_wgpu_draw_rect_shader4(dstId, shaderId, w, h, src0Id, src1Id, 0, 0, m00, m01, m02, m10, m11, m12, blendMode, filterMode);
    },
    eris_wgpu_draw_triangles_shader4(dstId, shaderId, src0Id, src1Id, src2Id, src3Id, blendMode, filterMode) {
      const dst = images.get(dstId);
      const sh = shaders.get(shaderId);
      if (!dst || !sh || !initialized || triVerts.length === 0 || triIndices.length === 0) return;
      flushVecBatch();
      const s0 = (src0Id > 0 && src0Id !== dstId) ? images.get(src0Id) : null;
      const s1 = (src1Id > 0 && src1Id !== dstId) ? images.get(src1Id) : null;
      const s2 = (src2Id > 0 && src2Id !== dstId) ? images.get(src2Id) : null;
      const s3 = (src3Id > 0 && src3Id !== dstId) ? images.get(src3Id) : null;
      if (backend === "webgpu" && gpuDevice && sh.module) {
        if (s0?.dirty) uploadImageGpu(s0);
        if (s1?.dirty) uploadImageGpu(s1);
        if (s2?.dirty) uploadImageGpu(s2);
        if (s3?.dirty) uploadImageGpu(s3);
        if (dst.dirty) uploadImageGpu(dst);
        if (!uploadTriBuffersGpu()) return;
        const u = new Float32Array(48);
        u[0] = dst.w; u[1] = dst.h; u[2] = s0 ? s0.w : 1; u[3] = s0 ? s0.h : 1;
        u[6] = s1 ? s1.w : 1; u[7] = s1 ? s1.h : 1;
        u.set(sh.u, 16);
        gpuQueue.writeBuffer(wgpuRes.shaderUbuf, 0, u);
        const bg = gpuDevice.createBindGroup({
          layout: wgpuRes.shaderBgl,
          entries: [
            { binding: 0, resource: { buffer: wgpuRes.shaderUbuf, size: u.byteLength } },
            { binding: 1, resource: filterMode === 1 ? wgpuRes.samplerLinear : wgpuRes.samplerNearest },
            { binding: 2, resource: s0 ? s0.view : wgpuRes.whiteView },
            { binding: 3, resource: s1 ? s1.view : wgpuRes.whiteView },
            { binding: 4, resource: s2 ? s2.view : wgpuRes.whiteView },
            { binding: 5, resource: s3 ? s3.view : wgpuRes.whiteView },
          ],
        });
        const enc = gpuDevice.createCommandEncoder();
        const pass = enc.beginRenderPass({ colorAttachments: [{ view: dst.view, loadOp: "load", storeOp: "store" }] });
        pass.setPipeline(getShaderPipe(sh, true, blendMode));
        pass.setBindGroup(0, bg);
        pass.setVertexBuffer(0, wgpuRes.triVbuf, 0, triVerts.length * 4);
        pass.setIndexBuffer(wgpuRes.triIbuf, "uint32", 0, triIndices.length * 4);
        pass.drawIndexed(triIndices.length, 1, 0, 0, 0);
        pass.end();
        gpuQueue.submit([enc.finish()]);
        drawCallCount++;
      } else {
        imports.eris_wgpu_tri_draw(dstId, src0Id, blendMode, filterMode, 2, 0);
      }
    },
    eris_wgpu_draw_triangles_shader(dstId, shaderId, src0Id, src1Id, blendMode, filterMode) {
      imports.eris_wgpu_draw_triangles_shader4(dstId, shaderId, src0Id, src1Id, 0, 0, blendMode, filterMode);
    },

    eris_wgpu_draw_rect(dstId, x, y, w, h, r, g, b, a, radius, borderW, br, bg, bb, ba) {
      if (!images.has(dstId)) return;
      ensureVecDst(dstId);
      if (vecSpans.length > 0 || vecPrims.length >= MAX_PRIMS) flushVecBatch();
      vecDst = dstId;
      vecPrims.push({ g0: x, g1: y, g2: w, g3: h, fr: r, fg: g, fb: b, fa: a, br, bg, bb, ba, radius, borderW, kind: 0 });
    },
    eris_wgpu_draw_circle(dstId, cx, cy, radius, r, g, b, a, strokeW) {
      if (!images.has(dstId)) return;
      ensureVecDst(dstId);
      if (vecSpans.length > 0 || vecPrims.length >= MAX_PRIMS) flushVecBatch();
      vecDst = dstId;
      vecPrims.push({ g0: cx, g1: cy, g2: 0, g3: 0, fr: r, fg: g, fb: b, fa: a, br: 0, bg: 0, bb: 0, ba: 0, radius, borderW: strokeW, kind: 1 });
    },
    eris_wgpu_draw_line(dstId, x0, y0, x1, y1, width, r, g, b, a) {
      if (!images.has(dstId)) return;
      ensureVecDst(dstId);
      if (vecSpans.length > 0 || vecPrims.length >= MAX_PRIMS) flushVecBatch();
      vecDst = dstId;
      vecPrims.push({ g0: x0, g1: y0, g2: x1, g3: y1, fr: r, fg: g, fb: b, fa: a, br: 0, bg: 0, bb: 0, ba: 0, radius: width > 0 ? width : 1, borderW: 0, kind: 2 });
    },
    eris_wgpu_draw_text(dstId, x, y, textPtr, scale, r, g, b, a) {
      if (!images.has(dstId)) return;
      const text = readCStr(textPtr);
      if (!text.length) return;
      ensureVecDst(dstId);
      if (vecSpans.length >= MAX_SPANS || vecChars.length + text.length > MAX_CHARS) flushVecBatch();
      vecDst = dstId;
      const start = vecChars.length;
      for (let i = 0; i < text.length && vecChars.length < MAX_CHARS; i++) {
        vecChars.push(text.charCodeAt(i) & 0xFF);
      }
      vecSpans.push({ x, y, scale: scale > 0 ? scale : 1, r, g, b, a, start, len: vecChars.length - start });
    },

    eris_wgpu_read_image(id) {
      const img = images.get(id);
      if (!img) return -1;
      flushVecBatch();
      readBuf = new Uint8Array(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength).slice();
      return readBuf.length;
    },
    eris_wgpu_read_u8(idx) {
      if (idx < 0 || idx >= readBuf.length) return 0;
      return readBuf[idx];
    },

    eris_wgpu_draw_call_count() {
      return drawCallCount | 0;
    },
    eris_wgpu_reset_draw_call_count() {
      drawCallCount = 0;
    },
    eris_wgpu_last_error_len() {
      return lastErrorBytes.length;
    },
    eris_wgpu_last_error_u8(idx) {
      if (idx < 0 || idx >= lastErrorBytes.length) return -1;
      return lastErrorBytes[idx];
    },

    eris_wgpu_window_open(titlePtr, w, h, _resizable) {
      winW = w > 0 ? w : 800;
      winH = h > 0 ? h : 600;
      const title = readCStr(titlePtr);
      if (typeof document !== "undefined" && title) document.title = title;
      ensureCanvas(winW, winH);
      winOpen = true;
      return 0;
    },
    eris_wgpu_window_close() {
      winOpen = false;
      if (cleanupListeners) { cleanupListeners(); cleanupListeners = null; }
    },
    eris_wgpu_window_is_open() {
      return winOpen ? 1 : 0;
    },
    eris_wgpu_window_set_title(titlePtr) {
      const title = readCStr(titlePtr);
      if (typeof document !== "undefined" && title) document.title = title;
    },
    eris_wgpu_window_set_size(w, h) {
      if (w > 0) winW = w;
      if (h > 0) winH = h;
      if (canvas) {
        canvas.width = winW;
        canvas.height = winH;
      }
    },
    eris_wgpu_window_width() {
      return winW | 0;
    },
    eris_wgpu_window_height() {
      return winH | 0;
    },
    eris_wgpu_window_poll() {
      return winOpen ? 1 : 0;
    },
    eris_wgpu_window_event_count() {
      return events.length;
    },
    eris_wgpu_window_event_type(idx) {
      return (idx >= 0 && idx < events.length) ? events[idx].type : 0;
    },
    eris_wgpu_window_event_a(idx) {
      return (idx >= 0 && idx < events.length) ? events[idx].a : 0;
    },
    eris_wgpu_window_event_b(idx) {
      return (idx >= 0 && idx < events.length) ? events[idx].b : 0;
    },
    eris_wgpu_window_present(srcId) {
      const img = images.get(srcId);
      if (!img) return -1;
      flushVecBatch();
      events.length = 0; // consumed for this frame
      if (backend === "webgpu" && gpuDevice && gpuCtx && img.view) {
        const curTex = gpuCtx.getCurrentTexture();
        const bg = gpuDevice.createBindGroup({
          layout: wgpuRes.blitBgl,
          entries: [
            { binding: 0, resource: wgpuRes.samplerLinear },
            { binding: 1, resource: img.view },
          ],
        });
        const enc = gpuDevice.createCommandEncoder();
        const pass = enc.beginRenderPass({
          colorAttachments: [{ view: curTex.createView(), loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }],
        });
        pass.setPipeline(wgpuRes.blitPipe);
        pass.setBindGroup(0, bg);
        pass.draw(3, 1, 0, 0);
        pass.end();
        gpuQueue.submit([enc.finish()]);
        return 0;
      }
      if (ctx2d && typeof ImageData !== "undefined") {
        const idata = new ImageData(img.rgba, img.w, img.h);
        if (canvas && (canvas.width !== img.w || canvas.height !== img.h)) {
          if (!offscreenCanvas && typeof document !== "undefined") {
            offscreenCanvas = document.createElement("canvas");
          }
          if (offscreenCanvas) {
            offscreenCanvas.width = img.w;
            offscreenCanvas.height = img.h;
            offscreenCtx = offscreenCanvas.getContext("2d");
            offscreenCtx.putImageData(idata, 0, 0);
            ctx2d.drawImage(offscreenCanvas, 0, 0, canvas.width, canvas.height);
          }
        } else {
          ctx2d.putImageData(idata, 0, 0);
        }
      }
      return 0;
    },
  };

  return {
    imports,
    backend,
    get adapterName() { return adapterName; },
    get canvas() { return canvas; },
    setMemory(m) { memory = m; },
    pushEvent,
    clearEvents() { events.length = 0; },
    getImageRgba(id) {
      const img = images.get(id);
      return img ? img.rgba : null;
    },
    async readImageAsync(id) {
      const img = images.get(id);
      if (!img) return null;
      flushVecBatch();
      if (backend === "webgpu" && gpuDevice && img.tex) {
        const rowBytes = img.w * 4;
        const paddedRow = (rowBytes + 255) & ~255;
        const size = paddedRow * img.h;
        const rbuf = gpuDevice.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
        const enc = gpuDevice.createCommandEncoder();
        enc.copyTextureToBuffer({ texture: img.tex }, { buffer: rbuf, bytesPerRow: paddedRow, rowsPerImage: img.h }, [img.w, img.h, 1]);
        gpuQueue.submit([enc.finish()]);
        await rbuf.mapAsync(GPUMapMode.READ);
        const mapped = new Uint8Array(rbuf.getMappedRange());
        const out = new Uint8ClampedArray(img.w * img.h * 4);
        for (let y = 0; y < img.h; y++) {
          out.set(mapped.subarray(y * paddedRow, y * paddedRow + rowBytes), y * rowBytes);
        }
        rbuf.unmap();
        rbuf.destroy();
        return out;
      }
      return img.rgba.slice();
    },
  };
}

/**
 * All-in-one loader for ErisScript `.wasm` apps using eris-wgpu.
 */
export async function loadErisWgpuApp(wasmSource, options = {}) {
  const wgpu = await createErisWgpuRuntime({
    canvas: options.canvas || null,
    preferWebGPU: options.preferWebGPU !== false,
  });

  let memory = null;
  let logBuf = "";
  let errBuf = "";
  const onLog = options.onLog || ((line) => console.log(line));
  const onErr = options.onErr || ((line) => console.error(line));

  const readStr = (ptr, len) => {
    if (!memory || len <= 0) return "";
    return TEXT_DECODER.decode(new Uint8Array(memory.buffer, ptr >>> 0, len >>> 0));
  };

  const domNodes = new Map();
  let nextDomId = 1;
  const env = {
    eris_wasm_log(ptr, len) {
      logBuf += readStr(ptr, len);
      let idx;
      while ((idx = logBuf.indexOf("\n")) >= 0) {
        onLog(logBuf.slice(0, idx));
        logBuf = logBuf.slice(idx + 1);
      }
    },
    eris_wasm_err(ptr, len) {
      errBuf += readStr(ptr, len);
      let idx;
      while ((idx = errBuf.indexOf("\n")) >= 0) {
        onErr(errBuf.slice(0, idx));
        errBuf = errBuf.slice(idx + 1);
      }
    },
    eris_wasm_panic(ptr, len) {
      const msg = readStr(ptr, len);
      throw new Error(`ErisScript wasm panic: ${msg}`);
    },
    eris_wasm_now_ms() {
      return Date.now();
    },
    eris_dom_create() { return nextDomId++; },
    eris_dom_text() { return nextDomId++; },
    eris_dom_set_attr() {},
    eris_dom_append() {},
    eris_dom_mount() {},
    eris_dom_clear() {},
    ...wgpu.imports,
    ...(options.env || {}),
  };

  let bytes;
  if (typeof wasmSource === "string" || wasmSource instanceof URL) {
    const resp = await fetch(wasmSource);
    if (!resp.ok) throw new Error(`Failed to fetch wasm: ${resp.status}`);
    bytes = await resp.arrayBuffer();
  } else {
    bytes = wasmSource;
  }

  const { instance } = await WebAssembly.instantiate(bytes, { env });
  memory = instance.exports.memory;
  wgpu.setMemory(memory);

  const withCBytes = (data, fn) => {
    const alloc = instance.exports.eris_wasm_alloc;
    const freeFn = instance.exports.eris_wasm_free;
    const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (u8.length === 0) return fn(0, 0);
    const ptr = alloc(u8.length);
    new Uint8Array(memory.buffer, ptr >>> 0, u8.length).set(u8);
    try { return fn(ptr, u8.length); }
    finally { freeFn(ptr); }
  };

  const vfs = {
    writeFile(path, data) {
      const pBytes = TEXT_ENCODER.encode(path);
      const dBytes = typeof data === "string" ? TEXT_ENCODER.encode(data) : (data instanceof Uint8Array ? data : new Uint8Array(data));
      return withCBytes(pBytes, (pPtr, pLen) => withCBytes(dBytes, (dPtr, dLen) => instance.exports.eris_vfs_write(pPtr, pLen, dPtr, dLen)));
    },
    readFile(path) {
      const pBytes = TEXT_ENCODER.encode(path);
      return withCBytes(pBytes, (pPtr, pLen) => {
        const len = instance.exports.eris_vfs_read_len(pPtr, pLen);
        if (len < 0) return null;
        if (len === 0) return new Uint8Array(0);
        const ptr = instance.exports.eris_vfs_read_ptr(pPtr, pLen);
        return new Uint8Array(memory.buffer, ptr >>> 0, len >>> 0).slice();
      });
    },
    clear() { instance.exports.eris_vfs_clear?.(); },
  };

  if (options.assets && typeof options.assets === "object") {
    for (const [k, v] of Object.entries(options.assets)) {
      vfs.writeFile(k, v);
    }
  }

  const flushLogs = () => {
    if (logBuf.length > 0) { onLog(logBuf); logBuf = ""; }
    if (errBuf.length > 0) { onErr(errBuf); errBuf = ""; }
  };

  if (options.runMain !== false && typeof instance.exports.main === "function") {
    instance.exports.main();
    flushLogs();
  }
  if (options.runWebInit !== false && typeof instance.exports.web_init === "function") {
    instance.exports.web_init();
    flushLogs();
  }

  let rafId = null;
  let running = false;
  let lastTs = 0;

  const step = (dtMs = 16.666) => {
    const fn = instance.exports.web_frame || instance.exports.eris_web_frame;
    const rc = typeof fn === "function" ? fn(dtMs) : 0;
    flushLogs();
    return rc;
  };

  const startLoop = (onFrame) => {
    if (running || typeof requestAnimationFrame === "undefined") return;
    running = true;
    lastTs = performance.now();
    const tick = (ts) => {
      if (!running) return;
      const dt = Math.max(1, Math.min(100, ts - lastTs));
      lastTs = ts;
      const rc = step(dt);
      if (typeof onFrame === "function") onFrame(dt, rc);
      if (running) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    running = false;
    if (rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return { instance, exports: instance.exports, runtime: wgpu, vfs, flushLogs, step, startLoop, stopLoop };
}
