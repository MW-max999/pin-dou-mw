import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPixelArtPrompt, PIXEL_ART_PROMPT } from "../app/api/gemini/image/route";
import {
  aiOutputSize,
  extractLogicalPixelGrid,
  restoreSourceColors,
  snapAiPixelGrid,
  trimLogicalMargin,
} from "../lib/ai";
import { isFreeQuotaError } from "../worker/src/index";

describe("AI 图片尺寸", () => {
  it("线上构建不会带入本地 AI 配置", () => {
    const packageJson = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { scripts: { deploy: string } };
    expect(packageJson.scripts.deploy).toContain(
      "NEXT_PUBLIC_PIXEL_WORKER_URL=https://api.pindou.kuizuo.me/v1/pixelize",
    );
    expect(packageJson.scripts.deploy).toContain(
      "NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAEO5KesYkFyoUUYE",
    );
  });

  it("保留横竖比例并使用模型稳定支持的尺寸", () => {
    expect(aiOutputSize(576, 204)).toEqual({ width: 1024, height: 384 });
    expect(aiOutputSize(204, 576)).toEqual({ width: 384, height: 1024 });
  });

  it("保留原图对应区域的主色", () => {
    const source = new Uint8ClampedArray([
      8, 78, 32, 255,
      8, 78, 32, 255,
      60, 205, 96, 255,
      60, 205, 96, 255,
    ]);
    const generated = new Uint8ClampedArray([
      80, 110, 92, 255,
      82, 112, 94, 255,
      112, 180, 124, 255,
      114, 182, 126, 255,
    ]);
    expect([...restoreSourceColors(source, generated, 4, 1)]).toEqual([
      8, 78, 32, 255,
      8, 78, 32, 255,
      60, 205, 96, 255,
      60, 205, 96, 255,
    ]);
  });

  it("三个 AI 服务共用可配置的拼豆像素画重绘与忠实像素提示词", () => {
    const worker = readFileSync(
      new URL("../worker/src/index.ts", import.meta.url),
      "utf8",
    );
    expect(worker).toContain("modelInput.set(\"guidance\", \"1\")");
    for (const prompt of [worker, PIXEL_ART_PROMPT]) {
      expect(prompt).toContain("deliberate square-pixel sprite art");
      expect(prompt).toContain("1-logical-pixel dark colored outlines");
      expect(prompt).toContain("#FFFFFF");
      expect(prompt).toContain("no visible grid lines");
      expect(prompt).not.toContain("#ff00ff");
    }

    const customIllustration = buildPixelArtPrompt({
      style: "pixel-illustration",
      targetSize: 64,
      maxColors: 18,
      removeBackground: true,
      preserveDetails: "蓝眼睛、小嘴巴",
    });
    expect(customIllustration).toContain("about 64 logical square pixels");
    expect(customIllustration).toContain("at most about 18 visually distinct solid colors");
    expect(customIllustration).toContain("蓝眼睛、小嘴巴");
    expect(customIllustration).toContain("#FFFFFF");

    const faithful = buildPixelArtPrompt({
      style: "faithful-pixel",
      targetSize: 48,
      removeBackground: false,
    });
    expect(faithful).toContain("about 48 logical square pixels");
    expect(faithful).toContain("BACKGROUND LOCK");
    expect(faithful).toContain("COLOR LOCK");
    expect(faithful).not.toContain("#FFFFFF");
  });

  it("只把免费额度或费用上限识别为额度耗尽", () => {
    expect(isFreeQuotaError(new Error("Workers AI error 3036"))).toBe(true);
    expect(isFreeQuotaError(new Error("AI Gateway spend limit reached"))).toBe(
      true,
    );
    expect(isFreeQuotaError(new Error("Failed to fetch"))).toBe(false);
  });

  it("色彩校准遇到构图微偏时不会把深色轮廓漂白成浅色背景", () => {
    // Generated has a dark outline pixel [12, 12, 12] overlapping shifted white source [250, 250, 250]
    const source = new Uint8ClampedArray([
      250, 250, 250, 255,
      250, 250, 250, 255,
    ]);
    const generated = new Uint8ClampedArray([
      12, 12, 12, 255,
      240, 240, 240, 255,
    ]);
    const restored = restoreSourceColors(source, generated, 2, 1);
    expect([...restored.slice(0, 3)]).toEqual([12, 12, 12]);
    expect([...restored.slice(4, 7)]).toEqual([250, 250, 250]);
  });

  it("自动检测 AI 伪像素网格并消除格内抗锯齿模糊", () => {
    const block = 8;
    const cells = 12;
    const size = block * cells;
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let cy = 0; cy < cells; cy += 1)
      for (let cx = 0; cx < cells; cx += 1) {
        const base = (cx + cy) % 2 === 0 ? [240, 60, 60] : [40, 90, 220];
        for (let y = 0; y < block; y += 1)
          for (let x = 0; x < block; x += 1) {
            // Add blurry anti-aliased edge on cell border
            const isEdge = x === 0 || y === 0;
            const color = isEdge
              ? [140, 75, 140, 255]
              : [base[0], base[1], base[2], 255];
            pixels.set(color, ((cy * block + y) * size + cx * block + x) * 4);
          }
      }
    const result = snapAiPixelGrid(pixels, size, size);
    expect(result.snapped).toBe(true);
    expect(result.stepX).toBe(block);
    expect(result.stepY).toBe(block);
    // Border pixel (0, 0) of cell (0, 0) should be snapped cleanly back to red [240, 60, 60]
    expect([...result.data.slice(0, 3)]).toEqual([240, 60, 60]);
    expect(result.gridWidth).toBe(cells);
    expect(result.gridHeight).toBe(cells);
  });

  it("在非整数逻辑像素步长下准确锁定基频而不是倍频，并支持裁切多余白边", () => {
    // 20 logical cells rendered onto a 303px canvas -> fractional step 15.15px with 3-cell white margin
    const size = 303;
    const logicalCells = 20;
    const step = size / logicalCells;
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y += 1) {
      const cy = Math.min(logicalCells - 1, Math.floor(y / step));
      for (let x = 0; x < size; x += 1) {
        const cx = Math.min(logicalCells - 1, Math.floor(x / step));
        const inSubject = cx >= 3 && cx <= 16 && cy >= 3 && cy <= 16;
        const color = !inSubject
          ? [255, 255, 255, 255]
          : (cx + cy) % 2 === 0
              ? [240, 140, 40, 255]
              : [90, 35, 30, 255];
        pixels.set(color, (y * size + x) * 4);
      }
    }
    const extracted = extractLogicalPixelGrid(pixels, size, size, {
      trimMargin: true,
      renderFull: false,
    });
    expect(extracted.snapped).toBe(true);
    // Must detect fundamental ~15.15px (NOT 30.3px 2x harmonic)
    expect(Math.abs(extracted.stepX - step)).toBeLessThan(0.5);
    expect(Math.abs(extracted.stepY - step)).toBeLessThan(0.5);
    // Subject is 14x14 + 1px padding on each side = 16x16
    expect(extracted.gridWidth).toBe(16);
    expect(extracted.gridHeight).toBe(16);

    const noTrim = trimLogicalMargin(extracted.gridData, extracted.gridWidth, extracted.gridHeight, 1);
    expect(noTrim.trimmed).toBe(false);
  });
});
