import type { AiStyle, AiVariant } from "./types";

export type AiStyleCandidate = {
  variant: AiVariant;
  image: string;
  originalImage: string;
  logicalSize?: { width: number; height: number };
  style?: AiStyle;
  removeBackground?: boolean;
  targetSize?: number;
};

export type AiStyleFailure = {
  variant: AiVariant;
  message: string;
  code?: string;
};

export type AiProvider = "cloudflare" | "gemini" | "openai";

export type AiRequest = {
  provider: AiProvider;
  credential: string;
  style?: AiStyle;
  targetSize?: number;
  maxColors?: number;
  removeBackground?: boolean;
  preserveDetails?: string;
};

export const AI_PROVIDER_NAMES: Record<AiProvider, string> = {
  cloudflare: "Cloudflare AI",
  gemini: "Gemini",
  openai: "GPT Image",
};

function blobAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("AI 生成的图片无法读取。"));
    reader.readAsDataURL(blob);
  });
}

function canvasBlob(canvas: HTMLCanvasElement, mimeType = "image/jpeg", quality = 0.92) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error("图片无法压缩。"))),
      mimeType,
      quality,
    ),
  );
}

function luminance(r: number, g: number, b: number) {
  return r * 0.299 + g * 0.587 + b * 0.114;
}

type PeriodCandidate = {
  step: number;
  phase: number;
  ratio: number;
  score: number;
};

