import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  Download,
  ImagePlus,
  Keyboard,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { beadById } from "@/lib/beads";
import { cn } from "@/lib/utils";
import { HelpModeComparison } from "./mode-comparison";

export const metadata: Metadata = { title: "使用帮助" };

const STUDIO_BEADS = ["#ed3b8f", "#ffda45", "#3ebce2", "#65e2a6"] as const;

const CAT_SWATCHES = ["E19", "C12", "A20", "R16", "E5"] as const;

const STEPS = [
  {
    index: "01",
    Icon: ImagePlus,
    title: "上传或粘贴图片",
    body: "支持拖拽、相册选择与 ⌘V 粘贴 JPG、PNG、WebP、HEIC（≤10MB），也可直接建卡面、文字或 Emoji 图纸。",
  },
  {
    index: "02",
    Icon: SlidersHorizontal,
    title: "裁切并调整参数",
    body: "先自由或按比例裁切主体；进入工作台后可实时调节格数、颜色上限、色库规模、颜色合并度与采样模式。",
  },
  {
    index: "03",
    Icon: Palette,
    title: "逐格精修与换色",
    body: "内置抓手、画笔、橡皮、油漆桶、整色替换和吸管，左侧支持一键整色替换与缺色排除自动顺延。",
  },
  {
    index: "04",
    Icon: Download,
    title: "导出施工图开拼",
    body: "查看每色颗数、一键复制配豆清单，并导出带坐标刻度与色号标注的高清施工 PNG 或分享图纸。",
  },
] as const;

const SHORTCUTS = [
  ["1", "抓手平移"],
  ["2", "画笔落豆"],
  ["3", "橡皮擦除"],
  ["4", "区域填充"],
  ["5", "整色替换"],
  ["6 / I", "吸管取色"],
  ["G", "开关网格"],
  ["C", "开关色号"],
  ["Space", "临时抓手"],
  ["0", "适应画布"],
  ["⌘Z", "撤销操作"],
  ["⇧⌘Z", "重做操作"],
] as const;

const QUESTIONS = [
  [
    "没有 AI 密钥也能用吗？",
    "完全可以。默认本地算法无需联网与密钥即可直接出图；如果希望 AI 先优化主体和像素轮廓，默认可用免费的 Cloudflare AI，也可在配置中填入自己的 Gemini 或 OpenAI API Key。",
  ],
  [
    "图片和 API Key 会上传或保存吗？",
    "使用本地模式时，图片全程留在你的浏览器中处理；开启 AI 处理时，仅裁切后的图片用于当次请求。Gemini 与 OpenAI 密钥只保存在当前浏览器本地，不会写入作品或备份文件。",
  ],
  [
    "支持哪些拼豆品牌和色号？",
    "专注支持 MARD 完整 291 色（含实色、珠光、透明、夜光、荧光系列），支持在高级设置中按常用套盒规模筛选，也可随时排除缺货色号自动顺延相近色。",
  ],
  [
    "作品保存在哪里？怎么换设备？",
    "原图、设置与当前图纸自动保存在当前浏览器的 IndexedDB 中，可从顶栏“我的图纸”快速切换。在首页页脚的“备份设置”中可以一键导出/恢复备份，或绑定本地文件夹自动同步。",
  ],
  [
    "豆板格数和颜色数量该怎么选？",
    "默认 65 格、最多 12 色、MARD 221 常用色库，兼顾细节和拼豆工作量。首次生成后可以在右侧参数面板随时改格数、颜色数和合并程度，系统会自动重排预览。",
  ],
] as const;

