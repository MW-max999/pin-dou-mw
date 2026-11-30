"use client";

import { GripVertical, Pause, Play } from "lucide-react";
import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { beadById } from "@/lib/beads";
import { cn } from "@/lib/utils";

type SpecimenSwatch = {
  id: string;
  count: number;
};

type Specimen = {
  id: string;
  index: string;
  label: string;
  beforeSrc: string;
  afterSrc: string;
  afterInset?: string;
  gridOverlay: boolean;
  gridSize: string;
  colorCount: number;
  totalBeads: string;
  caption: string;
  swatches: SpecimenSwatch[];
};

const MATERIAL_LABEL: Record<string, string> = {
  solid: "实色豆",
  pearl: "珠光豆",
  glow: "夜光豆",
  transparent: "透明豆",
  neon: "荧光豆",
  special: "特殊色",
};

const SPECIMENS: Specimen[] = [
  {
    id: "fish",
    index: "01",
    label: "热带小鱼",
    beforeSrc: "/help/processing-mode-source.png",
    afterSrc: "/help/processing-mode-edge.png",
    gridOverlay: true,
    gridSize: "44 × 44 格",
    colorCount: 12,
    totalBeads: "968 颗",
    caption: "轮廓增强 · 自动保留清晰描边与条纹层次",
    swatches: [
      { id: "A10", count: 246 },
      { id: "C19", count: 184 },
      { id: "A14", count: 162 },
      { id: "A26", count: 148 },
      { id: "H7", count: 126 },
      { id: "C15", count: 64 },
      { id: "A2", count: 38 },
    ],
  },
  {
    id: "duck",
    index: "02",
    label: "汉堡小鸭",
    beforeSrc: "/samples/mcd-lulu.png",
    afterSrc: "/skill/mcd-lulu-preview.png",
    afterInset: "p-[3%]",
    gridOverlay: true,
    gridSize: "50 × 50 格",
    colorCount: 18,
    totalBeads: "1,470 颗",
    caption: "3D 照片转像素 · 完整 MARD 291 配豆方案",
    swatches: [
      { id: "P5", count: 280 },
      { id: "F11", count: 193 },
      { id: "A8", count: 189 },
      { id: "R3", count: 183 },
      { id: "R22", count: 141 },
      { id: "B29", count: 58 },
      { id: "C29", count: 11 },
    ],
  },
  {
    id: "cat",
    index: "03",
    label: "粉框小猫",
    beforeSrc: "/samples/sample-cat.svg",
    afterSrc: "/help/sample-cat-pattern.png",
    gridOverlay: false,
    gridSize: "45 × 45 格",
    colorCount: 7,
    totalBeads: "1,020 颗",
    caption: "简笔插画 · 低色数入门友好，直接照图开拼",
    swatches: [
      { id: "E19", count: 652 },
      { id: "C12", count: 301 },
      { id: "A20", count: 23 },
      { id: "R16", count: 22 },
      { id: "E5", count: 11 },
      { id: "T1", count: 11 },
    ],
  },
];

function clampPercent(value: number) {
  return Math.max(8, Math.min(92, value));
}