function detectFundamentalPeriod(
  energy: Float64Array,
  length: number,
): PeriodCandidate | null {
  let maxE = 0;
  for (let i = 0; i < length; i += 1) {
    if (energy[i] > maxE) maxE = energy[i];
  }
  if (maxE <= 1) return null;

  let lo = 1;
  let hi = length - 1;
  while (lo < length && energy[lo] < maxE * 0.015) lo += 1;
  while (hi > lo && energy[hi] < maxE * 0.015) hi -= 1;
  const activeLen = hi - lo + 1;
  if (activeLen < 24) return null;

  let totalE = 0;
  for (let i = lo; i <= hi; i += 1) totalE += energy[i];
  const avgE = totalE / activeLen;
  if (avgE <= 1) return null;

  const minStep = 3;
  const maxStep = Math.min(64, Math.floor(length / 10));
  if (maxStep < minStep) return null;

  const scoreStep = (step: number): PeriodCandidate => {
    const phaseBins = Math.max(16, Math.min(72, Math.round(step * 2.5)));
    let bestScore = -Infinity;
    let bestPhase = 0;
    let bestRatio = 0;

    for (let p = 0; p < phaseBins; p += 1) {
      const phase = (p / phaseBins) * step;
      let edgeSum = 0;
      let midSum = 0;
      let count = 0;
      const startK = Math.ceil((lo - phase) / step);
      for (let pos = startK * step + phase; pos <= hi; pos += step) {
        const idx = Math.round(pos);
        const e = Math.max(
          energy[idx] || 0,
          (energy[idx - 1] || 0) * 0.6,
          (energy[idx + 1] || 0) * 0.6,
        );
        edgeSum += e;
        const midPos = pos + step * 0.5;
        if (midPos <= hi) {
          const mIdx = Math.round(midPos);
          const me = Math.max(
            energy[mIdx] || 0,
            (energy[mIdx - 1] || 0) * 0.5,
            (energy[mIdx + 1] || 0) * 0.5,
          );
          midSum += me;
        }
        count += 1;
      }
      if (count < 6) continue;
      const ratio = (edgeSum / count) / avgE;
      const midRatio = (midSum / count) / avgE;
      const score = ratio - 1.1 * midRatio;
      if (score > bestScore) {
        bestScore = score;
        bestPhase = phase;
        bestRatio = ratio;
      }
    }
    return { step, phase: bestPhase, ratio: bestRatio, score: bestScore };
  };

  // Stage 1: Autocorrelation on edge energy isolates the true fundamental lag (immune to 2x/3x/4x harmonics)
  let mean = 0;
  for (let i = lo; i <= hi; i += 1) mean += energy[i];
  mean /= activeLen;
  let var0 = 0;
  for (let i = lo; i <= hi; i += 1) {
    const d = energy[i] - mean;
    var0 += d * d;
  }
  const acLimit = Math.min(maxStep + 2, Math.floor(activeLen / 2));
  const ac = new Float64Array(acLimit + 1);
  if (var0 > 0) {
    for (let lag = 1; lag <= acLimit; lag += 1) {
      let sum = 0;
      for (let i = lo; i <= hi - lag; i += 1)
        sum += (energy[i] - mean) * (energy[i + lag] - mean);
      ac[lag] = sum / var0;
    }
  }

  const acPeaks: Array<{ lag: number; r: number }> = [];
  let maxAcPeak = 0;
  for (let lag = minStep; lag <= Math.min(maxStep, acLimit - 1); lag += 1) {
    if (ac[lag] > ac[lag - 1] && ac[lag] >= ac[lag + 1] && ac[lag] >= 0.14) {
      acPeaks.push({ lag, r: ac[lag] });
      if (ac[lag] > maxAcPeak) maxAcPeak = ac[lag];
    }
  }

  const refineAround = (center: number) => {
    let localBest = scoreStep(center);
    const low = Math.max(minStep, center - 0.85);
    const high = Math.min(maxStep, center + 0.85);
    for (let s = low; s <= high; s += 0.03) {
      const candidate = scoreStep(s);
      if (candidate.score > localBest.score) localBest = candidate;
    }
    const nearestInt = Math.round(localBest.step);
    if (
      nearestInt >= minStep
      && nearestInt <= maxStep
      && Math.abs(localBest.step - nearestInt) <= 0.1
    ) {
      const intCandidate = scoreStep(nearestInt);
      if (intCandidate.score >= localBest.score * 0.985)
        localBest = intCandidate;
    }
    return localBest;
  };

  // Prefer the smallest (fundamental) autocorrelation peak with strong correlation
  const fundamentalPeaks = acPeaks.filter(
    peak => peak.r >= Math.max(0.18, maxAcPeak * 0.55),
  );
  if (fundamentalPeaks.length) {
    const firstPeak = fundamentalPeaks[0];
    const refined = refineAround(firstPeak.lag);
    if (refined.ratio >= 1.55 && refined.score >= 0.75) return refined;
  }

  // Fallback: coarse scan + sub-harmonic reduction when autocorrelation peak is soft
  const coarse: PeriodCandidate[] = [];
  for (let step = minStep; step <= maxStep; step += 0.5)
    coarse.push(scoreStep(step));
  coarse.sort((a, b) => b.score - a.score);

  const peaks: PeriodCandidate[] = [];
  for (const cand of coarse) {
    if (peaks.every(p => Math.abs(p.step - cand.step) > 1.5)) {
      peaks.push(cand);
      if (peaks.length >= 6) break;
    }
  }

  let best: PeriodCandidate = { step: 0, phase: 0, ratio: 0, score: -Infinity };
  for (const peak of peaks) {
    const localBest = refineAround(peak.step);
    if (localBest.score > best.score) best = localBest;
  }

  for (const divisor of [2, 3, 4]) {
    const sub = best.step / divisor;
    if (sub < minStep) continue;
    const subBest = refineAround(sub);
    if (subBest.ratio >= 1.65 && subBest.score >= best.score * 0.65)
      best = subBest;
  }

  if (best.ratio < 1.65 || best.score < 0.85) return null;
  return best;
}

function buildFloatGridCuts(
  energy: Float64Array,
  length: number,
  step: number,
  phase: number,
) {
  const cuts: number[] = [];
  let first = phase % step;
  if (first < 0) first += step;
  if (first > step * 0.45) cuts.push(0);

  const searchRadius = Math.max(1, Math.round(step * 0.22));
  let pos = first;
  while (pos < length - step * 0.4) {
    const rounded = Math.round(pos);
    const prevCut = cuts.length ? cuts[cuts.length - 1] : 0;
    const start = Math.max(prevCut + 2, rounded - searchRadius);
    const end = Math.min(length - 2, rounded + searchRadius);
    let bestPos = rounded;
    let bestE = -1;
    for (let cursor = start; cursor <= end; cursor += 1) {
      if (energy[cursor] > bestE) {
        bestE = energy[cursor];
        bestPos = cursor;
      }
    }
    const snapPos = bestE > 0 ? bestPos : rounded;
    cuts.push(snapPos);
    // Track gentle drift when energy exists, stay phase-locked across solid margins
    pos = bestE > 0 ? 0.65 * snapPos + 0.35 * pos + step : pos + step;
  }
  if (!cuts.length || cuts[0] > 0) cuts.unshift(0);
  cuts.push(length);
  return cuts;
}

