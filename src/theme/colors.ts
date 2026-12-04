const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (rgb: number[]) =>
  rgb.reduce((v, c, i) => v + lin(c / 255) * [0.2126, 0.7152, 0.0722][i], 0);
const hex = (rgb: number[]) => "#" + rgb.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
export function ink(color: string) {
  const v = luminance([1, 3, 5].map((p) => parseInt(color.slice(p, p + 2), 16)));
  return v > 0.179 ? "#000000" : "#ffffff";
}
export function dominant(data: Uint8ClampedArray): string | undefined {
  const bins = new Map<number, { w: number; rgb: number[] }>();
  for (let i = 0; i < data.length; i += 4) {
    const c = [data[i], data[i + 1], data[i + 2]],
      hi = Math.max(...c),
      lo = Math.min(...c);
    if (data[i + 3] < 160 || hi < 45 || lo > 220 || hi - lo < 20) continue;
    const key = (c[0] >> 5) * 64 + (c[1] >> 5) * 8 + (c[2] >> 5);
    const b = bins.get(key) ?? { w: 0, rgb: [0, 0, 0] },
      weight = 1 + (hi - lo) / 70;
    b.w += weight;
    c.forEach((v, j) => (b.rgb[j] += v * weight));
    bins.set(key, b);
  }
  const best = [...bins.values()].sort((a, b) => b.w - a.w)[0];
  if (!best) return;
  let rgb = best.rgb.map((v) => v / best.w);
  // Um tom legível também nos indicadores sobre grafite.
  while (luminance(rgb) < 0.3) rgb = rgb.map((v) => v + (255 - v) * 0.1);
  return hex(rgb);
}
const cache = new Map<string, string | undefined>();
export function extract(image: HTMLImageElement) {
  if (!image.naturalWidth || !image.currentSrc.startsWith("https://steamloopback.host/assets/")) return;
  if (cache.has(image.currentSrc)) return cache.get(image.currentSrc);
  try {
    const c = image.ownerDocument.createElement("canvas");
    c.width = 32;
    c.height = 18;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, 32, 18);
    const color = dominant(ctx.getImageData(0, 0, 32, 18).data);
    if (cache.size >= 64) cache.delete(cache.keys().next().value!);
    cache.set(image.currentSrc, color);
    return color;
  } catch {
    return;
  }
}
