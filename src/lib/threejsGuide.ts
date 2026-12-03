import guideMarkdown from '../docs/threejs-guide.md?raw';

export const THREEJS_GUIDE_FILENAME = 'glbpress-threejs-guide.md';
export const THREEJS_GUIDE_MARKDOWN = guideMarkdown;

export async function copyThreejsGuide(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(THREEJS_GUIDE_MARKDOWN);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = THREEJS_GUIDE_MARKDOWN;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function downloadThreejsGuide(): void {
  const blob = new Blob([THREEJS_GUIDE_MARKDOWN], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = THREEJS_GUIDE_FILENAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
