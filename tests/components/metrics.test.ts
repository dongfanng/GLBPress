import { describe, expect, it } from 'vitest';
import { sizeChange, statusLabel } from '../../src/components/MetricsPanel';

describe('metrics presentation', () => {
  it('handles size increases, reductions and empty files', () => {
    expect(sizeChange(0, 1).text).toBe('—');
    expect(sizeChange(100, 120)).toEqual({ text: '增加 20.0%', increased: true });
    expect(sizeChange(100, 80)).toEqual({ text: '减少 20.0%', increased: false });
  });
  it('prioritizes running and failure states', () => {
    expect(statusLabel(true, 'error', false, 'texture')).toBe('处理纹理');
    expect(statusLabel(false, 'error', false)).toBe('压缩失败');
    expect(statusLabel(false, null, true)).toBe('压缩完成');
  });
});
