"use client";

import { useState } from "react";
import { beadById } from "@/lib/beads";

const ROW_ONE_IDS = [
  "E5",
  "A14",
  "A10",
  "A8",
  "A4",
  "B29",
  "B6",
  "B19",
  "C11",
  "C10",
  "C29",
  "D18",
  "D12",
  "E19",
  "F5",
  "P5",
  "R3",
  "R16",
] as const;

const ROW_TWO_IDS = [
  "H7",
  "C12",
  "F11",
  "R22",
  "G19",
  "A6",
  "A20",
  "A26",
  "B11",
  "C15",
  "C19",
  "E7",
  "R23",
  "F10",
  "A2",
  "P1",
  "T1",
  "H2",
] as const;

const MATERIAL_LABEL: Record<string, string> = {
  solid: "实色系列",
  pearl: "珠光系列",
  glow: "夜光系列",
  transparent: "透明系列",
  neon: "荧光系列",
  special: "特殊系列",
};

const SPECS = [
  {
    value: "291",
    label: "MARD 标准全色号",
    detail: "实色 / 珠光 / 透明 / 夜光完整收录，缺色可一键排除顺延",
  },
  {
    value: "CIEDE2000",
    label: "感知色差精准匹配",
    detail: "按人眼真实色差映射像素，比 RGB 直算更贴近实体豆色",
  },
  {
    value: "100% 本地",
    label: "零注册 · 离线隐私",
    detail: "原图与图纸留在浏览器 IndexedDB，无需上传也能完成全流程",
  },
  {
    value: "PNG · JSON",
    label: "施工图与本地备份",
    detail: "导出带坐标、每 5 格加粗线和配豆清单的高清图纸与备份文件",
  },
] as const;

function SwatchTrack({
  ids,
  direction,
  onInspect,
}: {
  ids: readonly string[];
  direction: "left" | "right";
  onInspect: (id: string) => void;
}) {
  const repeated = [...ids, ...ids];
  return (
    <div className="landing-marquee-mask overflow-hidden">
      <div
        className={
          direction === "left"
            ? "landing-marquee-track is-left"
            : "landing-marquee-track is-right"
        }
      >
        {repeated.map((id, index) => {
          const bead = beadById(id);
          return (
            <button
              key={`${id}-${index}`}
              type="button"
              onMouseEnter={() => onInspect(bead.id)}
              onFocus={() => onInspect(bead.id)}
              onClick={() => onInspect(bead.id)}
              className="landing-swatch-chip min-h-0! min-w-0!"
            >
              <span
                className="landing-bead-dot size-[22px]!"
                style={{ ["--bead" as string]: bead.hex }}
                aria-hidden="true"
              />
              <span className="grid text-left leading-tight">
                <strong className="landing-mono text-[0.76rem] font-extrabold text-foreground">
                  {bead.id}
                </strong>
                <small className="landing-mono text-[0.64rem] text-muted-foreground">
                  {bead.hex.toUpperCase()}
                </small>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MardRibbon() {
  const [inspectedId, setInspectedId] = useState<string>("E5");
  const bead = beadById(inspectedId);

  return (
    <section
      aria-labelledby="mard-palette-title"
      className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04),0_18px_46px_-28px_rgb(65_37_49/0.12)]"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border px-6 py-5 sm:px-8">
        <div>
          <span className="landing-mono block text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
            MARD 291 SPECIMEN WALL
          </span>
          <h2
            id="mard-palette-title"
            className="mt-1 mb-0 text-[1.45rem] font-black tracking-[-0.03em] text-foreground sm:text-[1.65rem]"
          >
            每一格像素，都对应一颗真实买得到的豆子
          </h2>
        </div>

        <div
          className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2"
          aria-live="polite"
        >
          <span
            className="landing-bead-dot size-6!"
            style={{ ["--bead" as string]: bead.hex }}
            aria-hidden="true"
          />
          <div className="landing-mono grid leading-tight">
            <strong className="text-[0.78rem] font-extrabold text-foreground">
              MARD
              {" "}
              {bead.id}
              {" · "}
              {bead.hex.toUpperCase()}
            </strong>
            <small className="text-[0.66rem] text-muted-foreground">
              {MATERIAL_LABEL[bead.material] || "实色系列"}
              {" · 悬停色卡查看"}
            </small>
          </div>
        </div>
      </div>

      <div className="grid gap-3 bg-[color-mix(in_srgb,var(--muted),var(--background)_55%)] py-5">
        <SwatchTrack
          ids={ROW_ONE_IDS}
          direction="left"
          onInspect={setInspectedId}
        />
        <SwatchTrack
          ids={ROW_TWO_IDS}
          direction="right"
          onInspect={setInspectedId}
        />
      </div>

      <div className="grid grid-cols-1 border-t border-border sm:grid-cols-2 lg:grid-cols-4">
        {SPECS.map((spec, index) => (
          <div
            key={spec.value}
            className={`grid content-start gap-1.5 px-6 py-5 sm:px-7 ${
              index > 0 ? "border-t border-border sm:border-t-0" : ""
            } ${index % 2 === 1 ? "sm:border-l sm:border-border" : ""} ${
              index >= 2 ? "sm:border-t sm:border-border lg:border-t-0" : ""
            } ${index > 0 ? "lg:border-l lg:border-border" : ""}`}
          >
            <span className="landing-mono text-[1.35rem] font-black tracking-[-0.03em] text-foreground">
              {spec.value}
            </span>
            <strong className="text-[0.84rem] font-bold text-foreground">
              {spec.label}
            </strong>
            <p className="m-0 text-[0.75rem] leading-[1.6] text-muted-foreground">
              {spec.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