export default function HelpPage() {
  return (
    <div className="landing-canvas min-h-dvh text-foreground">
      <AppHeader />
      <main className="mx-auto flex w-[min(1120px,calc(100%-32px))] flex-col gap-7 py-7 pb-14 max-[640px]:w-[calc(100%-20px)] max-[640px]:gap-5 max-[640px]:py-4">
        {/* Act 1: Studio Guide Hero Sheet */}
        <section className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04),0_20px_52px_-28px_rgb(65_37_49/0.14)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-2.5 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span
                className="flex items-center gap-1"
                aria-hidden="true"
              >
                {STUDIO_BEADS.map((hex, index) => (
                  <span
                    key={hex}
                    className="landing-bead-dot landing-pulse-bead size-2.5!"
                    style={{
                      ["--bead" as string]: hex,
                      animationDelay: `${index * 240}ms`,
                    }}
                  />
                ))}
              </span>
              <span className="landing-mono text-[0.7rem] font-bold tracking-[0.09em] text-foreground uppercase">
                USER GUIDE · 使用手册
              </span>
            </div>
            <span className="landing-mono text-[0.68rem] text-muted-foreground">
              本地优先 · MARD 291 色 · 快捷键参考
            </span>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)]">
            <div className="landing-rise flex flex-col justify-center gap-6 border-b border-border p-6 sm:p-9 lg:border-r lg:border-b-0">
              <div>
                <span className="landing-mono inline-block text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                  FROM PHOTO TO PEGBOARD
                </span>
                <h1 className="mt-2 mb-0 text-[clamp(1.9rem,3.4vw,2.85rem)] leading-[1.14] font-black tracking-[-0.04em] text-foreground">
                  从一张图片，到真正
                  <span className="landing-bead-accent">能开拼的图纸</span>
                </h1>
                <p className="mt-3.5 mb-0 max-w-[44ch] text-[0.92rem] leading-[1.72] text-muted-foreground">
                  本地处理默认使用原图且不上传；AI
                  处理会先优化主体轮廓与配色。两种方式都会精简零碎颜色并精准匹配
                  MARD 291 真实色号。
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-11 font-bold",
                  )}
                >
                  打开拼豆工作台
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/skill"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 bg-card font-bold",
                  )}
                >
                  <Sparkles size={15} />
                  查看 Skill 指南
                </Link>
              </div>
            </div>

            {/* Right: Crisp Before -> After Specimen */}
            <div className="landing-peg-mat flex flex-col justify-center gap-4 bg-[color-mix(in_srgb,var(--muted),var(--background)_45%)] p-5 sm:p-7">
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <figure className="m-0 flex flex-col gap-2 rounded-[14px] border border-border bg-card p-3 shadow-2xs">
                  <div className="flex items-center justify-between text-[0.68rem]">
                    <span className="font-bold text-foreground">示例原图</span>
                    <span className="landing-mono text-muted-foreground">SVG</span>
                  </div>
                  <div className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-background p-2">
                    <Image
                      src="/samples/sample-cat.svg"
                      alt="粉色背景的猫咪原图示例"
                      width={208}
                      height={208}
                      unoptimized
                      className="size-full object-contain"
                    />
                  </div>
                </figure>

                <div className="grid place-items-center text-primary">
                  <span className="grid size-8 place-items-center rounded-full border border-border bg-card shadow-xs">
                    <ArrowRight
                      size={15}
                      className="rotate-90 sm:rotate-0"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="sr-only">转换为</span>
                </div>

                <figure className="m-0 flex flex-col gap-2 rounded-[14px] border border-primary/35 bg-card p-3 shadow-2xs">
                  <div className="flex items-center justify-between text-[0.68rem]">
                    <span className="font-bold text-primary">实测图纸</span>
                    <span className="landing-mono text-muted-foreground">65×65</span>
                  </div>
                  <div className="grid aspect-square place-items-center overflow-hidden rounded-lg border border-border/70 bg-white">
                    <Image
                      src="/help/sample-cat-pattern.png"
                      alt="猫咪示例经过本地处理后生成的 65 乘 65 格拼豆图纸"
                      width={208}
                      height={208}
                      unoptimized
                      className="landing-pixelated size-full object-contain"
                    />
                  </div>
                </figure>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/90 px-3.5 py-2 text-[0.7rem]">
                <span className="font-bold text-foreground">自动匹配真实色号</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CAT_SWATCHES.map((id) => {
                    const bead = beadById(id);
                    return (
                      <span
                        key={id}
                        className="landing-mono inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[0.66rem] font-bold text-foreground"
                      >
                        <span
                          className="landing-bead-dot size-2.5!"
                          style={{ ["--bead" as string]: bead.hex }}
                          aria-hidden="true"
                        />
                        {id}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Act 2: Unified 4-Step Workflow Ruled Sheet */}
        <section
          aria-labelledby="quick-start"
          className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04)]"
        >
          <div className="border-b border-border px-6 py-4 sm:px-7">
            <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
              WORKFLOW · 完整步骤
            </span>
            <h2
              id="quick-start"
              className="mt-1 mb-0 text-[1.35rem] font-black tracking-[-0.025em]"
            >
              四步完成一张可开拼的图纸
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ Icon, body, index, title }, idx) => (
              <article
                key={title}
                className={cn(
                  "flex flex-col gap-3 p-5 sm:p-6",
                  idx > 0 && "border-t border-border sm:border-t-0",
                  idx % 2 === 1 && "sm:border-l sm:border-border",
                  idx >= 2 && "sm:border-t sm:border-border lg:border-t-0",
                  idx > 0 && "lg:border-l lg:border-border",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-accent/65 text-primary">
                    <Icon size={17} />
                  </span>
                  <span className="landing-mono text-[0.72rem] font-extrabold text-muted-foreground">
                    {index}
                  </span>
                </div>
                <h3 className="m-0 text-[0.96rem] font-extrabold text-foreground">
                  {title}
                </h3>
                <p className="m-0 text-[0.78rem] leading-[1.65] text-muted-foreground">
                  {body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Act 3: Processing Modes Visual Guide + Shortcuts & Craft Principles */}
        <section className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04)]">
          <div className="grid divide-y divide-border lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:divide-x lg:divide-y-0">
            {/* Left: Interactive 3-Mode Comparison */}
            <div className="flex flex-col gap-4 p-6 sm:p-7">
              <div>
                <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
                  PROCESSING MODES · 采样策略
                </span>
                <h2 className="mt-1 mb-1 text-[1.28rem] font-black tracking-[-0.025em]">
                  三种处理模式怎么选？
                </h2>
                <p className="m-0 text-[0.8rem] leading-[1.6] text-muted-foreground">
                  生成后可随时在工作台右侧无损切换，点击下方标签对比实际出图差异：
                </p>
              </div>
              <HelpModeComparison />
            </div>

            {/* Right: Shortcuts + Local-First & MARD Guarantees */}
            <div className="flex flex-col divide-y divide-border">
              <div className="flex flex-col gap-3.5 p-6 sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
                      SHORTCUTS · 工作台快捷键
                    </span>
                    <h2 className="mt-1 mb-0 text-[1.2rem] font-black tracking-[-0.025em]">
                      单手高效逐格精修
                    </h2>
                  </div>
                  <Keyboard
                    size={18}
                    className="text-muted-foreground"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {SHORTCUTS.map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/75 px-2.5 py-1.5 text-[0.72rem]"
                    >
                      <span className="text-muted-foreground">{label}</span>
                      <kbd className="landing-mono rounded border border-border bg-card px-1.5 py-0.5 text-[0.66rem] font-extrabold text-foreground">
                        {key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid flex-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <article className="flex flex-col gap-2 p-5 sm:p-6">
                  <span className="inline-flex items-center gap-1.5 text-[0.8rem] font-extrabold text-foreground">
                    <ShieldCheck
                      size={16}
                      className="text-success"
                    />
                    本地优先存储
                  </span>
                  <p className="m-0 text-[0.76rem] leading-[1.6] text-muted-foreground">
                    不开启 AI 时，上传、像素化、精修与导出全部在本机浏览器完成，作品自动存入当前设备。
                  </p>
                </article>
                <article className="flex flex-col gap-2 p-5 sm:p-6">
                  <span className="inline-flex items-center gap-1.5 text-[0.8rem] font-extrabold text-foreground">
                    <Palette
                      size={16}
                      className="text-primary"
                    />
                    MARD 291 规则
                  </span>
                  <ul className="m-0 grid list-none gap-1.5 p-0 text-[0.75rem] text-muted-foreground">
                    <li className="flex items-center gap-1.5">
                      <Check
                        size={13}
                        className="shrink-0 text-success"
                      />
                      只输出有效 MARD 色号
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check
                        size={13}
                        className="shrink-0 text-success"
                      />
                      白色豆与空白格严格区分
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check
                        size={13}
                        className="shrink-0 text-success"
                      />
                      自动合并低用量零碎杂色
                    </li>
                  </ul>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* Act 4: Clean Ruled FAQ Sheet */}
        <section
          aria-labelledby="faq"
          className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04)]"
        >
          <div className="border-b border-border px-6 py-4 sm:px-7">
            <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
              FAQ · 常见问题
            </span>
            <h2
              id="faq"
              className="mt-1 mb-0 text-[1.35rem] font-black tracking-[-0.025em]"
            >
              关于密钥、色库与作品保存
            </h2>
          </div>
          <Accordion className="divide-y divide-border">
            {QUESTIONS.map(([question, answer], index) => (
              <AccordionItem
                key={question}
                value={`faq-${index}`}
                className="border-0"
              >
                <AccordionTrigger className="min-h-14 items-center px-6 py-3.5 text-[0.92rem] font-bold hover:bg-muted/35 hover:no-underline sm:px-7">
                  {question}
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-5 text-[0.84rem] leading-[1.7] text-muted-foreground sm:px-7">
                  {answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
    </div>
  );
}
