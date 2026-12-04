import { afterEach, describe, expect, it, vi } from 'vitest';
import { FALLBACK_SIZE, imageSize, remoteSizesOff, screenshotSize, shotCaption } from '../src/lib/shots';

const hex = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

describe('imageSize reads the header the scorer writes', () => {
  it('lossy WebP (VP8): a 375x6000 capture', () => {
    expect(imageSize(hex('52494646fa2f05005745425056503820ee2f0500b08b0b9d012a770170173e6d'))).toEqual({ width: 375, height: 6000 });
  });
  it('lossless WebP (VP8L)', () => {
    expect(imageSize(hex('5249464638000000574542505650384c2b0000002f76413401071011fd0f2868'))).toEqual({ width: 375, height: 1234 });
  });
  it('extended WebP (VP8X)', () => {
    expect(imageSize(hex('52494646ca06000057454250565038580a00000010000000760100280900414c'))).toEqual({ width: 375, height: 2345 });
  });
  it('PNG', () => {
    expect(imageSize(hex('89504e470d0a1a0a0000000d49484452000001770000029b'))).toEqual({ width: 375, height: 667 });
  });
  it('anything else is null', () => {
    expect(imageSize(hex('ffd8ffe000104a46494600010100000100010000ffdb004300'))).toBeNull();
    expect(imageSize(new Uint8Array())).toBeNull();
  });
});

describe('shotCaption', () => {
  it('a phone-width capture says phone width', () => {
    expect(shotCaption({ width: 375, height: 2000 })).toBe('As received, at phone width.');
  });
  it('a wide capture names its width', () => {
    expect(shotCaption({ width: 640, height: 2000 })).toBe(
      "As received, at the email's full width (640px), which is wider than a phone.",
    );
  });
});

describe('SHOT_SIZES=offline', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it('is off unless the value is exactly "offline"', () => {
    expect(remoteSizesOff({})).toBe(false);
    expect(remoteSizesOff({ SHOT_SIZES: '' })).toBe(false);
    expect(remoteSizesOff({ SHOT_SIZES: '1' })).toBe(false);
    expect(remoteSizesOff({ SHOT_SIZES: 'offline' })).toBe(true);
  });
  it('gives the fallback size for a remote screenshot without any request', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('SHOT_SIZES', 'offline');
    expect(await screenshotSize('https://example.invalid/shots/2026-12-01/offline-case.webp')).toEqual(FALLBACK_SIZE);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('still asks for the size when the switch is not set', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error('no network in tests'));
    vi.stubGlobal('fetch', fetchSpy);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await screenshotSize('https://example.invalid/shots/2026-12-01/online-case.webp')).toEqual(FALLBACK_SIZE);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
