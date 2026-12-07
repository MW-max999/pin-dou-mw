"use client";

import { ArrowUpRight, Eraser, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Pattern } from "@/lib/types";
import { beadById } from "@/lib/beads";
import { cn } from "@/lib/utils";

const BOARD_SIZE = 11;

const PALETTE_IDS = ["E5", "A8", "C10", "B6", "H7", "T1"] as const;

type Preset = {
  id: string;
  label: string;
  rows: string[];
};

const CHAR_TO_COLOR: Record<string, string | null> = {
  ".": null,
  "P": "E5",
  "Y": "A8",
  "C": "C10",
  "G": "B6",
  "K": "H7",
  "W": "T1",
};

const PRESETS: Preset[] = [
  {
    id: "heart",
    label: "爱心",
    rows: [
      "...........",
      "..PP...PP..",
      ".PPPP.PPPP.",
      ".PPWPPPPPP.",
      ".PPWPPPPPP.",
      ".PPPPPPPPP.",
      "..PPPPPPP..",
      "...PPPPP...",
      "....PPP....",
      ".....P.....",
      "...........",
    ],
  },
  {
    id: "cat",
    label: "小猫",
    rows: [
      "...........",
      ".KK.....KK.",
      ".KPK...KPK.",
      ".KWKKKKKWK.",
      ".KWWWWWWWK.",
      ".KWKWWWKWK.",
      ".KYWWPWWYK.",
      ".KWWWWWWWK.",
      "..KKKKKKK..",
      "...........",
      "...........",
    ],
  },
  {
    id: "spark",
    label: "星芒",
    rows: [
      ".....Y.....",
      ".....Y.....",
      "....YYY....",
      "...YYWYY...",
      "..YYCCCYY..",
      "YYYYCWCYYYY",
      "..YYCCCYY..",
      "...YYWYY...",
      "....YYY....",
      ".....Y.....",
      ".....Y.....",
    ],
  },
];

const WORKBENCH_TOOLS = [
  ["1", "抓手"],
  ["2", "画笔"],
  ["3", "橡皮"],
  ["4", "油漆桶"],
  ["5", "整色替换"],
  ["6", "吸管"],
  ["G", "网格"],
  ["C", "色号"],
] as const;

function buildGrid(preset: Preset): Array<string | null> {
  const cells: Array<string | null> = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const line = preset.rows[row] || "";
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      cells.push(CHAR_TO_COLOR[line[col] || "."] ?? null);
    }
  }
  return cells;
}

