/**
 * Копирование с каскадом fallback — важно для iframe-превью (песочница
 * блокирует Clipboard API, хотя execCommand по user-gesture разрешён):
 *   1) navigator.clipboard.writeText;
 *   2) document.execCommand('copy') через скрытый textarea;
 *   3) видимое окно с предвыделенным текстом — ручное Ctrl+C.
 * Возвращает true, если текст попал в системный буфер обмена.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  // 1. Современный Clipboard API (может быть запрещён политикой фрейма)
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // запрещено в этом контексте — не падаем, идём на уровень2
  }

  // 2. Legacy-путь: работает по пользовательскому жесту даже в sandboxed iframe
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) return true;
  } catch {
    // и этот путь недоступен — последний уровень
  }

  // 3. Ручное копирование: показываем выделяемое окно
  showManualCopyOverlay(text);
  return false;
}

function showManualCopyOverlay(text: string): void {
  document.getElementById('lf-manual-copy')?.remove();

  const wrap = document.createElement('div');
  wrap.id = 'lf-manual-copy';
  wrap.style.cssText =
    'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9999;' +
    'background:#1F4B43;color:#fff;padding:10px 14px;border-radius:8px;' +
    'font:13px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);max-width:min(680px,92vw);';

  const hint = document.createElement('div');
  hint.textContent = 'Буфер обмена недоступен — текст выделен, нажми Ctrl+C (⌘C), окно закроется само';

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText =
    'width:100%;margin-top:8px;min-height:72px;max-height:200px;' +
    'font:12px ui-monospace,Menlo,Consolas,monospace;color:#18191B;' +
    'background:#fff;border:0;border-radius:4px;padding:8px;resize:vertical;';

  wrap.appendChild(hint);
  wrap.appendChild(ta);
  document.body.appendChild(wrap);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, ta.value.length);

  window.setTimeout(() => {
    document.getElementById('lf-manual-copy')?.remove();
  }, 15000);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
