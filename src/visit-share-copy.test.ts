// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { wireShare } from './visit-share';

function parts() {
  document.body.innerHTML =
    '<button>Share</button><details><summary>Share options</summary><textarea></textarea></details>';
  return {
    copy: document.querySelector('button') as HTMLButtonElement,
    text: document.querySelector('textarea') as HTMLTextAreaElement,
    options: document.querySelector('details') as HTMLDetailsElement,
  };
}

const square = { kind: 'booth' as const, id: 'ana', name: () => "Ana's booth" };
const link = 'https://example.test/share/booth-ana.html';
const clipboard = (writeText: (text: string) => Promise<void>) =>
  vi.stubGlobal('navigator', { clipboard: { writeText } });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Share copying', () => {
  it('shows its word only while it says Copied', async () => {
    vi.useFakeTimers();
    clipboard(() => Promise.resolve());
    const share = parts();
    wireShare(share, square, link).refresh();
    share.copy.click();
    await vi.waitFor(() => {
      expect(share.copy.dataset.said).toBe('');
    });
    vi.advanceTimersByTime(2000);
    expect(share.copy.dataset.said).toBeUndefined();
  });

  it('says Copied for a full moment after the latest copy, not the first', async () => {
    vi.useFakeTimers();
    clipboard(() => Promise.resolve());
    const share = parts();
    wireShare(share, square, link).refresh();
    share.copy.click();
    await vi.waitFor(() => {
      expect(share.copy.textContent).toBe('Copied');
    });
    vi.advanceTimersByTime(1500);
    share.copy.click();
    await vi.advanceTimersByTimeAsync(500);
    expect(share.copy.textContent).toBe('Copied');
    vi.advanceTimersByTime(1500);
    expect(share.copy.textContent).toBe('Share');
  });

  it('leaves no timer behind when the visit ends while it says Copied', async () => {
    vi.useFakeTimers();
    clipboard(() => Promise.resolve());
    const share = parts();
    const wired = wireShare(share, square, link);
    wired.refresh();
    share.copy.click();
    await vi.waitFor(() => {
      expect(share.copy.textContent).toBe('Copied');
    });
    wired.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('copies on a laptop that can share, since only a touch screen has a share sheet', async () => {
    const share = vi.fn(() => Promise.resolve());
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText }, share });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const pieces = parts();
    wireShare(pieces, square, link).refresh();
    pieces.copy.click();
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });
    expect(share).not.toHaveBeenCalled();
  });

  it('copies on a touch screen whose browser cannot share', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const pieces = parts();
    wireShare(pieces, square, link).refresh();
    pieces.copy.click();
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });
  });
});