function medianValue(values: number[]) {
  values.sort((a, b) => a - b);
  return values[values.length >> 1];
}

export function trimLogicalMargin(
  gridData: Uint8ClampedArray,
  width: number,
  height: number,
  pad = 1,
) {
  if (width < 16 || height < 16)
    return { data: gridData, width, height, trimmed: false };

  const cornerIndices = [
    0,
    width - 1,
    (height - 1) * width,
    width * height - 1,
  ];
  const whiteCorners = cornerIndices.filter((index) => {
    const offset = index * 4;
    return (
      gridData[offset + 3] < 36
      || (gridData[offset] > 235
        && gridData[offset + 1] > 235
        && gridData[offset + 2] > 235)
    );
  });
  if (whiteCorners.length < 3)
    return { data: gridData, width, height, trimmed: false };

  const isBg = (index: number) => {
    const offset = index * 4;
    if (gridData[offset + 3] < 36) return true;
    return (
      gridData[offset] > 238
      && gridData[offset + 1] > 238
      && gridData[offset + 2] > 238
    );
  };

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isBg(y * width + x)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxX - minX + 1 < 12 || maxY - minY + 1 < 12)
    return { data: gridData, width, height, trimmed: false };

  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(width - 1, maxX + pad);
  const y1 = Math.min(height - 1, maxY + pad);
  const nextWidth = x1 - x0 + 1;
  const nextHeight = y1 - y0 + 1;
  if (nextWidth >= width - 1 && nextHeight >= height - 1)
    return { data: gridData, width, height, trimmed: false };

  const output = new Uint8ClampedArray(nextWidth * nextHeight * 4);
  for (let y = 0; y < nextHeight; y += 1) {
    for (let x = 0; x < nextWidth; x += 1) {
      const src = ((y + y0) * width + (x + x0)) * 4;
      const dst = (y * nextWidth + x) * 4;
      output[dst] = gridData[src];
      output[dst + 1] = gridData[src + 1];
      output[dst + 2] = gridData[src + 2];
      output[dst + 3] = gridData[src + 3];
    }
  }
  return { data: output, width: nextWidth, height: nextHeight, trimmed: true };
}

