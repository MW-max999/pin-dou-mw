/* eslint-disable @next/next/no-img-element -- generated preview uses an in-memory data URL */

import { RotateCcw, X } from "lucide-react";
import {
  type CSSProperties,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import type { BeadColor, BeadMaterial } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type WorkbenchTool
  = | "hand"
    | "brush"
    | "eraser"
    | "fill"
    | "replace"
    | "eyedropper";

export type NoticeTone = "success" | "warning";

export const MATERIAL_LABELS: Record<BeadMaterial, string> = {
  solid: "实色",
  pearl: "珠光",
  glow: "夜光",
  transparent: "透明",
  neon: "荧光",
  special: "特殊",
};

export const PROCESSING_MODE_GUIDES = [
  {
    id: "edge",
    title: "轮廓增强",
    short: "平滑杂色，突出轮廓",
    description: "平滑零散杂色，同时保留眼睛、鳍线和外轮廓。",
    suitable: "适合人物、动漫和有清晰轮廓的图片",
  },
  {
    id: "average",
    title: "自然平均",
    short: "保留渐变与光影",
    description: "保留原图的渐变、光影和柔和过渡，画面更接近原图。",
    suitable: "适合照片、写实插画和有丰富明暗的图片",
  },
  {
    id: "dominant",
    title: "纯色块",
    short: "每块采用主要颜色",
    description: "每格选择主要颜色，减少细碎变化，色块更整齐。",
    suitable: "适合图标、像素画和扁平风格图片",
  },
] as const;

export function colorTileStyle(color: BeadColor) {
  return {
    "--swatch": color.hex,
    "--swatch-foreground": color.lab[0] > 58 ? "#182235" : "#fffaf7",
  } as CSSProperties;
}

export function groupColors(colors: BeadColor[]) {
  const groups = new Map<string, BeadColor[]>();
  for (const color of colors) {
    const group = groups.get(color.id[0]);
    if (group) group.push(color);
    else groups.set(color.id[0], [color]);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  }
  return [...groups];
}

export function ControlTooltip({
  children,
  label,
  side = "bottom",
}: {
  children: ReactElement;
  label: string;
  side?: "top" | "right" | "bottom" | "left";
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

export function OverflowTooltip({ text }: { text: string }) {
  const label = useRef<HTMLElement>(null);
  const [truncated, setTruncated] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = label.current;
    if (!element) return;
    const check = () => setTruncated(element.scrollWidth > element.clientWidth);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  const content = (
    <strong
      ref={label}
      tabIndex={truncated ? 0 : undefined}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {text}
    </strong>
  );
  if (!truncated) return content;
  return (
    <Tooltip
      open={open}
      onOpenChange={setOpen}
    >
      <TooltipTrigger
        delay={0}
        closeOnClick={false}
        render={content}
      />
      <TooltipContent side="bottom">{text}</TooltipContent>
    </Tooltip>
  );
}

export function PresetNumberControl({
  disabled = false,
  label,
  max,
  min,
  onChange,
  presets,
  suffix,
  value,
}: {
  disabled?: boolean;
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  presets: readonly number[];
  suffix: string;
  value: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const isCustomValue = !presets.includes(value);
  const [customizing, setCustomizing] = useState(isCustomValue);

  function commitInput(element: HTMLInputElement) {
    const parsed = element.valueAsNumber;
    if (!Number.isFinite(parsed)) {
      element.value = String(value);
      setCustomizing(isCustomValue);
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(parsed)));
    element.value = String(next);
    setCustomizing(!presets.includes(next));
    if (next !== value) onChange(next);
  }

  return (
    <fieldset
      className="panel-number-control"
      disabled={disabled}
    >
      <legend>
        <span>{label}</span>
        <small>
          {min}
          –
          {max}
          {suffix}
        </small>
      </legend>
      <div>
        {presets.map(preset => (
          <button
            key={preset}
            type="button"
            aria-pressed={value === preset}
            onClick={() => {
              setCustomizing(false);
              onChange(preset);
            }}
          >
            {preset}
            {suffix}
          </button>
        ))}
        {customizing || isCustomValue
          ? (
              <label data-active="true">
                <input
                  key={value}
                  ref={input}
                  aria-label={`自定义${label}`}
                  type="number"
                  inputMode="numeric"
                  min={min}
                  max={max}
                  defaultValue={value}
                  onBlur={event => commitInput(event.currentTarget)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitInput(event.currentTarget);
                    }
                    else if (event.key === "Escape") {
                      event.currentTarget.value = String(value);
                      setCustomizing(isCustomValue);
                      event.currentTarget.blur();
                    }
                  }}
                />
                <span>{suffix}</span>
              </label>
            )
          : (
              <button
                type="button"
                onClick={() => {
                  setCustomizing(true);
                  requestAnimationFrame(() => {
                    input.current?.focus();
                    input.current?.select();
                  });
                }}
              >
                自定义
              </button>
            )}
      </div>
    </fieldset>
  );
}

export function RangeSliderControl({
  bipolar = false,
  defaultValue,
  disabled = false,
  formatValue,
  label,
  max,
  maxHint,
  min,
  minHint,
  onChange,
  value,
}: {
  bipolar?: boolean;
  defaultValue?: number;
  disabled?: boolean;
  formatValue?: (value: number) => string;
  label: string;
  max: number;
  maxHint?: string;
  min: number;
  minHint?: string;
  onChange: (value: number) => void;
  value: number;
}) {
  const span = Math.max(1, max - min);
  const ratio = Math.max(0, Math.min(1, (value - min) / span));
  const zeroRatio = bipolar ? Math.max(0, Math.min(1, (0 - min) / span)) : 0;
  const fillStart = bipolar ? Math.min(zeroRatio, ratio) : 0;
  const fillEnd = bipolar ? Math.max(zeroRatio, ratio) : ratio;
  const display = formatValue ? formatValue(value) : String(value);
  const canReset = defaultValue !== undefined && value !== defaultValue;

  return (
    <div className="workbench-range-field">
      <div className="workbench-range-head">
        <span>{label}</span>
        {canReset
          ? (
              <button
                type="button"
                className="workbench-range-reset"
                disabled={disabled}
                aria-label={`重置${label}`}
                onClick={() => onChange(defaultValue)}
              >
                <RotateCcw size={11} />
                重置
              </button>
            )
          : null}
      </div>
      <div className="workbench-range-row">
        <input
          type="range"
          aria-label={label}
          className="workbench-range-input"
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          style={{
            "--range-fill-start": `${fillStart * 100}%`,
            "--range-fill-end": `${fillEnd * 100}%`,
          } as CSSProperties}
          onChange={event => onChange(Number(event.target.value))}
        />
        <output className="workbench-range-value">{display}</output>
      </div>
      {(minHint || maxHint) && (
        <div className="workbench-range-hints">
          <span>{minHint}</span>
          <span>{maxHint}</span>
        </div>
      )}
    </div>
  );
}

export function PatternComparisonDialog({
  original,
  current,
  name,
  onClose,
}: {
  original: string;
  current: string;
  name: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    return () => returnFocus.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="pattern-preview-dialog pattern-comparison-dialog max-[641px]:h-[min(78dvh,680px)]!"
      aria-labelledby="pattern-comparison-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <div className="pattern-preview-card">
        <div className="pattern-preview-heading">
          <div>
            <h2 id="pattern-comparison-title">对比原图</h2>
            <p>{name}</p>
          </div>
          <Button
            className="pattern-preview-close"
            variant="ghost"
            size="icon-sm"
            aria-label="关闭对比"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <div className="pattern-comparison-grid max-[641px]:gap-1.5! max-[641px]:p-2!">
          <figure>
            <figcaption className="max-[641px]:px-2! max-[641px]:py-2! max-[641px]:text-center!">
              原图
            </figcaption>
            <div className="max-[641px]:p-1.5!">
              <img
                className="max-[641px]:max-h-[calc(78dvh-122px)]!"
                src={original}
                alt={`${name}原图`}
              />
            </div>
          </figure>
          <figure>
            <figcaption className="max-[641px]:px-2! max-[641px]:py-2! max-[641px]:text-center!">
              当前图纸
            </figcaption>
            <div className="max-[641px]:p-1.5!">
              <img
                className="max-[641px]:max-h-[calc(78dvh-122px)]!"
                src={current}
                alt={`${name}当前图纸`}
              />
            </div>
          </figure>
        </div>
      </div>
    </dialog>
  );
}

export function ProcessingModeGuideDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    return () => returnFocus.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="pattern-preview-dialog processing-mode-guide-dialog"
      aria-labelledby="processing-mode-guide-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <div className="pattern-preview-card max-h-[88dvh]">
        <div className="pattern-preview-heading">
          <div>
            <h2 id="processing-mode-guide-title">三种处理模式有什么不同？</h2>
            <p>同一张图片、相同格数和颜色数量下的效果对比</p>
          </div>
          <Button
            className="pattern-preview-close"
            variant="ghost"
            size="icon-sm"
            aria-label="关闭处理模式说明"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <div className="grid min-h-0 grid-cols-4 items-start gap-3 overflow-auto overscroll-contain bg-muted p-4 max-[720px]:grid-flow-col max-[720px]:grid-cols-none max-[720px]:auto-cols-[min(76vw,280px)] max-[720px]:snap-x max-[720px]:snap-mandatory max-[720px]:p-3">
          <figure className="m-0 overflow-hidden rounded-xl border border-border bg-card max-[720px]:snap-start">
            <img
              className="aspect-square w-full border-b border-border object-cover"
              src="/help/processing-mode-source.png"
              alt="三种处理模式使用的原图"
            />
            <figcaption className="grid gap-1.5 p-3">
              <strong className="text-sm">原图</strong>
              <span className="text-xs leading-relaxed text-muted-foreground">
                单主体卡通图，包含渐变、宽色带和少量高对比细节。
              </span>
              <small className="mt-1 text-[0.68rem] leading-relaxed font-semibold text-foreground">
                三种模式均使用这张图和相同设置
              </small>
            </figcaption>
          </figure>
          {PROCESSING_MODE_GUIDES.map(item => (
            <figure
              key={item.id}
              className="m-0 overflow-hidden rounded-xl border border-border bg-card max-[720px]:snap-start"
            >
              <img
                className="aspect-square w-full border-b border-border object-cover [image-rendering:pixelated]"
                src={`/help/processing-mode-${item.id}.png`}
                alt={`${item.title}处理效果示例`}
              />
              <figcaption className="grid gap-1.5 p-3">
                <strong className="text-sm">{item.title}</strong>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </span>
                <small className="mt-1 text-[0.68rem] leading-relaxed font-semibold text-foreground">
                  {item.suitable}
                </small>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </dialog>
  );
}
