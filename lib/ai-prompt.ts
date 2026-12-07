import type { AiStyle } from "./types";

export type AiPromptOptions = {
  style?: AiStyle;
  targetSize?: number;
  maxColors?: number;
  removeBackground?: boolean;
  preserveDetails?: string;
};

export const DEFAULT_AI_PROMPT_OPTIONS: {
  style: AiStyle;
  targetSize: number;
  maxColors: number;
  removeBackground: boolean;
  preserveDetails: string;
} = {
  style: "pixel-illustration",
  targetSize: 52,
  maxColors: 16,
  removeBackground: true,
  preserveDetails: "",
};

export function normalizeAiPromptOptions(options: AiPromptOptions = {}) {
  const style: AiStyle = options.style === "faithful-pixel"
    ? "faithful-pixel"
    : "pixel-illustration";
  const rawSize = Number(options.targetSize);
  const targetSize = Number.isFinite(rawSize)
    ? Math.max(16, Math.min(192, Math.round(rawSize)))
    : DEFAULT_AI_PROMPT_OPTIONS.targetSize;
  const rawColors = Number(options.maxColors);
  const maxColors = Number.isFinite(rawColors)
    ? Math.max(4, Math.min(64, Math.round(rawColors)))
    : DEFAULT_AI_PROMPT_OPTIONS.maxColors;
  const removeBackground = options.removeBackground !== undefined
    ? Boolean(options.removeBackground)
    : style !== "faithful-pixel";
  const preserveDetails = (options.preserveDetails || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);

  return {
    style,
    targetSize,
    maxColors,
    removeBackground,
    preserveDetails,
  };
}

export function parseAiPromptForm(form: FormData): AiPromptOptions {
  const rawStyle = form.get("style");
  const rawSize = form.get("targetSize");
  const rawColors = form.get("maxColors");
  const rawRemoveBg = form.get("removeBackground");
  const rawPreserve = form.get("preserveDetails");

  const options: AiPromptOptions = {};
  if (rawStyle === "pixel-illustration" || rawStyle === "faithful-pixel")
    options.style = rawStyle;
  if (typeof rawSize === "string" && rawSize.trim())
    options.targetSize = Number(rawSize);
  if (typeof rawColors === "string" && rawColors.trim())
    options.maxColors = Number(rawColors);
  if (typeof rawRemoveBg === "string" && rawRemoveBg.trim())
    options.removeBackground = rawRemoveBg !== "false" && rawRemoveBg !== "0";
  if (typeof rawPreserve === "string" && rawPreserve.trim())
    options.preserveDetails = rawPreserve;
  return options;
}

export function buildPixelArtPrompt(options: AiPromptOptions = {}) {
  const normalized = normalizeAiPromptOptions(options);
  const { style, targetSize, maxColors, removeBackground, preserveDetails } = normalized;
  const preserveClause = preserveDetails
    ? ` Explicitly keep these key details clearly recognizable: ${preserveDetails}.`
    : "";

  if (style === "faithful-pixel") {
    const backgroundRule = removeBackground
      ? "BACKGROUND: replace only the outer background and any soft cast floor shadow with one perfectly flat solid pure white (#FFFFFF) background. Do not crop the subject."
      : "BACKGROUND LOCK: keep the original background content, shape, and color. A solid background must remain the same single solid color. Never remove, replace, decorate, extend, or add detail to the background.";

    return `Edit the supplied image into clean square-pixel art for a fuse-bead pattern, targeting about ${targetSize} logical square pixels on the longest edge.

CONTENT LOCK: keep the exact canvas aspect ratio, composition, crop, positions, scale, spacing, subject identity, pose, silhouette, logos, and existing words. Keep every existing element.${preserveClause} Render existing words as readable blocky pixel lettering without changing the words.

${backgroundRule}

COLOR LOCK: preserve the original colors as closely as possible in every corresponding region, including hue, saturation, brightness, contrast, highlights, and shadows. Approximate gradients with larger solid square samples rather than smooth blurs.

PIXEL PURITY: arrange every logical pixel on a clean uniform square grid with hard stair-stepped edges, 90-degree corners, no anti-aliasing, and no blur. Output a clean raster pixel-art image only: no visible grid lines, tile borders, checkerboard, bead circles, pegboard, frame, labels, color codes, or watermark.`;
  }

  const backgroundRule = removeBackground
    ? "BACKGROUND: replace the outer background and completely remove any soft floor or drop shadow with one perfectly flat solid pure white (#FFFFFF) background. Keep the full subject cleanly inside the frame."
    : "BACKGROUND: preserve the original background layout while flattening it into clean solid pixel-art regions without soft gradients or noise.";

  return `Redraw the supplied image as deliberate square-pixel sprite art designed for a fuse-bead pattern, targeting about ${targetSize} logical square pixels on the longest edge.

SUBJECT & IDENTITY LOCK: preserve the exact canvas aspect ratio, composition, crop, subject count, pose, silhouette, proportions, logos, markings, accessories, facial features, and expression. Keep small readable details crisp and distinct, including eye whites, colored irises, pupils, eye highlights, tiny mouths, and decorative dots or symbols.${preserveClause} Do not add or remove any object.

OUTLINE & SHADING: wrap the subject and major part boundaries in clean, continuous 1-logical-pixel dark colored outlines matched to each part's hue (for example deep warm brown for warm orange/yellow/tan areas and deep forest green for green areas). Flatten smooth 3D lighting and soft gradients into 2 to 3 crisp, flat cel-shaded color bands per region using at most about ${maxColors} visually distinct solid colors, merging near-duplicate shades.

${backgroundRule}

PIXEL PURITY: every logical pixel must be one uniform solid color arranged on a clean square grid with hard stair-stepped edges and 90-degree corners. No anti-aliasing, no blur, no soft gradients, no texture noise, no visible grid lines, no bead circles, no pegboard, no labels, no color codes, no frame, and no watermark.`;
}

export const PIXEL_ART_PROMPT = buildPixelArtPrompt();