export function extractLogicalPixelGrid(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  options: { trimMargin?: boolean; renderFull?: boolean } = {},
) {
  if (pixels.length !== width * height * 4)
    throw new Error("图片像素数据不完整。");
  if (width < 32 || height < 32) {
    return {
      data: pixels,
      gridData: pixels,
      gridWidth: width,
      gridHeight: height,
      snapped: false,
      stepX: 1,
      stepY: 1,
    };
  }

  const colEnergy = new Float64Array(width);
  const rowEnergy = new Float64Array(height);
  for (let y = 0; y < height; y += 1) {
    const rowBase = y * width;
    for (let x = 1; x < width; x += 1) {
      const a = (rowBase + x) * 4;
      const b = a - 4;
      colEnergy[x]
        += Math.abs(pixels[a] - pixels[b])
          + Math.abs(pixels[a + 1] - pixels[b + 1])
          + Math.abs(pixels[a + 2] - pixels[b + 2]);
    }
  }
  for (let y = 1; y < height; y += 1) {
    const rowBase = y * width;
    const prevBase = (y - 1) * width;
    for (let x = 0; x < width; x += 1) {
      const a = (rowBase + x) * 4;
      const b = (prevBase + x) * 4;
      rowEnergy[y]
        += Math.abs(pixels[a] - pixels[b])
          + Math.abs(pixels[a + 1] - pixels[b + 1])
          + Math.abs(pixels[a + 2] - pixels[b + 2]);
    }
  }

  const xPeriod = detectFundamentalPeriod(colEnergy, width);
  const yPeriod = detectFundamentalPeriod(rowEnergy, height);
  if (!xPeriod || !yPeriod) {
    return {
      data: pixels,
      gridData: pixels,
      gridWidth: width,
      gridHeight: height,
      snapped: false,
      stepX: 1,
      stepY: 1,
    };
  }

  const ratio = Math.max(xPeriod.step, yPeriod.step) / Math.min(xPeriod.step, yPeriod.step);
  if (ratio > 1.45) {
    return {
      data: pixels,
      gridData: pixels,
      gridWidth: width,
      gridHeight: height,
      snapped: false,
      stepX: 1,
      stepY: 1,
    };
  }

  const xCuts = buildFloatGridCuts(colEnergy, width, xPeriod.step, xPeriod.phase);
  const yCuts = buildFloatGridCuts(rowEnergy, height, yPeriod.step, yPeriod.phase);
  const rawGridWidth = xCuts.length - 1;
  const rawGridHeight = yCuts.length - 1;
  const rawGridData = new Uint8ClampedArray(rawGridWidth * rawGridHeight * 4);
  const output = options.renderFull !== false
    ? new Uint8ClampedArray(pixels.length)
    : pixels;

  for (let cy = 0; cy < rawGridHeight; cy += 1) {
    const y0 = yCuts[cy];
    const y1 = yCuts[cy + 1];
    const cellH = y1 - y0;
    const insetY = Math.min(
      Math.floor((cellH - 1) / 2),
      Math.max(cellH >= 4 ? 1 : 0, Math.floor(cellH * 0.22)),
    );
    for (let cx = 0; cx < rawGridWidth; cx += 1) {
      const x0 = xCuts[cx];
      const x1 = xCuts[cx + 1];
      const cellW = x1 - x0;
      const insetX = Math.min(
        Math.floor((cellW - 1) / 2),
        Math.max(cellW >= 4 ? 1 : 0, Math.floor(cellW * 0.22)),
      );

      const buckets = new Map<
        number,
        { count: number; rs: number[]; gs: number[]; bs: number[]; as: number[] }
      >();
      let best: {
        count: number;
        rs: number[];
        gs: number[];
        bs: number[];
        as: number[];
      } | null = null;
      for (let y = y0 + insetY; y < y1 - insetY; y += 1) {
        for (let x = x0 + insetX; x < x1 - insetX; x += 1) {
          const offset = (y * width + x) * 4;
          const r = pixels[offset];
          const g = pixels[offset + 1];
          const b = pixels[offset + 2];
          const a = pixels[offset + 3];
          const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          let entry = buckets.get(key);
          if (!entry) {
            entry = { count: 0, rs: [], gs: [], bs: [], as: [] };
            buckets.set(key, entry);
          }
          entry.count += 1;
          entry.rs.push(r);
          entry.gs.push(g);
          entry.bs.push(b);
          entry.as.push(a);
          if (!best || entry.count > best.count) best = entry;
        }
      }
      if (!best) continue;
      const fillR = medianValue(best.rs);
      const fillG = medianValue(best.gs);
      const fillB = medianValue(best.bs);
      const fillA = medianValue(best.as);
      const dst = (cy * rawGridWidth + cx) * 4;
      rawGridData[dst] = fillR;
      rawGridData[dst + 1] = fillG;
      rawGridData[dst + 2] = fillB;
      rawGridData[dst + 3] = fillA;

      if (options.renderFull !== false) {
        for (let y = y0; y < y1; y += 1) {
          for (let x = x0; x < x1; x += 1) {
            const offset = (y * width + x) * 4;
            output[offset] = fillR;
            output[offset + 1] = fillG;
            output[offset + 2] = fillB;
            output[offset + 3] = fillA;
          }
        }
      }
    }
  }

  const finalGrid = options.trimMargin
    ? trimLogicalMargin(rawGridData, rawGridWidth, rawGridHeight, 1)
    : { data: rawGridData, width: rawGridWidth, height: rawGridHeight };

  return {
    data: output,
    gridData: finalGrid.data,
    gridWidth: finalGrid.width,
    gridHeight: finalGrid.height,
    snapped: true,
    stepX: xPeriod.step,
    stepY: yPeriod.step,
  };
}

export function snapAiPixelGrid(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
) {
  return extractLogicalPixelGrid(pixels, width, height, {
    trimMargin: false,
    renderFull: true,
  });
}

