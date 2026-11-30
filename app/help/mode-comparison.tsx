"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

const MODES = [
  {
    id: "edge",
    label: "轮廓增强",
    tag: "推荐 · 卡通 / 插画",
    src: "/help/processing-mode-edge.png",
    description:
      "优先保留清晰线条、描边与高对比色块边界，避免边缘模糊泛灰，适合二次元、头像、表情包和手绘插画。",
  },
  {
    id: "dominant",
    label: "纯色块",
    tag: "扁平图标 / 徽章",
    src: "/help/processing-mode-dominant.png",
    description:
      "每格直接取占主导地位的主色，过滤边缘抗锯齿产生的过渡杂色，色块最干脆利落。",
  },
  {
    id: "average",
    label: "自然平均",
    tag: "照片 / 柔和光影",
    src: "/help/processing-mode-average.png",
    description:
      "按每格像素平均采样，过渡更柔和细腻，适合实拍宠物、人像和色彩渐变丰富的风景图。",
  },
] as const;

export function HelpModeComparison() {
  const [activeId, setActiveId] = useState<(typeof MODES)[number]["id"]>("edge");
  const active = MODES.find(mode => mode.id === activeId) ?? MODES[0];

  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="三种采样模式效果对比"
      >
        {MODES.map(mode => (
          <button
            key={mode.id}
            type="button"
            role="tab"
            aria-selected={activeId === mode.id}
            onClick={() => setActiveId(mode.id)}
            className={cn(
              "min-h-8! min-w-0! cursor-pointer rounded-lg border px-3 py-1 text-[0.76rem] font-bold transition-colors",
              activeId === mode.id
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="grid items-center gap-3.5 rounded-[14px] border border-border bg-background/70 p-4 sm:grid-cols-[1fr_1fr]">
        <figure className="m-0 grid gap-2">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-card">
            <Image
              src="/help/processing-mode-source.png"
              alt="对比用的原始热带鱼插画"
              fill
              unoptimized
              sizes="(max-width: 640px) 84vw, 240px"
              className="object-contain p-2"
            />
          </div>
          <figcaption className="landing-mono flex items-center justify-between text-[0.68rem] text-muted-foreground">
            <strong className="text-foreground">原图参考</strong>
            <span>SOURCE</span>
          </figcaption>
        </figure>

        <figure className="m-0 grid gap-2">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-primary/40 bg-card">
            <Image
              key={active.id}
              src={active.src}
              alt={`${active.label}处理后的拼豆像素效果`}
              fill
              unoptimized
              sizes="(max-width: 640px) 84vw, 240px"
              className="landing-pixelated scale-[1.015] object-contain p-2"
            />
          </div>
          <figcaption className="landing-mono flex items-center justify-between text-[0.68rem] text-muted-foreground">
            <strong className="text-primary">{active.label}</strong>
            <span>{active.tag}</span>
          </figcaption>
        </figure>
      </div>

      <p className="m-0 text-[0.8rem] leading-[1.65] text-muted-foreground">
        {active.description}
      </p>
    </div>
  );
}
