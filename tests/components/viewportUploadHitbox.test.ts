import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../..');
const viewportSource = readFileSync(resolve(root, 'src/components/Viewport3D.tsx'), 'utf8');
const stylesheet = readFileSync(resolve(root, 'src/styles/viewport.css'), 'utf8');

function extractLastCssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'g');
  let lastBody = '';
  for (const match of css.matchAll(pattern)) {
    lastBody = match[1] ?? '';
  }
  return lastBody;
}

describe('Viewport3D empty-state upload hitbox', () => {
  it('renders a non-interactive placeholder wrapper around a native empty-state button card', () => {
    const placeholderOpenTag = viewportSource.match(/<div[^>]*className="viewport-placeholder"[^>]*>/)?.[0];
    expect(placeholderOpenTag).toBe('<div className="viewport-placeholder">');
    expect(viewportSource).toMatch(
      /<button\s+type="button"\s+className="viewport-empty-card"\s+onClick=\{openPicker\}\s*>/,
    );
    expect(viewportSource).toContain('上传 GLB 模型，开始预览');
    expect(viewportSource).toContain('点击选择本地文件，或直接拖入 .glb');
    expect(viewportSource).toMatch(/className="viewport-empty-card"[\s\S]*?<span className="viewport-empty-inner">[\s\S]*?viewport-empty-icon[\s\S]*?<\/button>/);
    expect(extractLastCssRule(stylesheet, '.viewport-empty-inner')).toContain('dashed');
    expect(extractLastCssRule(stylesheet, '.viewport-empty-card')).toContain('solid');
  });

  it('provides independent accessible grid and wireframe toggles with on-demand redraw', () => {
    expect(viewportSource).toContain('role="group" aria-label="视图显示"');
    expect(viewportSource).toMatch(/aria-label="网格"[^>]*aria-pressed=\{showGrid\}/);
    expect(viewportSource).toMatch(/aria-label="线框"[^>]*aria-pressed=\{wire\}/);
    expect(viewportSource).toMatch(/state\.grid\.visible = showGrid;\s*state\.updateRendering\(\)/);
  });

  it('preserves full-viewport file drop, toolbar upload button, drag overlay, and extension error toast', () => {
    expect(viewportSource).toContain('<section className="viewport-shell" onDrop={handleViewportDrop}>');
    expect(viewportSource).toContain('className="viewport-replace-btn"');
    expect(viewportSource).toContain('{dragging && <Dropzone hasFile={Boolean(original)} />}');
    expect(viewportSource).toContain("setFileError('仅支持 .glb 格式文件')");
    expect(viewportSource).toContain('className="viewport-toast"');
  });

  it('scopes pointer events and pointer cursor to the empty-state card instead of the full viewport', () => {
    const placeholderRule = extractLastCssRule(stylesheet, '.viewport-placeholder');
    expect(placeholderRule).toContain('pointer-events: none');
    expect(placeholderRule).toContain('cursor: default');
    expect(placeholderRule).not.toContain('pointer-events: auto');
    expect(placeholderRule).not.toContain('cursor: pointer');

    const cardRule = extractLastCssRule(stylesheet, '.viewport-empty-card');
    expect(cardRule).toContain('pointer-events: auto');
    expect(cardRule).toContain('cursor: pointer');

    expect(extractLastCssRule(stylesheet, '.viewport-empty-card:hover')).not.toBe('');
    expect(extractLastCssRule(stylesheet, '.viewport-empty-card:focus-visible')).not.toBe('');
  });
});