export function restoreSourceColors(
  source: Uint8ClampedArray,
  generated: Uint8ClampedArray,
  width: number,
  height: number,
) {
  if (source.length !== generated.length || source.length !== width * height * 4)
    throw new Error("图片颜色数据不完整。");
  const matches = new Map<
    number,
    Map<number, { count: number; red: number; green: number; blue: number }>
  >();
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    if (generated[offset + 3] < 12 || source[offset + 3] < 12) continue;
    const gr = generated[offset];
    const gg = generated[offset + 1];
    const gb = generated[offset + 2];
    const sr = source[offset];
    const sg = source[offset + 1];
    const sb = source[offset + 2];
    // Reject severe luminance mismatches caused by slight AI spatial drift (protects dark outlines/eyes)
    if (Math.abs(luminance(gr, gg, gb) - luminance(sr, sg, sb)) > 95)
      continue;
    const generatedColor
      = ((gr >> 4) << 8)
        | ((gg >> 4) << 4)
        | (gb >> 4);
    const sourceColor
      = ((sr >> 4) << 8)
        | ((sg >> 4) << 4)
        | (sb >> 4);
    const colors = matches.get(generatedColor) ?? new Map();
    const match = colors.get(sourceColor) ?? {
      count: 0,
      red: 0,
      green: 0,
      blue: 0,
    };
    match.count += 1;
    match.red += sr;
    match.green += sg;
    match.blue += sb;
    colors.set(sourceColor, match);
    matches.set(generatedColor, colors);
  }
  const palette = new Map<number, readonly [number, number, number]>();
  for (const [key, colors] of matches) {
    const best = [...colors.values()].reduce((winner, color) =>
      color.count > winner.count ? color : winner,
    );
    palette.set(key, [
      Math.round(best.red / best.count),
      Math.round(best.green / best.count),
      Math.round(best.blue / best.count),
    ]);
  }
  const output = new Uint8ClampedArray(generated);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    const generatedColor
      = ((generated[offset] >> 4) << 8)
        | ((generated[offset + 1] >> 4) << 4)
        | (generated[offset + 2] >> 4);
    const color = palette.get(generatedColor);
    if (!color) continue;
    output[offset] = color[0];
    output[offset + 1] = color[1];
    output[offset + 2] = color[2];
  }
  return output;
}

function pixelsToDataUrl(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  upscaleTo = 0,
) {
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = width;
  sourceCanvas.height = height;
  const sourceContext = sourceCanvas.getContext("2d");
  if (!sourceContext) throw new Error("当前浏览器无法处理图片。");
  const imageData = sourceContext.createImageData(width, height);
  imageData.data.set(pixels);
  sourceContext.putImageData(imageData, 0, 0);

  if (upscaleTo <= Math.max(width, height))
    return sourceCanvas.toDataURL("image/png");

  const factor = Math.max(1, Math.round(upscaleTo / Math.max(width, height)));
  const previewCanvas = document.createElement("canvas");
  previewCanvas.width = width * factor;
  previewCanvas.height = height * factor;
  const previewContext = previewCanvas.getContext("2d");
  if (!previewContext) return sourceCanvas.toDataURL("image/png");
  previewContext.imageSmoothingEnabled = false;
  previewContext.drawImage(
    sourceCanvas,
    0,
    0,
    previewCanvas.width,
    previewCanvas.height,
  );
  return previewCanvas.toDataURL("image/png");
}

async function postProcessAiImage(
  sourceUrl: string,
  generatedUrl: string,
  options: {
    provider: AiProvider;
    style: AiStyle;
    removeBackground: boolean;
  },
) {
  const generated = new Image();
  generated.src = generatedUrl;
  await generated.decode();
  const width = generated.naturalWidth;
  const height = generated.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("当前浏览器无法处理 AI 生成结果。");
  context.drawImage(generated, 0, 0, width, height);
  const generatedData = context.getImageData(0, 0, width, height);

  const shouldRestoreColors
    = options.provider === "cloudflare" && options.style === "faithful-pixel";
  const extracted = extractLogicalPixelGrid(generatedData.data, width, height, {
    trimMargin: options.style !== "faithful-pixel" && options.removeBackground,
    renderFull: shouldRestoreColors,
  });

  if (shouldRestoreColors) {
    const source = new Image();
    source.src = sourceUrl;
    await source.decode();
    const sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = width;
    sourceCanvas.height = height;
    const sourceContext = sourceCanvas.getContext("2d", {
      willReadFrequently: true,
    });
    if (sourceContext) {
      sourceContext.drawImage(source, 0, 0, width, height);
      const restored = restoreSourceColors(
        sourceContext.getImageData(0, 0, width, height).data,
        extracted.data,
        width,
        height,
      );
      generatedData.data.set(restored);
      context.putImageData(generatedData, 0, 0);
      const url = canvas.toDataURL("image/png");
      return { image: url, originalImage: url };
    }
  }

  const maxGrid = Math.max(extracted.gridWidth, extracted.gridHeight);
  if (extracted.snapped && maxGrid >= 16 && maxGrid <= 160) {
    const originalImage = pixelsToDataUrl(
      extracted.gridData,
      extracted.gridWidth,
      extracted.gridHeight,
    );
    const previewImage = pixelsToDataUrl(
      extracted.gridData,
      extracted.gridWidth,
      extracted.gridHeight,
      576,
    );
    return {
      image: previewImage,
      originalImage,
      logicalSize: {
        width: extracted.gridWidth,
        height: extracted.gridHeight,
      },
    };
  }

  return {
    image: generatedUrl,
    originalImage: generatedUrl,
  };
}