export function MiniPegboard({
  onCreatePattern,
}: {
  onCreatePattern?: (pattern: Pattern) => void;
}) {
  const [presetIndex, setPresetIndex] = useState<number | null>(0);
  const [cells, setCells] = useState<Array<string | null>>(() => buildGrid(PRESETS[0]));
  const [brush, setBrush] = useState<string | null>("E5");
  const [waveKey, setWaveKey] = useState(0);
  const paintingRef = useRef(false);

  useEffect(() => {
    const stop = () => {
      paintingRef.current = false;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const paintCell = (index: number, color: string | null) => {
    setCells((prev) => {
      if (prev[index] === color) return prev;
      const next = prev.slice();
      next[index] = color;
      return next;
    });
  };

  const applyPreset = (index: number) => {
    setPresetIndex(index);
    setCells(buildGrid(PRESETS[index]));
    setWaveKey(prev => prev + 1);
  };

  const clearBoard = () => {
    setPresetIndex(null);
    setCells(Array<string | null>(BOARD_SIZE * BOARD_SIZE).fill(null));
  };

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    for (const id of cells) {
      if (!id) continue;
      total += 1;
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    const entries = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ bead: beadById(id), count }));
    return { entries, total };
  }, [cells]);

  const openInWorkbench = () => {
    if (!onCreatePattern || stats.total === 0) return;
    const now = new Date().toISOString();
    const presetName = presetIndex !== null ? PRESETS[presetIndex]?.label : null;
    onCreatePattern({
      id: crypto.randomUUID(),
      name: presetName ? `试拼 · ${presetName}` : "自绘 11×11 豆板",
      width: BOARD_SIZE,
      height: BOARD_SIZE,
      cells: cells.slice(),
      createdAt: now,
    });
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="flex flex-col gap-4 px-6 sm:px-8">
        {/* Top toolbar: presets + MARD swatches */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {PRESETS.map((preset, index) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(index)}
                className={cn(
                  "min-h-7! min-w-0! cursor-pointer rounded-lg border px-2.5 py-1 text-[0.72rem] font-semibold transition-colors",
                  presetIndex === index
                    ? "border-foreground bg-foreground text-card"
                    : "border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={clearBoard}
              aria-label="清空试拼豆板"
              className="inline-flex min-h-7! min-w-0! cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[0.72rem] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              <RotateCcw size={12} />
              清空
            </button>
          </div>

          <div
            className="flex items-center gap-1.5"
            role="radiogroup"
            aria-label="选择试拼豆色"
          >
            {PALETTE_IDS.map((id) => {
              const bead = beadById(id);
              const selected = brush === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`选择 MARD ${id}`}
                  title={`MARD ${id}`}
                  onClick={() => setBrush(id)}
                  className={cn(
                    "grid size-7 min-h-7! min-w-7! cursor-pointer place-items-center rounded-full border transition-transform",
                    selected
                      ? "scale-110 border-primary ring-2 ring-primary/35"
                      : "border-border/80 hover:scale-105",
                  )}
                  style={{ background: "var(--card)" }}
                >
                  <span
                    className="landing-bead-dot size-[18px]!"
                    style={{ ["--bead" as string]: bead.hex }}
                  />
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={brush === null}
              aria-label="橡皮擦"
              title="橡皮擦"
              onClick={() => setBrush(null)}
              className={cn(
                "grid size-7 min-h-7! min-w-7! cursor-pointer place-items-center rounded-full border text-muted-foreground transition-colors",
                brush === null
                  ? "border-primary bg-accent text-accent-foreground ring-2 ring-primary/30"
                  : "border-border bg-card hover:text-foreground",
              )}
            >
              <Eraser size={13} />
            </button>
          </div>
        </div>

        {/* Generous 11x11 Pegboard + Full-Height Live Ledger */}
        <div className="grid items-stretch gap-4 sm:grid-cols-[minmax(0,384px)_minmax(0,1fr)]">
          <div className="mx-auto flex w-full max-w-[384px] flex-col rounded-[16px] border border-border bg-[color-mix(in_srgb,var(--muted),var(--card)_52%)] p-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="landing-mono text-[0.66rem] font-bold tracking-wider text-muted-foreground">
                11 × 11 豆板
              </span>
              <span className="landing-mono text-[0.66rem] text-muted-foreground">
                {brush ? `当前 ${brush}` : "橡皮模式"}
              </span>
            </div>
            <div
              className="grid aspect-square grid-cols-11 gap-1 rounded-[12px] border border-border/90 bg-[#f6f1f3] p-2 select-none touch-none"
              role="grid"
              aria-label="11 乘 11 拼豆互动豆板"
            >
              {cells.map((colorId, index) => {
                const row = Math.floor(index / BOARD_SIZE);
                const col = index % BOARD_SIZE;
                const bead = colorId ? beadById(colorId) : null;
                return (
                  <button
                    key={`${waveKey}-${index}`}
                    type="button"
                    aria-label={`第 ${row + 1} 行第 ${col + 1} 列${bead ? `，已放置 ${bead.id}` : "，空位"}`}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      paintingRef.current = true;
                      const nextColor = event.button === 2
                        ? null
                        : brush !== null && colorId === brush
                          ? null
                          : brush;
                      paintCell(index, nextColor);
                    }}
                    onPointerEnter={() => {
                      if (!paintingRef.current) return;
                      paintCell(index, brush);
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      paintCell(index, null);
                    }}
                    className="landing-peg-cell min-h-0! min-w-0!"
                  >
                    {bead
                      ? (
                          <span
                            className="landing-bead-piece"
                            style={{
                              ["--bead" as string]: bead.hex,
                              ["--delay" as string]: `${(row + col) * 16}ms`,
                            }}
                          />
                        )
                      : (
                          <span
                            className="landing-peg-pin"
                            aria-hidden="true"
                          />
                        )}
                  </button>
                );
              })}
            </div>
            <div className="landing-mono mt-2 flex items-center justify-between px-1 text-[0.64rem] text-muted-foreground">
              <span>左键点拖落豆</span>
              <span>右键快速擦除</span>
            </div>
          </div>

          {/* Live Bead Count Ledger */}
          <div className="flex min-w-0 flex-col justify-between gap-4 rounded-[16px] border border-border bg-background/70 p-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2 border-b border-border/80 pb-2.5">
                <div>
                  <span className="block text-[0.76rem] font-bold text-foreground">
                    实时配豆统计
                  </span>
                  <span className="text-[0.68rem] text-muted-foreground">
                    随每一笔自动重算
                  </span>
                </div>
                <div className="landing-mono text-right">
                  <strong className="text-lg font-extrabold text-foreground">
                    {stats.total}
                  </strong>
                  <span className="ml-1 text-[0.7rem] text-muted-foreground">
                    颗 ·
                    {" "}
                    {stats.entries.length}
                    {" "}
                    色
                  </span>
                </div>
              </div>

              {stats.entries.length > 0
                ? (
                    <ul className="m-0 grid list-none gap-2.5 p-0">
                      {stats.entries.map(({ bead, count }) => {
                        const ratio = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                        return (
                          <li
                            key={bead.id}
                            className="grid gap-1"
                          >
                            <div className="landing-mono flex items-center justify-between text-[0.72rem]">
                              <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                                <span
                                  className="landing-bead-dot"
                                  style={{ ["--bead" as string]: bead.hex }}
                                />
                                {bead.id}
                              </span>
                              <span className="text-muted-foreground">
                                {count}
                                颗 ·
                                {" "}
                                {ratio}
                                %
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.max(6, ratio)}%`,
                                  backgroundColor: bead.hex === "#ffffff" ? "#d4c4c9" : bead.hex,
                                }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )
                : (
                    <p className="m-0 py-8 text-center text-[0.76rem] leading-[1.6] text-muted-foreground">
                      豆板已清空
                      <br />
                      点击上方色豆在左侧画一颗试试
                    </p>
                  )}
            </div>

            {onCreatePattern && (
              <button
                type="button"
                disabled={stats.total === 0}
                onClick={openInWorkbench}
                className="inline-flex h-9 min-h-9! min-w-0! w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-primary/35 bg-accent/65 px-3 text-[0.74rem] font-bold text-accent-foreground transition-colors hover:border-primary hover:bg-accent disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>用这版进入工作台</span>
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-Width Docked Workbench Shortcuts Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-background/55 px-6 py-3.5 sm:px-8">
        <span className="text-[0.72rem] font-bold text-foreground">
          完整工作台快捷键
        </span>
        <div className="landing-mono flex flex-wrap gap-1.5 text-[0.66rem] text-muted-foreground">
          {WORKBENCH_TOOLS.map(([key, label]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5"
            >
              <kbd className="font-extrabold text-foreground">{key}</kbd>
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
