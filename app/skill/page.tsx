import type { Metadata } from "next";
import {
  ArrowDown,
  ArrowRight,
  Check,
  FileJson,
  ImageIcon,
  Layers,
  Terminal,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { NewProjectTrigger } from "@/components/new-project-dialog";
import { buttonVariants } from "@/components/ui/button";
import { beadById } from "@/lib/beads";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

export const metadata: Metadata = {
  title: "Skill 使用指南",
  description:
    "安装 image-to-pindou Skill，通过对话把图片转换成可制作的 MARD 拼豆图纸。",
};

const installCommand
  = "npx skills add kuizuo/pin-dou --skill image-to-pindou -g -y";
const examplePrompt
  = "使用 $image-to-pindou，把这张图片做成 50×50 的拼豆图纸，移除背景，最多使用 18 种颜色。";

const STUDIO_BEADS = ["#ed3b8f", "#ffda45", "#3ebce2", "#65e2a6"] as const;

const DEMO_SWATCHES = [
  { id: "P5", count: 280 },
  { id: "F11", count: 193 },
  { id: "A8", count: 189 },
  { id: "R3", count: 183 },
  { id: "R22", count: 141 },
  { id: "B29", count: 58 },
] as const;

const OUTPUT_FILES = [
  { name: "mcd-lulu-preview.png", meta: "50×50 像素预览" },
  { name: "mcd-lulu-pattern.png", meta: "带色号网格施工图" },
  { name: "beads-shopping-list.md", meta: "18 色 · 1,470 颗清单" },
  { name: "mcd-lulu.pindou.json", meta: "可导入网页逐格精修" },
] as const;

export default function SkillPage() {
  return (
    <div className="landing-canvas min-h-dvh text-foreground">
      <AppHeader />
      <main className="mx-auto flex w-[min(1120px,calc(100%-32px))] flex-col gap-7 py-7 pb-14 max-[640px]:w-[calc(100%-20px)] max-[640px]:gap-5 max-[640px]:py-4">
        {/* Act 1: Studio Hero Sheet */}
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
                AGENT SKILL · IMAGE-TO-PINDOU
              </span>
            </div>
            <span className="landing-mono text-[0.68rem] text-muted-foreground">
              对话生图 · 自动出施工图与 .pindou.json
            </span>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
            <div className="landing-rise flex flex-col justify-center gap-6 border-b border-border p-6 sm:p-9 lg:border-r lg:border-b-0">
              <div>
                <span className="landing-mono inline-block text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                  CLI &amp; AGENT WORKFLOW
                </span>
                <h1 className="mt-2 mb-0 text-[clamp(2rem,3.6vw,3rem)] leading-[1.1] font-black tracking-[-0.04em] text-foreground">
                  image-to-pindou
                </h1>
                <p className="mt-3.5 mb-0 max-w-[46ch] text-[0.94rem] leading-[1.72] text-muted-foreground">
                  安装后，在 AI 编程或对话工具里发送一张图片和一句要求，即可自动生成拼豆像素预览、带色号施工图、购豆清单与可继续精修的
                  {" "}
                  <code className="landing-mono rounded bg-muted px-1.5 py-0.5 text-[0.82rem] font-semibold text-foreground">
                    .pindou.json
                  </code>
                  {" "}
                  作品文件。
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="#install"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-11 font-bold",
                  )}
                >
                  <Terminal size={16} />
                  一行命令安装
                </a>
                <a
                  href="#demo"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 bg-card font-bold",
                  )}
                >
                  查看真实成品
                  <ArrowDown size={15} />
                </a>
              </div>
            </div>

            {/* Right: Dialogue & Deliverables Preview */}
            <div className="landing-peg-mat flex items-center justify-center bg-[color-mix(in_srgb,var(--muted),var(--background)_45%)] p-5 sm:p-7">
              <div className="w-full max-w-[440px] overflow-hidden rounded-[15px] border border-workbench-border/70 bg-workbench text-workbench-foreground shadow-[0_20px_48px_-18px_rgb(18_24_38/0.4)]">
                <div className="flex items-center justify-between border-b border-workbench-border/50 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#ed3b8f]" />
                    <span className="size-2.5 rounded-full bg-[#ffda45]" />
                    <span className="size-2.5 rounded-full bg-[#65e2a6]" />
                  </div>
                  <span className="landing-mono text-[0.66rem] text-workbench-muted">
                    $image-to-pindou
                  </span>
                </div>

                <div className="grid gap-3.5 p-4">
                  <div className="flex items-center gap-3 rounded-xl border border-workbench-border/50 bg-workbench-raised p-2.5">
                    <Image
                      src="/samples/mcd-lulu.png"
                      alt="对话附带的示例图片"
                      width={44}
                      height={44}
                      unoptimized
                      className="size-11 shrink-0 rounded-lg bg-white object-cover"
                    />
                    <p className="m-0 text-[0.76rem] leading-[1.5] text-workbench-foreground">
                      做成 50×50 拼豆图纸，移除背景，最多 18 色。
                    </p>
                  </div>

                  <div className="grid gap-1.5">
                    <span className="landing-mono text-[0.64rem] font-bold tracking-wider text-workbench-muted uppercase">
                      自动交付产物
                    </span>
                    {OUTPUT_FILES.map(file => (
                      <div
                        key={file.name}
                        className="flex items-center justify-between gap-2 rounded-lg border border-workbench-border/40 bg-workbench-control/55 px-2.5 py-1.5 text-[0.72rem]"
                      >
                        <span className="landing-mono inline-flex min-w-0 items-center gap-1.5 truncate font-semibold text-workbench-foreground">
                          <Check
                            size={13}
                            className="shrink-0 text-success"
                          />
                          <span className="truncate">{file.name}</span>
                        </span>
                        <span className="shrink-0 text-[0.66rem] text-workbench-muted">
                          {file.meta}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Act 2: Side-by-Side 01 Install & 02 Prompt Usage */}
        <section
          id="install"
          aria-labelledby="install-title"
          className="scroll-mt-20 overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04)]"
        >
          <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* 01 Install */}
            <div className="flex flex-col gap-4 p-6 sm:p-7">
              <div>
                <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                  01 · 安装
                </span>
                <h2
                  id="install-title"
                  className="mt-1 mb-1.5 text-[1.3rem] font-black tracking-[-0.025em]"
                >
                  在终端运行一行命令
                </h2>
                <p className="m-0 text-[0.82rem] leading-[1.6] text-muted-foreground">
                  这是可选的命令行能力，不影响网页端拼豆工作台的独立使用。
                </p>
              </div>

              <div className="overflow-hidden rounded-[13px] border border-workbench-border bg-workbench text-workbench-foreground">
                <div className="flex min-h-11 items-center justify-between gap-3 border-b border-workbench-border/70 px-3.5">
                  <span className="landing-mono text-[0.7rem] font-bold text-workbench-muted">
                    SHELL · 安装命令
                  </span>
                  <CopyButton
                    value={installCommand}
                    label="复制命令"
                  />
                </div>
                <pre className="landing-mono m-0 overflow-x-auto p-4 text-[0.82rem] leading-[1.7] text-workbench-foreground">
                  <code>{installCommand}</code>
                </pre>
              </div>

              <div className="flex flex-wrap gap-2 text-[0.72rem] text-muted-foreground">
                <span className="rounded-lg border border-border bg-background px-2.5 py-1">
                  支持全局安装（
                  <code className="landing-mono font-bold text-foreground">-g</code>
                  ）
                </span>
                <span className="rounded-lg border border-border bg-background px-2.5 py-1">
                  本地脚本处理，不依赖付费接口
                </span>
              </div>
            </div>

            {/* 02 Usage */}
            <div className="flex flex-col gap-4 p-6 sm:p-7">
              <div>
                <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                  02 · 对话调用
                </span>
                <h2 className="mt-1 mb-1.5 text-[1.3rem] font-black tracking-[-0.025em]">
                  发图并粘贴一句要求
                </h2>
                <p className="m-0 text-[0.82rem] leading-[1.6] text-muted-foreground">
                  按需修改格数、去背景和颜色上限；需要微调时，把生成的
                  {" "}
                  <code className="landing-mono rounded bg-muted px-1 py-0.5 text-[0.76rem] font-semibold text-foreground">
                    .pindou.json
                  </code>
                  {" "}
                  拖入首页即可在工作台继续逐格精修。
                </p>
              </div>

              <div className="overflow-hidden rounded-[13px] border border-border bg-background/75">
                <div className="flex min-h-11 items-center justify-between gap-3 border-b border-border bg-card px-3.5">
                  <span className="landing-mono text-[0.7rem] font-bold text-muted-foreground">
                    PROMPT · 调用示例
                  </span>
                  <CopyButton
                    value={examplePrompt}
                    label="复制示例"
                    variant="outline"
                  />
                </div>
                <pre className="m-0 whitespace-pre-wrap p-4 text-[0.84rem] leading-[1.72] font-medium text-foreground">
                  <code>{examplePrompt}</code>
                </pre>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[0.7rem] text-muted-foreground max-[420px]:grid-cols-1">
                <span className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
                  <Layers
                    size={13}
                    className="text-primary"
                  />
                  可指定任意格数
                </span>
                <span className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
                  <ImageIcon
                    size={13}
                    className="text-primary"
                  />
                  支持移除纯色背景
                </span>
                <span className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
                  <FileJson
                    size={13}
                    className="text-primary"
                  />
                  导出工程 JSON
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Act 3: Real Demo Specimen Showcase */}
        <section
          id="demo"
          aria-labelledby="demo-title"
          className="scroll-mt-20 overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04)]"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-6 py-5 sm:px-7">
            <div>
              <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                03 · 真实成品演示
              </span>
              <h2
                id="demo-title"
                className="mt-1 mb-0 text-[1.4rem] font-black tracking-[-0.03em]"
              >
                从 3D 原图到 50 × 50 实拍施工图
              </h2>
            </div>
            <span className="landing-mono rounded-lg border border-border bg-background px-3 py-1.5 text-[0.74rem] font-bold text-foreground">
              50 × 50 格 · 18 色 · 1,470 颗
            </span>
          </div>

          <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <figure className="m-0 flex flex-col gap-3 p-5 sm:p-6">
              <div className="flex items-center justify-between text-[0.76rem]">
                <figcaption className="font-extrabold text-foreground">
                  01 原始图片
                </figcaption>
                <span className="landing-mono text-[0.68rem] text-muted-foreground">
                  INPUT · mcd-lulu.png
                </span>
              </div>
              <div className="landing-peg-mat grid aspect-square place-items-center overflow-hidden rounded-[14px] border border-border bg-background p-4">
                <Image
                  src="/samples/mcd-lulu.png"
                  alt="转换前的水豚噜噜原图"
                  width={1024}
                  height={1024}
                  unoptimized
                  className="size-full rounded-lg object-contain"
                  sizes="(min-width: 1120px) 490px, (min-width: 640px) 46vw, 92vw"
                />
              </div>
            </figure>

            <figure className="m-0 flex flex-col gap-3 p-5 sm:p-6">
              <div className="flex items-center justify-between text-[0.76rem]">
                <figcaption className="font-extrabold text-foreground">
                  02 拼豆像素预览
                </figcaption>
                <span className="landing-mono text-[0.68rem] text-muted-foreground">
                  OUTPUT · MARD 291
                </span>
              </div>
              <div className="landing-peg-mat grid aspect-square place-items-center overflow-hidden rounded-[14px] border border-border bg-background p-4">
                <Image
                  src="/skill/mcd-lulu-preview.png"
                  alt="水豚噜噜转换后的 50 乘 50 拼豆预览"
                  width={1200}
                  height={1200}
                  unoptimized
                  className="landing-pixelated size-full object-contain"
                  sizes="(min-width: 1120px) 490px, (min-width: 640px) 46vw, 92vw"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_SWATCHES.map((swatch) => {
                  const bead = beadById(swatch.id);
                  return (
                    <span
                      key={swatch.id}
                      className="landing-mono inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[0.68rem]"
                    >
                      <span
                        className="landing-bead-dot size-3!"
                        style={{ ["--bead" as string]: bead.hex }}
                        aria-hidden="true"
                      />
                      <strong className="text-foreground">{bead.id}</strong>
                      <span className="text-muted-foreground">
                        ×
                        {swatch.count}
                      </span>
                    </span>
                  );
                })}
              </div>
            </figure>
          </div>

          <figure className="m-0 border-t border-border bg-background/55 p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[0.78rem]">
              <figcaption className="font-extrabold text-foreground">
                03 完整带网格与 MARD 色号施工图
              </figcaption>
              <span className="landing-mono text-[0.68rem] text-muted-foreground">
                1492 × 1232 PNG · 含坐标刻度与降序购豆表
              </span>
            </div>
            <div className="overflow-hidden rounded-[14px] border border-border bg-white p-2 shadow-[0_10px_30px_-20px_rgb(24_34_53/0.2)]">
              <Image
                src="/skill/mcd-lulu-pattern.png"
                alt="带网格、MARD 色号和用豆数量的水豚噜噜完整拼豆图纸"
                width={1492}
                height={1232}
                unoptimized
                className="h-auto w-full rounded-lg"
                sizes="(min-width: 1120px) 1056px, calc(100vw - 48px)"
              />
            </div>
          </figure>
        </section>

        {/* Act 4: Continue Polishing in Web Workbench */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-[20px] border border-border bg-card px-6 py-7 shadow-[0_1px_2px_rgb(24_34_53/0.04)] sm:flex-row sm:items-center sm:px-8">
          <div className="grid gap-1.5">
            <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
              04 · 网页继续精修
            </span>
            <h2 className="m-0 text-[1.35rem] font-black tracking-[-0.025em]">
              想要逐格微调、换色或对比原图？
            </h2>
            <p className="m-0 text-[0.84rem] text-muted-foreground">
              直接上传图片进入网页工作台，或把 Skill 导出的 .pindou.json 拖入首页打开。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <NewProjectTrigger
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 font-bold",
              )}
            >
              上传图片并精修
              <ArrowRight size={16} />
            </NewProjectTrigger>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 bg-card font-bold",
              )}
            >
              返回首页
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