async function compactImage(dataUrl: string, maxSide = 768) {
  const image = new Image();
  image.src = dataUrl;
  try {
    await image.decode();
  }
  catch {
    throw new Error("裁切后的图片无法打开。");
  }
  const scale = Math.min(
    1,
    maxSide / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器无法处理图片。");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return {
    blob: await canvasBlob(canvas),
    ...aiOutputSize(width, height),
  };
}

export function aiOutputSize(width: number, height: number) {
  const ratio = 1024 / Math.max(width, height);
  const modelSize = (value: number) =>
    Math.max(256, Math.min(1024, Math.round(value / 64) * 64));
  return { width: modelSize(width * ratio), height: modelSize(height * ratio) };
}

export async function generatePixelStyle(
  dataUrl: string,
  request: AiRequest,
  onProgress?: (message: string) => void,
) {
  if (!request.credential.trim())
    throw new Error(
      request.provider === "cloudflare"
        ? "请先完成安全验证。"
        : `请填写 ${request.provider === "gemini" ? "Gemini" : "OpenAI"} API Key。`,
    );

  const style: AiStyle = request.style ?? "pixel-illustration";
  const targetSize = request.targetSize ?? 52;
  const maxColors = request.maxColors ?? 16;
  const removeBackground = request.removeBackground ?? style !== "faithful-pixel";
  const preserveDetails = request.preserveDetails?.trim() || "";

  onProgress?.("正在准备图片…");
  const input = await compactImage(
    dataUrl,
    request.provider === "cloudflare" ? 511 : 768,
  );
  const form = new FormData();
  form.set("image", input.blob, "source.jpg");
  form.set("style", style);
  form.set("targetSize", String(targetSize));
  form.set("maxColors", String(maxColors));
  form.set("removeBackground", String(removeBackground));
  if (preserveDetails) form.set("preserveDetails", preserveDetails);

  if (request.provider !== "cloudflare")
    form.set("apiKey", request.credential.trim());
  else {
    form.set("turnstileToken", request.credential);
    form.set("width", String(input.width));
    form.set("height", String(input.height));
  }

  onProgress?.(
    style === "pixel-illustration"
      ? `${AI_PROVIDER_NAMES[request.provider]} 正在重绘拼豆像素画…`
      : `${AI_PROVIDER_NAMES[request.provider]} 正在进行像素化处理…`,
  );
  const endpoint = {
    cloudflare: process.env.NEXT_PUBLIC_PIXEL_WORKER_URL,
    gemini: "/api/gemini/image",
    openai: "/api/openai/image",
  }[request.provider];
  if (!endpoint) throw new Error("Cloudflare AI 尚未配置。");
  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
    };
    throw Object.assign(
      new Error(payload.error || `AI 图片处理失败（${response.status}）。`),
      { code: payload.code },
    );
  }
  const generatedImage = await blobAsDataUrl(await response.blob());
  onProgress?.("正在识别并对齐逻辑像素网格…");
  const processed = await postProcessAiImage(dataUrl, generatedImage, {
    provider: request.provider,
    style,
    removeBackground,
  });
  return {
    variant: "pixel",
    image: processed.image,
    originalImage: processed.originalImage,
    logicalSize: processed.logicalSize,
    style,
    removeBackground,
    targetSize,
  } satisfies AiStyleCandidate;
}
