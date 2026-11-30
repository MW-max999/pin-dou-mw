"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, Search, Smile, Type, WandSparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Pattern } from "@/lib/types";
import { PatternCanvas } from "@/components/pattern-canvas";
import { Button } from "@/components/ui/button";
import { BEAD_COLORS, beadById, patternStats } from "@/lib/beads";
import {
  createEmojiPattern,
  createTextPattern,
  emojiError,
  type TextDirection,
  textError,
} from "@/lib/text-pattern";
import { cn } from "@/lib/utils";

const TEXT_SAMPLES = ["拼豆", "好运", "发财", "LOVE"] as const;
const EMOJI_SAMPLES = ["🐱", "🍓", "🌸", "⭐", "🦖", "🎀", "🍔", "🦋"] as const;
const SIZE_PRESETS = [18, 29, 40, 52] as const;

const NATURAL_SORTED_COLORS = [...BEAD_COLORS].sort((a, b) =>
  a.id.localeCompare(b.id, undefined, { numeric: true }),
);

function TextPatternForm({
  mode,
  onCreate,
}: {
  mode: "text" | "emoji";
  onCreate: (pattern: Pattern) => void;
}) {
  const [value, setValue] = useState("");
  const [size, setSize] = useState(29);
  const [direction, setDirection] = useState<TextDirection>("horizontal");
  const [colorId, setColorId] = useState("H7");
  const [colorQuery, setColorQuery] = useState("");
  const [preview, setPreview] = useState<Pattern | null>(null);

  const error = mode === "text" ? textError(value) : emojiError(value);
  const sizePercent = Math.round(((size - 12) / (58 - 12)) * 100);

  const visibleColors = useMemo(() => {
    const q = colorQuery.trim().toLowerCase();
    if (!q) return NATURAL_SORTED_COLORS;
    return NATURAL_SORTED_COLORS.filter(color =>
      color.id.toLowerCase().includes(q),
    );
  }, [colorQuery]);

  useEffect(() => {
    if (error) return;
    let active = true;
    void document.fonts.ready.then(() => {
      if (!active) return;
      try {
        setPreview(mode === "text"
          ? createTextPattern({ value, size, direction, colorId })
          : createEmojiPattern(value, size));
      }
      catch {
        setPreview(null);
      }
    });
    return () => {
      active = false;
    };
  }, [colorId, direction, error, mode, size, value]);

  const visiblePreview = error ? null : preview;
  const stats = useMemo(
    () => (visiblePreview ? patternStats(visiblePreview) : []),
    [visiblePreview],
  );
  const totalBeads = useMemo(
    () => stats.reduce((sum, entry) => sum + entry.count, 0),
    [stats],
  );
  const selectedBead = beadById(colorId);

  return (
    <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,336px)] lg:overflow-hidden">
      {/* Left: Controls Column */}
      <div className="flex flex-col gap-5 border-b border-border p-5 sm:p-6 lg:overflow-y-auto lg:border-r lg:border-b-0">
        {/* Input + Quick-Try Samples */}
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="pattern-text-input"
              className="text-[0.78rem] font-extrabold text-foreground"
            >
              {mode === "text" ? "输入文字（1–5 字）" : "输入一个 Emoji"}
            </label>
            {mode === "text" && (
              <div className="flex flex-wrap items-center gap-1">
                {TEXT_SAMPLES.map(sample => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setValue(sample)}
                    className={cn(
                      "min-h-6! min-w-0! cursor-pointer rounded-md border px-2 py-0.5 text-[0.68rem] font-bold transition-colors",
                      value === sample
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                    )}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}
          </div>

          <input
            id="pattern-text-input"
            autoComplete="off"
            autoFocus
            className="h-11 w-full rounded-[11px] border border-border bg-background px-3.5 text-[0.98rem] font-semibold text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/75 focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/15"
            placeholder={mode === "text" ? "例如：拼豆、好运、LOVE" : "输入或从下方点选一个 Emoji，例如 🐱"}
            value={value}
            onChange={event => setValue(event.target.value)}
          />

          {value && error
            ? (
                <p
                  className="m-0 text-[0.74rem] font-medium text-destructive"
                  role="alert"
                >
                  {error}
                </p>
              )
            : null}

          {mode === "emoji" && (
            <div className="grid gap-1.5 pt-1">
              <span className="text-[0.7rem] font-bold text-muted-foreground">
                常用推荐（点按即刻预览）
              </span>
              <div className="grid grid-cols-8 gap-1.5 max-[460px]:grid-cols-4">
                {EMOJI_SAMPLES.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`选择示例 Emoji ${emoji}`}
                    aria-pressed={value === emoji}
                    onClick={() => setValue(emoji)}
                    className={cn(
                      "grid h-10 min-h-10! min-w-0! cursor-pointer place-items-center rounded-[10px] border text-xl transition-all",
                      value === emoji
                        ? "border-primary bg-accent/80 scale-[1.04] shadow-2xs"
                        : "border-border bg-background/80 hover:border-foreground/30 hover:bg-muted/60",
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Size Slider + Quick Presets */}
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.78rem] font-extrabold text-foreground">
              {mode === "text" ? "单字大小" : "图案大小"}
            </span>
            <div className="flex items-center gap-1">
              {SIZE_PRESETS.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSize(preset)}
                  className={cn(
                    "landing-mono min-h-6! min-w-0! cursor-pointer rounded-md border px-2 py-0.5 text-[0.68rem] font-bold transition-colors",
                    size === preset
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
              <output className="landing-mono ml-1 min-w-[44px] text-right text-[0.74rem] font-extrabold text-foreground">
                {size}
                {" 格"}
              </output>
            </div>
          </div>
          <input
            className="workbench-range h-8! min-h-8! w-full"
            style={{ ["--percent" as string]: `${sizePercent}%` }}
            type="range"
            min="12"
            max="58"
            step="1"
            value={size}
            aria-label={mode === "text" ? "单字大小" : "图案大小"}
            onChange={event => setSize(Number(event.target.value))}
          />
          <small className="text-[0.71rem] leading-[1.5] text-muted-foreground">
            {mode === "text"
              ? "多字时会自动延展豆板宽度或高度，不压缩单字清晰度。"
              : "保留当前设备的 Emoji 造型，自动匹配并收敛为最多 12 种 MARD 豆色。"}
          </small>
        </div>

        {/* Mode-specific Controls */}
        {mode === "text"
          ? (
              <>
                <fieldset className="m-0 grid gap-2 border-0 p-0">
                  <legend className="mb-0.5 text-[0.78rem] font-extrabold text-foreground">
                    排列方向
                  </legend>
                  <div
                    className="workbench-segmented"
                    role="group"
                    aria-label="文字排列方向"
                  >
                    {(["horizontal", "vertical"] as const).map(item => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={direction === item}
                        onClick={() => setDirection(item)}
                      >
                        {item === "horizontal" ? "横排文字" : "竖排文字"}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="m-0 grid gap-2 border-0 p-0">
                  <div className="flex items-center justify-between gap-2">
                    <legend className="text-[0.78rem] font-extrabold text-foreground">
                      文字颜色
                    </legend>
                    <span className="landing-mono text-[0.68rem] text-muted-foreground">
                      MARD 291 色库
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-[11px] border border-border bg-background/80 p-2">
                    <span
                      className="landing-bead-dot size-6!"
                      style={{ ["--bead" as string]: selectedBead.hex }}
                      aria-hidden="true"
                    />
                    <div className="landing-mono grid min-w-0 leading-tight">
                      <strong className="text-[0.76rem] font-extrabold text-foreground">
                        {selectedBead.name}
                      </strong>
                      <small className="text-[0.64rem] text-muted-foreground">
                        {selectedBead.hex.toUpperCase()}
                      </small>
                    </div>
                    <div className="relative ml-auto min-w-0 flex-1 max-w-[180px]">
                      <Search
                        size={13}
                        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
                      />
                      <input
                        aria-label="搜索文字颜色"
                        className="h-8 min-h-8! w-full rounded-lg border border-border bg-card pr-2.5 pl-7 text-[0.74rem] text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-primary"
                        placeholder="搜索色号，如 E5"
                        value={colorQuery}
                        onChange={event => setColorQuery(event.target.value)}
                      />
                    </div>
                  </div>

                  <div
                    className="grid max-h-[162px] grid-cols-[repeat(auto-fill,minmax(46px,1fr))] gap-1.5 overflow-y-auto rounded-[12px] border border-border bg-background/75 p-2"
                    aria-label="选择文字颜色"
                  >
                    {visibleColors.map(color => (
                      <button
                        type="button"
                        key={color.id}
                        className="landing-mono h-8 min-h-8! min-w-0! cursor-pointer rounded-[7px] border border-foreground/12 text-[0.66rem] font-extrabold shadow-[inset_0_0_0_1px_rgb(255_255_255/0.24)] transition-transform hover:scale-105 aria-pressed:scale-105 aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary"
                        style={{
                          background: color.hex,
                          color: color.lab[0] > 58 ? "#182235" : "#fffaf7",
                        }}
                        aria-label={`选择颜色 ${color.id}`}
                        aria-pressed={colorId === color.id}
                        title={`${color.name} · ${color.hex}`}
                        onClick={() => setColorId(color.id)}
                      >
                        {color.id}
                      </button>
                    ))}
                    {!visibleColors.length
                      ? (
                          <span className="col-span-full py-5 text-center text-[0.74rem] text-muted-foreground">
                            没有找到这个色号
                          </span>
                        )
                      : null}
                  </div>
                </fieldset>
              </>
            )
          : (
              <div className="grid grid-cols-2 gap-2.5 rounded-[13px] border border-border bg-background/75 p-3.5 text-[0.74rem] max-[460px]:grid-cols-1">
                <div className="grid gap-0.5">
                  <strong className="font-extrabold text-foreground">
                    真实 MARD 配豆
                  </strong>
                  <span className="leading-[1.5] text-muted-foreground">
                    自动按 CIEDE2000 感知色差匹配实体色号。
                  </span>
                </div>
                <div className="grid gap-0.5">
                  <strong className="font-extrabold text-foreground">
                    支持逐格精修
                  </strong>
                  <span className="leading-[1.5] text-muted-foreground">
                    创建后可在工作台自由换色、补豆和导出施工图。
                  </span>
                </div>
              </div>
            )}
      </div>

      {/* Right: Pegboard Preview Stage + Action Footer */}
      <aside className="flex flex-col justify-between gap-4 bg-[color-mix(in_srgb,var(--muted),var(--background)_45%)] p-5">
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-[0.74rem]">
            <span className="font-extrabold text-foreground">实时豆板预览</span>
            <span className="landing-mono text-[0.68rem] text-muted-foreground">
              {visiblePreview
                ? `${visiblePreview.width} × ${visiblePreview.height} 格 · ${totalBeads} 颗`
                : "等待输入"}
            </span>
          </div>

          <div className="landing-peg-mat grid min-h-[240px] flex-1 place-items-center overflow-hidden rounded-[15px] border border-border bg-card p-4 shadow-[0_12px_28px_-20px_rgb(24_34_53/0.2)]">
            {visiblePreview
              ? (
                  <PatternCanvas
                    className="max-h-[250px] max-w-full"
                    pattern={visiblePreview}
                    showGrid
                  />
                )
              : (
                  <div className="grid justify-items-center gap-2 text-center text-muted-foreground">
                    <span className="grid size-11 place-items-center rounded-xl border border-border bg-background text-primary/80">
                      {mode === "text" ? <Type size={20} /> : <Smile size={20} />}
                    </span>
                    <span className="text-[0.78rem] font-semibold text-foreground">
                      {mode === "text" ? "输入文字或点选示例" : "输入或点选一个 Emoji"}
                    </span>
                    <small className="text-[0.7rem] text-muted-foreground">
                      右侧会实时渲染可拼豆板
                    </small>
                  </div>
                )}
          </div>

          {stats.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {stats.slice(0, 8).map(({ color, count }) => (
                <span
                  key={color.id}
                  className="landing-mono inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1 text-[0.68rem]"
                >
                  <span
                    className="landing-bead-dot size-3!"
                    style={{ ["--bead" as string]: color.hex }}
                    aria-hidden="true"
                  />
                  <strong className="text-foreground">{color.id}</strong>
                  <span className="text-muted-foreground">
                    ×
                    {count}
                  </span>
                </span>
              ))}
              {stats.length > 8 && (
                <span className="landing-mono inline-flex items-center rounded-lg border border-border bg-card px-2 py-1 text-[0.66rem] text-muted-foreground">
                  +
                  {stats.length - 8}
                  {" 色"}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-border/80 pt-3.5">
          <Button
            size="lg"
            className="h-11 w-full font-bold"
            disabled={!visiblePreview}
            onClick={() => visiblePreview && onCreate(visiblePreview)}
          >
            <WandSparkles size={16} />
            创建图纸并进入工作台
          </Button>
        </div>
      </aside>
    </div>
  );
}

export function TextPatternDialog({
  mode,
  onCreate,
  variant = "default",
}: {
  mode: "text" | "emoji";
  onCreate: (pattern: Pattern) => void;
  variant?: "default" | "studio";
}) {
  const [open, setOpen] = useState(false);
  const textMode = mode === "text";
  const Icon = textMode ? Type : Smile;
  return (
    <>
      {variant === "studio"
        ? (
            <button
              type="button"
              className="landing-dropzone group flex min-h-[214px] w-full cursor-pointer flex-col items-start justify-between gap-4 p-5 text-left text-foreground"
              onClick={() => setOpen(true)}
            >
              <span
                className="landing-corner is-tl"
                aria-hidden="true"
              />
              <span
                className="landing-corner is-tr"
                aria-hidden="true"
              />
              <span
                className="landing-corner is-bl"
                aria-hidden="true"
              />
              <span
                className="landing-corner is-br"
                aria-hidden="true"
              />
              <div className="flex w-full items-start justify-between gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-border bg-card text-primary shadow-2xs transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:border-primary/40">
                  <Icon size={22} />
                </span>
                <span className="landing-mono rounded-full border border-border bg-card px-2.5 py-0.5 text-[0.68rem] font-semibold text-muted-foreground">
                  {textMode ? "1–5 字符 · 横/竖排" : "自动收敛 12 色"}
                </span>
              </div>
              <div className="grid gap-1.5">
                <strong className="text-[1.04rem] font-extrabold tracking-[-0.02em] text-foreground">
                  {textMode ? "打开像素文字工坊" : "打开彩色 Emoji 工坊"}
                </strong>
                <p className="m-0 text-[0.8rem] leading-[1.6] text-muted-foreground">
                  {textMode
                    ? "自定义文字内容、单字格数、横竖排版与任意 MARD 291 色号，右侧实时预览豆板效果。"
                    : "输入任意 Emoji，保留设备原版轮廓并自动匹配为清晰好拼的 MARD 配色方案。"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[0.8rem] font-bold text-primary">
                <span>{textMode ? "开始输入文字" : "开始选择 Emoji"}</span>
                <ArrowRight
                  size={15}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </span>
            </button>
          )
        : (
            <button
              type="button"
              className="group flex min-h-[210px] cursor-pointer items-center gap-5 rounded-[22px] border border-border bg-workbench p-6 text-left text-workbench-foreground shadow-[0_26px_45px_rgb(24_34_53/0.16)] transition-colors hover:border-primary max-[640px]:min-h-[150px]"
              onClick={() => setOpen(true)}
            >
              <span className="grid size-[70px] shrink-0 place-items-center rounded-[20px] bg-primary text-white">
                <Icon size={34} />
              </span>
              <span className="grid gap-2">
                <strong className="text-xl">
                  {textMode ? "创建文字图纸" : "创建 Emoji 图纸"}
                </strong>
                <small className="text-sm leading-6 text-workbench-muted">
                  {textMode
                    ? "在宽敞的窗口中调整文字、方向、颜色和大小。"
                    : "在宽敞的窗口中选择 Emoji、豆板并查看彩色预览。"}
                </small>
                <span className="mt-1 text-sm font-bold text-primary">开始设置 →</span>
              </span>
            </button>
          )}
      <Dialog.Root
        open={open}
        onOpenChange={setOpen}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgb(19_22_30/0.54)] backdrop-blur-[4px]" />
          <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center p-4 sm:p-6 max-[640px]:p-2">
            <Dialog.Popup className="landing-dialog-in flex max-h-[calc(100dvh-32px)] w-[min(860px,calc(100vw-24px))] flex-col overflow-hidden rounded-[20px] border border-border bg-card text-foreground shadow-[0_32px_90px_-16px_rgb(18_24_38/0.36)] outline-none max-[640px]:max-h-[calc(100dvh-16px)] max-[640px]:w-[calc(100vw-16px)] max-[640px]:rounded-[16px]">
              <header className="flex h-[54px] shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-primary/20 bg-accent/70 text-primary">
                    <Icon size={15} />
                  </span>
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <Dialog.Title className="m-0 shrink-0 text-[0.98rem] font-extrabold tracking-[-0.02em] text-foreground">
                      {textMode ? "文字转图纸" : "Emoji 转图纸"}
                    </Dialog.Title>
                    <Dialog.Description className="m-0 hidden truncate text-[0.72rem] text-muted-foreground sm:inline">
                      {textMode
                        ? "调整文字、格数、方向与 MARD 色号，右侧实时预览"
                        : "点选或输入任意 Emoji，自动匹配真实 MARD 豆色"}
                    </Dialog.Description>
                  </div>
                </div>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="关闭设置"
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </Button>
              </header>
              <TextPatternForm
                mode={mode}
                onCreate={(pattern) => {
                  setOpen(false);
                  onCreate(pattern);
                }}
              />
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