export function SpecimenStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [interacted, setInteracted] = useState(false);
  const [hoveredSwatch, setHoveredSwatch] = useState<SpecimenSwatch | null>(null);
  const [ariaSplit, setAriaSplit] = useState(52);

  const stageRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef(52);
  const draggingRef = useRef(false);
  const hoverPauseRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(0);

  const specimen = SPECIMENS[activeIndex];

  const applySplit = (percent: number, syncAria = false) => {
    const clamped = clampPercent(percent);
    splitRef.current = clamped;
    stageRef.current?.style.setProperty("--split", `${clamped.toFixed(2)}%`);
    if (syncAria) setAriaSplit(Math.round(clamped));
  };

  useEffect(() => {
    if (!autoPlay) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      splitRef.current = 52;
      stageRef.current?.style.setProperty("--split", "52%");
      return;
    }

    let frame = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!draggingRef.current && !hoverPauseRef.current) {
        phaseRef.current += dt * 0.92;
        const wave = Math.sin(phaseRef.current);
        const eased = Math.sign(wave) * Math.pow(Math.abs(wave), 0.85);
        applySplit(50 + eased * 32);
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [autoPlay]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null)
        window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const updateFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    applySplit(percent, true);
    const normalized = Math.max(-1, Math.min(1, (splitRef.current - 50) / 32));
    phaseRef.current = Math.asin(normalized);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    hoverPauseRef.current = true;
    setInteracted(true);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
    if (resumeTimerRef.current !== null)
      window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      hoverPauseRef.current = false;
    }, 2400);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setInteracted(true);
    setAutoPlay(false);
    applySplit(splitRef.current + (event.key === "ArrowLeft" ? -5 : 5), true);
  };

  const activeSwatch = hoveredSwatch ?? specimen.swatches[0];
  const activeBead = beadById(activeSwatch.id);

  return (
    <div className="flex min-w-0 flex-col bg-[color-mix(in_srgb,var(--muted),var(--background)_42%)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/80 px-4 py-2.5">
        <div
          className="flex items-center gap-1"
          role="tablist"
          aria-label="效果样本切换"
        >
          {SPECIMENS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              onClick={() => {
                setActiveIndex(index);
                setHoveredSwatch(null);
              }}
              className={cn(
                "min-h-7! min-w-0! cursor-pointer rounded-lg px-2.5 py-1 text-[0.73rem] font-semibold transition-all",
                index === activeIndex
                  ? "bg-foreground text-card shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <span className="landing-mono mr-1 opacity-65">{item.index}</span>
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="landing-mono text-[0.7rem] font-semibold text-muted-foreground">
            {specimen.gridSize}
            {" · "}
            {specimen.colorCount}
            {" 色 · "}
            {specimen.totalBeads}
          </span>
          <button
            type="button"
            aria-label={autoPlay ? "暂停自动对比扫描" : "开启自动对比扫描"}
            onClick={() => setAutoPlay(prev => !prev)}
            className="grid size-7 min-h-7! min-w-7! cursor-pointer place-items-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            {autoPlay ? <Pause size={12} /> : <Play size={12} />}
          </button>
        </div>
      </div>

      <div className="landing-peg-mat relative flex flex-1 flex-col items-center justify-center gap-3 p-4 sm:p-6">
        <div
          ref={stageRef}
          role="slider"
          tabIndex={0}
          aria-label={`拖动对比${specimen.label}原图与拼豆图纸`}
          aria-valuemin={8}
          aria-valuemax={92}
          aria-valuenow={ariaSplit}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onMouseEnter={() => {
            hoverPauseRef.current = true;
          }}
          onMouseLeave={() => {
            if (!draggingRef.current) hoverPauseRef.current = false;
          }}
          onKeyDown={handleKeyDown}
          style={{ ["--split" as string]: "52%" }}
          className="landing-scanner-frame group relative aspect-square w-full max-w-[404px] touch-none select-none overflow-hidden rounded-[15px] border border-border bg-card shadow-[0_14px_34px_-18px_rgb(24_34_53/0.2)] outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {/* After layer: MARD Bead Pattern */}
          <div className="absolute inset-0 bg-[#fffefd]">
            <Image
              key={`${specimen.id}-after`}
              src={specimen.afterSrc}
              alt={`${specimen.label} MARD 拼豆图纸效果`}
              fill
              unoptimized
              priority
              sizes="(max-width: 1024px) 92vw, 404px"
              className={cn(
                "landing-pixelated scale-[1.015] object-contain transition-opacity duration-300",
                specimen.afterInset,
              )}
              draggable={false}
            />
            {specimen.gridOverlay && (
              <div
                aria-hidden="true"
                className="landing-scanner-grid pointer-events-none absolute inset-0"
              />
            )}
          </div>

          {/* Before layer: Original Image clipped at --split */}
          <div
            className="landing-scanner-before pointer-events-none absolute inset-0 bg-[#fffefd]"
          >
            <Image
              key={`${specimen.id}-before`}
              src={specimen.beforeSrc}
              alt={`${specimen.label}原图`}
              fill
              unoptimized
              priority
              sizes="(max-width: 1024px) 92vw, 404px"
              className="scale-[1.015] object-contain transition-opacity duration-300"
              draggable={false}
            />
          </div>

          {/* Labels */}
          <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-md border border-border/90 bg-card/90 px-2 py-0.5 text-[0.68rem] font-bold text-foreground shadow-2xs backdrop-blur-xs">
            原图
          </span>
          <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-md bg-foreground/92 px-2 py-0.5 text-[0.68rem] font-bold text-card shadow-2xs backdrop-blur-xs">
            MARD 拼豆图
          </span>

          {/* Optical Scan Divider & Handle */}
          <div
            aria-hidden="true"
            className="landing-scanner-divider pointer-events-none absolute inset-y-0 z-20"
          >
            <span className="landing-scanner-beam" />
            <span className="landing-scanner-thumb">
              <GripVertical size={14} />
            </span>
          </div>

          {/* Drag prompt pill */}
          <div
            className={cn(
              "pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-border/90 bg-card/92 px-3 py-1 text-[0.68rem] font-semibold whitespace-nowrap text-muted-foreground shadow-xs backdrop-blur-xs transition-opacity duration-500",
              interacted ? "opacity-0" : "opacity-100",
            )}
          >
            ← 左右拖动，逐格对比原图与豆板 →
          </div>
        </div>

        <p className="m-0 text-center text-[0.74rem] text-muted-foreground">
          {specimen.caption}
        </p>
      </div>

      {/* Real MARD Swatch Recipe Ribbon */}
      <div className="border-t border-border/80 bg-card/92 px-4 py-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-[0.7rem]">
          <span className="font-bold text-foreground">本图主要配豆清单</span>
          <span className="landing-mono inline-flex items-center gap-1.5 text-muted-foreground">
            <i
              className="landing-bead-dot size-3!"
              style={{ ["--bead" as string]: activeBead.hex }}
            />
            <strong className="text-foreground">{activeBead.id}</strong>
            <span>{MATERIAL_LABEL[activeBead.material] || "实色豆"}</span>
            <span className="opacity-70">{activeBead.hex.toUpperCase()}</span>
            <span>
              ×
              {activeSwatch.count}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {specimen.swatches.map((swatch) => {
            const bead = beadById(swatch.id);
            const active = activeSwatch.id === swatch.id;
            return (
              <button
                key={`${specimen.id}-${swatch.id}`}
                type="button"
                onMouseEnter={() => setHoveredSwatch(swatch)}
                onFocus={() => setHoveredSwatch(swatch)}
                onClick={() => setHoveredSwatch(swatch)}
                className={cn(
                  "landing-mono inline-flex min-h-7! min-w-0! cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[0.7rem] transition-all",
                  active
                    ? "border-primary/60 bg-accent/70 text-foreground -translate-y-0.5 shadow-2xs"
                    : "border-border bg-background/70 text-foreground hover:border-foreground/30 hover:-translate-y-0.5",
                )}
              >
                <span
                  className="landing-bead-dot"
                  style={{ ["--bead" as string]: bead.hex }}
                  aria-hidden="true"
                />
                <span className="font-bold">{bead.id}</span>
                <span className="text-[0.65rem] text-muted-foreground">
                  ×
                  {swatch.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
