#ifndef ERIS_TEXT_BRIDGE_H
#define ERIS_TEXT_BRIDGE_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* Native text-shaping and IME bridge contract for wgpui-kit:
 *   Windows: DirectWrite / IMM32 (TSF)
 *   macOS:   CoreText / NSTextInputClient
 *   Linux:   Pango + HarfBuzz / IBus / Fcitx
 */

typedef struct ErisShapedGlyph {
    uint32_t glyph_id;
    uint32_t cluster;
    float x_advance;
    float y_advance;
    float x_offset;
    float y_offset;
} ErisShapedGlyph;

typedef struct ErisGlyphBitmap {
    int32_t width;
    int32_t height;
    int32_t bearing_x;
    int32_t bearing_y;
    const uint8_t *alpha_rgba;
} ErisGlyphBitmap;

/* Shape a UTF-8 span (with CJK fallback) into positioned glyphs. Returns glyph count or < 0. */
int32_t eris_text_shape_utf8(
    const char *utf8, int32_t byte_len,
    const char *font_family, float size_px,
    ErisShapedGlyph *out_glyphs, int32_t max_glyphs
);

/* Rasterize a single shaped glyph ID into an alpha bitmap. Returns 0 on success. */
int32_t eris_text_rasterize_glyph(
    uint32_t glyph_id, float size_px, ErisGlyphBitmap *out_bitmap
);

/* Set the active IME composition cursor rectangle in logical window coordinates. */
void eris_text_ime_set_cursor_rect(float x, float y, float w, float h);

#ifdef __cplusplus
}
#endif

#endif
