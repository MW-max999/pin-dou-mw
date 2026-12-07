"use client";

import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  FileArchive,
  FileJson,
  FolderInput,
  Grid2X2,
  ImagePlus,
  LoaderCircle,
  Settings,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { TextPatternDialog } from "@/components/text-pattern-form";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MardRibbon } from "@/components/workspace/landing/mard-ribbon";
import { MiniPegboard } from "@/components/workspace/landing/mini-pegboard";
import { SpecimenStage } from "@/components/workspace/landing/specimen-stage";
import {
  authorizeAndSync,
  chooseBackupDirectory,
  forgetBackupDirectory,
  type LocalBackupStatus,
  saveManualBackup,
  syncBackup,
} from "@/lib/local-backup";
import {
  importBackups,
  readBackupProjects,
  saveProject,
} from "@/lib/projects";
import { CARD_PRESETS, type CardPreset, type Pattern, type Project } from "@/lib/types";
import { cn } from "@/lib/utils";

type CreationTab = "image" | "card" | "text" | "emoji";

const CREATION_TABS: ReadonlyArray<{ id: CreationTab; label: string }> = [
  { id: "image", label: "图片转图" },
  { id: "card", label: "标准卡面" },
  { id: "text", label: "像素文字" },
  { id: "emoji", label: "彩色 Emoji" },
];

const HERO_COPY: Record<
  CreationTab,
  {
    line1: string;
    line2Prefix: string;
    line2Accent: string;
    description: string;
  }
> = {
  image: {
    line1: "任何图片，即刻落成",
    line2Prefix: "能照着拼的",
    line2Accent: "拼豆图纸",
    description:
      "自动匹配 MARD 291 真实色号并统计每色颗数，支持逐格精修、一键换色与高清施工图导出。",
  },
  card: {
    line1: "标准银行卡与身份证尺寸",
    line2Prefix: "开板即画的",
    line2Accent: "卡面豆板",
    description:
      "内置 17 × 11 格（约 85.6 × 54 mm）标准比例，创建空白豆板或打开示例图纸直接修改。",
  },
  text: {
    line1: "把喜欢的字与名字",
    line2Prefix: "精准排成",
    line2Accent: "像素图纸",
    description:
      "输入 1–5 个字符，自由切换横竖排版、字号格数与 MARD 291 任意色号，实时预览后开拼。",
  },
  emoji: {
    line1: "选一个喜欢的 Emoji",
    line2Prefix: "自动配好",
    line2Accent: "彩色豆色",
    description:
      "保留设备上的原生 Emoji 轮廓细节，自动收敛为清晰耐看、不超过 12 色的 MARD 配色配方。",
  },
};

const PROCESSING_MODES = [
  {
    id: "edge",
    label: "轮廓增强",
    src: "/help/processing-mode-edge.png",
    note: "保留清晰描边与撞色边界，适合插画、卡通头像和表情包。",
  },
  {
    id: "dominant",
    label: "纯色块",
    src: "/help/processing-mode-dominant.png",
    note: "取每格主色并抑制杂点，适合扁平图形与极简徽章。",
  },
  {
    id: "average",
    label: "自然平均",
    src: "/help/processing-mode-average.png",
    note: "按区域色彩平均过渡，适合真实照片与柔和光影。",
  },
] as const;

const STUDIO_BEADS = ["#ed3b8f", "#ffda45", "#3ebce2", "#65e2a6"] as const;

async function entryFiles(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile)
    return new Promise((resolve, reject) =>
      (entry as FileSystemFileEntry).file(file => resolve([file]), reject));
  const reader = (entry as FileSystemDirectoryEntry).createReader(),
    files: File[] = [];
  while (true) {
    const entries = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject));
    if (!entries.length) return files;
    files.push(...(await Promise.all(entries.map(entryFiles))).flat());
  }
}

async function droppedJsonFiles(data: DataTransfer) {
  const entries = [...data.items]
    .map(item => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry);
  const files = entries.length
    ? (await Promise.all(entries.map(entryFiles))).flat()
    : [...data.files];
  return files.filter(file => file.name.toLowerCase().endsWith(".json"));
}

function RevealBlock({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (
      typeof IntersectionObserver === "undefined"
      || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      queueMicrotask(() => setVisible(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -16px 0px", threshold: 0.02 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? "true" : "false"}
      className={cn("landing-reveal", className)}
    >
      {children}
    </div>
  );
}

function CardPresetSilhouette() {
  return (
    <svg
      viewBox="0 0 68 44"
      className="h-11 w-[68px] shrink-0 rounded-lg border border-border bg-card p-1.5 shadow-2xs"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="64"
        height="40"
        rx="4"
        fill="#fffaf7"
        stroke="#182235"
        strokeWidth="2.5"
      />
      <rect
        x="20"
        y="12"
        width="8"
        height="8"
        rx="1.5"
        fill="#ed3b8f"
      />
      <rect
        x="40"
        y="12"
        width="8"
        height="8"
        rx="1.5"
        fill="#ed3b8f"
      />
      <rect
        x="16"
        y="16"
        width="36"
        height="8"
        rx="1.5"
        fill="#ed3b8f"
      />
      <rect
        x="22"
        y="24"
        width="24"
        height="6"
        rx="1.5"
        fill="#ed3b8f"
      />
      <rect
        x="30"
        y="30"
        width="8"
        height="5"
        rx="1.5"
        fill="#ed3b8f"
      />
    </svg>
  );
}

export function Home({
  backupStatus,
  localBackupSupported,
  projects,
  onBackupStatusChange,
  onCreateCard,
  onCreatePattern,
  onFile,
  onSample,
  onOpen,
  onRefresh,
}: {
  backupStatus: LocalBackupStatus;
  localBackupSupported: boolean;
  projects: Project[];
  onBackupStatusChange: (status: LocalBackupStatus) => void;
  onCreateCard: (preset: CardPreset) => void;
  onCreatePattern: (pattern: Pattern) => void;
  onFile: (file?: File) => void;
  onSample: () => void;
  onOpen: (project: Project) => void;
  onRefresh: () => void;
}) {
  const imageInput = useRef<HTMLInputElement>(null),
    backup = useRef<HTMLInputElement>(null),
    projectFolder = useRef<HTMLInputElement>(null),
    settingsButton = useRef<HTMLButtonElement>(null),
    [creationTab, setCreationTab] = useState<CreationTab>("image"),
    [processingMode, setProcessingMode] = useState<(typeof PROCESSING_MODES)[number]["id"]>("edge"),
    [draggingImage, setDraggingImage] = useState(false),
    [cardSampleBusy, setCardSampleBusy] = useState(false),
    [message, setMessage] = useState(""),
    [settingsOpen, setSettingsOpen] = useState(false),
    [directoryBusy, setDirectoryBusy] = useState(false),
    [backingUp, setBackingUp] = useState(false);

  const onFileRef = useRef(onFile);
  useEffect(() => {
    onFileRef.current = onFile;
  }, [onFile]);

  // Allow pasting an image from clipboard directly on the landing page (Cmd/Ctrl+V)
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (settingsOpen) return;
      const target = event.target as HTMLElement | null;
      if (
        target
        && (target.tagName === "INPUT"
          || target.tagName === "TEXTAREA"
          || target.isContentEditable)
      ) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            onFileRef.current(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [settingsOpen]);

  const backupStatusText
    = backupStatus.state === "not-configured"
      ? "尚未设置本地文件夹"
      : backupStatus.state === "needs-permission"
        ? "需要重新授权后才能继续自动同步"
        : backupStatus.state === "error"
          ? backupStatus.message || "最近一次同步失败"
          : backupStatus.state === "saved" && backupStatus.savedAt
            ? `已于 ${new Date(backupStatus.savedAt).toLocaleTimeString("zh-CN")} 自动同步`
            : "自动同步已开启";

  async function backupAll() {
    setBackingUp(true);
    try {
      setMessage(await saveManualBackup(projects));
    }
    catch (error) {
      setMessage(error instanceof Error ? error.message : "备份失败。");
    }
    finally {
      setBackingUp(false);
      setSettingsOpen(false);
    }
  }

  function openBackupSettings() {
    setSettingsOpen(true);
    if (backupStatus.state === "needs-permission" && !directoryBusy)
      void reauthorizeDirectory();
  }

  async function chooseDirectory() {
    setDirectoryBusy(true);
    try {
      await chooseBackupDirectory();
      onBackupStatusChange(await syncBackup(projects));
      setMessage("本地备份文件夹已设置。");
    }
    catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        onBackupStatusChange({
          state: "error",
          folderName: backupStatus.folderName,
          message: error instanceof Error ? error.message : "无法选择文件夹。",
        });
    }
    finally {
      setDirectoryBusy(false);
    }
  }

  async function reauthorizeDirectory() {
    setDirectoryBusy(true);
    try {
      onBackupStatusChange(await authorizeAndSync(projects));
    }
    finally {
      setDirectoryBusy(false);
    }
  }

  async function forgetDirectory() {
    setDirectoryBusy(true);
    try {
      await forgetBackupDirectory();
      onBackupStatusChange({ state: "not-configured" });
      setMessage("已停止使用本地备份文件夹，已有备份不会删除。");
    }
    catch (error) {
      onBackupStatusChange({
        ...backupStatus,
        state: "error",
        message: error instanceof Error ? error.message : "无法更新文件夹设置。",
      });
    }
    finally {
      setDirectoryBusy(false);
    }
  }

  async function openCardSample() {
    setCardSampleBusy(true);
    try {
      const response = await fetch("/samples/sample-card.pindou.json");
      if (!response.ok) throw new Error();
      const file = new File([await response.blob()], "sample-card.pindou.json", {
        type: "application/json",
      });
      const [sample] = await readBackupProjects(file);
      if (!sample) throw new Error();
      const now = new Date().toISOString();
      const project = {
        ...sample,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        pattern: {
          ...sample.pattern,
          id: crypto.randomUUID(),
          createdAt: now,
        },
      };
      await saveProject(project);
      await onRefresh();
      onOpen(project);
    }
    catch {
      setMessage("示例图纸无法打开，请稍后再试。");
    }
    finally {
      setCardSampleBusy(false);
    }
  }

  async function loadProjects(files: File[]) {
    if (!files.length) {
      setMessage("没有找到可导入的图纸文件。");
      return;
    }
    try {
      const result = await importBackups(files);
      setMessage(
        `已导入 ${result.projects} 个作品${result.skipped ? `，跳过 ${result.skipped} 个无法识别的文件` : ""}，可在顶栏“我的图纸”中打开。`,
      );
      await onRefresh();
    }
    catch (error) {
      setMessage(error instanceof Error ? error.message : "图纸导入失败。");
    }
    finally {
      setSettingsOpen(false);
      if (backup.current) backup.current.value = "";
      if (projectFolder.current) projectFolder.current.value = "";
    }
  }

  async function handleDropData(data: DataTransfer) {
    const files = [...data.files];
    if (files.some(file => file.name.toLowerCase().endsWith(".json"))) {
      const jsonFiles = await droppedJsonFiles(data);
      await loadProjects(jsonFiles);
      return;
    }
    const firstImage = files[0];
    if (firstImage) onFile(firstImage);
  }

  const copy = HERO_COPY[creationTab];
  const activeTabIndex = CREATION_TABS.findIndex(tab => tab.id === creationTab);
  const activeProcessing = PROCESSING_MODES.find(item => item.id === processingMode) ?? PROCESSING_MODES[0];

  return (
    <main className="landing-canvas min-h-[calc(100dvh-60px)]">
      <div className="mx-auto flex w-[min(1220px,calc(100%-32px))] flex-col gap-8 pt-5 pb-14 max-[640px]:w-[calc(100%-20px)] max-[640px]:gap-6 max-[640px]:pt-3 max-[640px]:pb-10">
        {/* Shared hidden inputs */}
        <input
          ref={imageInput}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          onChange={(event) => {
            onFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <input
          ref={backup}
          type="file"
          hidden
          accept=".json,.pindou.json,application/json"
          onChange={event => void loadProjects([...(event.target.files || [])])}
        />
        <input
          ref={projectFolder}
          type="file"
          hidden
          multiple
          {...{ webkitdirectory: "" }}
          onChange={event => void loadProjects(
            [...(event.target.files || [])].filter(file =>
              file.name.toLowerCase().endsWith(".pindou.json")),
          )}
        />

        {message && (
          <div
            className="flex items-center justify-between gap-3 rounded-xl border border-[#e7bd6c] bg-[#fff5dc] px-4 py-2.5 text-[0.78rem] font-medium text-[#674b12]"
            role="status"
          >
            <span>{message}</span>
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() => setMessage("")}
              className="grid size-6 min-h-6! min-w-6! cursor-pointer place-items-center rounded-md text-current opacity-70 transition-opacity hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* ACT 1: Architectural Hero Drafting Sheet */}
        <section
          aria-label="拼豆图纸制图台"
          className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04),0_22px_58px_-30px_rgb(65_37_49/0.16)]"
        >
          {/* Top Architectural Telemetry Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-5 py-2.5 sm:px-7">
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
                PINDOU STUDIO · MARD 291
              </span>
            </div>
            <div className="landing-mono hidden items-center gap-3 text-[0.68rem] text-muted-foreground sm:flex">
              <span>本机离线运算</span>
              <span aria-hidden="true">·</span>
              <span>无需注册</span>
              <span aria-hidden="true">·</span>
              <span>
                支持
                {" "}
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[0.64rem] font-bold text-foreground">
                  ⌘V
                </kbd>
                {" "}
                粘贴图片
              </span>
            </div>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            {/* Left Column: Editorial Headline + 4-Mode Creation Console */}
            <div className="flex min-w-0 flex-col justify-center gap-8 border-b border-border p-6 sm:p-8 lg:border-r lg:border-b-0 lg:p-9">
              <div className="landing-rise">
                <h1 className="m-0 text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.12] font-black tracking-[-0.045em] text-foreground">
                  <span className="block">{copy.line1}</span>
                  <span className="mt-1 block">
                    {copy.line2Prefix}
                    <span className="landing-bead-accent">{copy.line2Accent}</span>
                  </span>
                </h1>
                <p className="mt-4 mb-0 max-w-[46ch] text-[0.92rem] leading-[1.72] text-muted-foreground">
                  {copy.description}
                </p>
              </div>

              {/* Unified 4-Mode Creation Console */}
              <div
                className="landing-rise grid gap-3.5"
                style={{ animationDelay: "90ms" }}
              >
                <div
                  className="landing-mode-bar relative grid grid-cols-4 rounded-xl border border-border bg-muted p-1"
                  role="tablist"
                  aria-label="新建图纸方式"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-[8px] bg-card shadow-[0_1px_3px_rgb(24_34_53/0.09),0_0_0_1px_color-mix(in_srgb,var(--border),transparent_30%)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: `translateX(${activeTabIndex * 100}%)`,
                    }}
                  />
                  {CREATION_TABS.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={creationTab === tab.id}
                      onClick={() => setCreationTab(tab.id)}
                      className={cn(
                        "relative z-10 min-h-9! min-w-0! cursor-pointer rounded-[8px] px-1.5 text-[0.76rem] font-bold whitespace-nowrap transition-colors max-[420px]:text-[0.7rem]",
                        creationTab === tab.id
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {creationTab === "image"
                  ? (
                      <div className="grid gap-2.5">
                        <button
                          type="button"
                          data-dragging={draggingImage}
                          onClick={() => imageInput.current?.click()}
                          onDragEnter={(event) => {
                            event.preventDefault();
                            setDraggingImage(true);
                          }}
                          onDragLeave={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node))
                              setDraggingImage(false);
                          }}
                          onDragOver={(event) => {
                            event.preventDefault();
                            event.dataTransfer.dropEffect = "copy";
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            setDraggingImage(false);
                            void handleDropData(event.dataTransfer);
                          }}
                          className="landing-dropzone group flex min-h-[178px] w-full cursor-pointer flex-col items-center justify-center gap-3 p-5 text-center"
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
                          <span className="grid size-12 place-items-center rounded-2xl border border-border bg-card text-primary shadow-xs transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:border-primary/45 group-data-[dragging=true]:scale-110 group-data-[dragging=true]:bg-primary group-data-[dragging=true]:text-white">
                            <ImagePlus size={22} />
                          </span>
                          <div className="grid gap-1">
                            <strong className="text-[0.98rem] font-extrabold text-foreground">
                              {draggingImage
                                ? "松开即可上传图片"
                                : "拖入图片，或从相册选择"}
                            </strong>
                            <small className="landing-mono text-[0.71rem] text-muted-foreground">
                              JPG · PNG · WebP · HEIC ≤ 10MB · 支持直接粘贴
                            </small>
                          </div>
                        </button>

                        <div className="grid grid-cols-[1.2fr_1fr] gap-2.5 max-[420px]:grid-cols-1">
                          <Button
                            size="lg"
                            className="h-11 font-bold"
                            onClick={() => imageInput.current?.click()}
                          >
                            <ImagePlus size={16} />
                            选择图片开始制图
                          </Button>
                          <Button
                            size="lg"
                            variant="outline"
                            className="group h-11 bg-card font-bold"
                            onClick={onSample}
                          >
                            <span>先看示例</span>
                            <ArrowRight
                              size={15}
                              className="transition-transform duration-200 group-hover:translate-x-0.5"
                            />
                          </Button>
                        </div>
                      </div>
                    )
                  : creationTab === "card"
                    ? (
                        <div className="grid gap-2.5">
                          {CARD_PRESETS.map(preset => (
                            <button
                              key={preset.id}
                              type="button"
                              className="landing-dropzone group flex min-h-[178px] w-full cursor-pointer items-center gap-4 p-5 text-left"
                              onClick={() => onCreateCard(preset)}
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
                              <CardPresetSilhouette />
                              <div className="grid min-w-0 flex-1 gap-1">
                                <span className="landing-mono inline-flex items-center gap-1.5 text-[0.68rem] font-bold text-primary">
                                  <CreditCard size={12} />
                                  ISO / ID-1 标准卡面
                                </span>
                                <strong className="text-[1rem] font-extrabold text-foreground">
                                  {preset.name}
                                </strong>
                                <small className="landing-mono text-[0.73rem] text-muted-foreground">
                                  {preset.description}
                                </small>
                                <span className="mt-1 inline-flex items-center gap-1 text-[0.76rem] font-bold text-primary">
                                  创建空白豆板
                                  <ArrowRight
                                    size={14}
                                    className="transition-transform duration-200 group-hover:translate-x-1"
                                  />
                                </span>
                              </div>
                            </button>
                          ))}
                          <Button
                            size="lg"
                            variant="outline"
                            className="h-11 w-full bg-card font-bold"
                            disabled={cardSampleBusy}
                            onClick={() => void openCardSample()}
                          >
                            {cardSampleBusy
                              ? <LoaderCircle className="spin" />
                              : <Grid2X2 size={16} />}
                            打开爱心卡片示例图纸
                          </Button>
                        </div>
                      )
                    : (
                        <TextPatternDialog
                          key={creationTab}
                          mode={creationTab}
                          variant="studio"
                          onCreate={onCreatePattern}
                        />
                      )}
              </div>
            </div>

            {/* Right Column: Live Interactive Photo -> MARD Bead Optical Scanner */}
            <SpecimenStage />
          </div>
        </section>

        {/* ACT 2: Tactile Interactive Craft Workshop */}
        <RevealBlock>
          <section
            aria-label="交互式拼豆体验与能力预览"
            className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(24_34_53/0.04),0_18px_46px_-28px_rgb(65_37_49/0.12)]"
          >
            <div className="grid lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.88fr)]">
              {/* Left: Playable 11x11 Physical Bead Pegboard */}
              <div className="flex flex-col border-b border-border lg:border-r lg:border-b-0">
                <div className="px-6 pt-6 pb-4 sm:px-8 sm:pt-7">
                  <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                    01 · 亲手试拼
                  </span>
                  <h2 className="mt-1 mb-1.5 text-[1.45rem] font-black tracking-[-0.03em] text-foreground">
                    点按或拖动，感受逐格落豆的真实手感
                  </h2>
                  <p className="m-0 text-[0.84rem] leading-[1.65] text-muted-foreground">
                    进入工作台后可用画笔、油漆桶、整色替换与吸管精修每一颗豆；右侧配豆统计随每一笔实时重算。
                  </p>
                </div>
                <MiniPegboard onCreatePattern={onCreatePattern} />
              </div>

              {/* Right: Two Stacked Architectural Proof Cells */}
              <div className="flex flex-col divide-y divide-border">
                {/* 02: Exportable Numbered Blueprint Specimen */}
                <div className="flex flex-col gap-4 p-6 sm:p-7">
                  <div>
                    <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                      02 · 施工图导出
                    </span>
                    <h3 className="mt-1 mb-1.5 text-[1.12rem] font-black tracking-[-0.025em] text-foreground">
                      带色号坐标与用豆表的施工图
                    </h3>
                    <p className="m-0 text-[0.8rem] leading-[1.6] text-muted-foreground">
                      每格标注真实 MARD 色号，每 5 格加粗定位线，右侧附降序购豆清单，导出高清 PNG 直接照拼。
                    </p>
                  </div>

                  <div className="group relative overflow-hidden rounded-[13px] border border-border bg-background">
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-card">
                      <Image
                        src="/skill/mcd-lulu-pattern.png"
                        alt="带色号和用豆清单的 50×50 MARD 拼豆施工图示例"
                        fill
                        unoptimized
                        sizes="(max-width: 1024px) 92vw, 440px"
                        className="object-contain p-1.5 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.16]"
                      />
                    </div>
                    <div className="landing-mono flex items-center justify-between gap-2 border-t border-border bg-card/95 px-3 py-2 text-[0.68rem] text-muted-foreground">
                      <span className="font-bold text-foreground">50 × 50 实拍施工图</span>
                      <span>18 色 · 1,470 颗 · PNG 导出</span>
                    </div>
                  </div>
                </div>

                {/* 03: Live Local Processing Mode Switcher */}
                <div className="flex flex-1 flex-col gap-4 p-6 sm:p-7">
                  <div>
                    <span className="landing-mono text-[0.72rem] font-bold tracking-[0.1em] text-primary uppercase">
                      03 · 本地算法 + AI 双引擎
                    </span>
                    <h3 className="mt-1 mb-1.5 text-[1.12rem] font-black tracking-[-0.025em] text-foreground">
                      原图本地直出，或 AI 先理清轮廓
                    </h3>
                    <p className="m-0 text-[0.8rem] leading-[1.6] text-muted-foreground">
                      切换下方采样模式，直观查看同一张原图的不同像素化策略：
                    </p>
                  </div>

                  <div className="grid items-center gap-4 rounded-[14px] border border-border bg-background/65 p-3.5 sm:grid-cols-[128px_minmax(0,1fr)]">
                    <div className="relative mx-auto aspect-square w-[128px] overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
                      <Image
                        key={activeProcessing.id}
                        src={activeProcessing.src}
                        alt={`${activeProcessing.label}采样效果`}
                        fill
                        unoptimized
                        sizes="128px"
                        className="landing-pixelated scale-[1.015] object-cover"
                      />
                    </div>
                    <div className="grid gap-2.5">
                      <div
                        className="flex flex-wrap gap-1.5"
                        role="tablist"
                        aria-label="像素采样模式对比"
                      >
                        {PROCESSING_MODES.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={processingMode === item.id}
                            onClick={() => setProcessingMode(item.id)}
                            className={cn(
                              "min-h-7! min-w-0! cursor-pointer rounded-lg border px-2.5 py-1 text-[0.72rem] font-bold transition-colors",
                              processingMode === item.id
                                ? "border-primary bg-accent text-accent-foreground"
                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                      <p className="m-0 text-[0.76rem] leading-[1.6] text-muted-foreground">
                        {activeProcessing.note}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </RevealBlock>

        {/* ACT 3: Kinetic MARD 291 Color Specimen Ribbon & Technical Specs */}
        <RevealBlock>
          <MardRibbon />
        </RevealBlock>

        {/* ACT 4: Clean Final Studio CTA & Quiet Utility Footer (No Project Showcase) */}
        <RevealBlock>
          <section className="flex flex-col items-start justify-between gap-5 rounded-[20px] border border-border bg-card px-6 py-7 shadow-[0_1px_2px_rgb(24_34_53/0.04)] sm:flex-row sm:items-center sm:px-9 sm:py-8">
            <div className="grid gap-1.5">
              <span className="landing-mono text-[0.7rem] font-bold tracking-[0.1em] text-primary uppercase">
                READY TO CRAFT
              </span>
              <h2 className="m-0 text-[1.4rem] font-black tracking-[-0.03em] text-foreground sm:text-[1.6rem]">
                选一张图，几秒钟拿到你的拼豆施工图
              </h2>
              <p className="m-0 text-[0.84rem] text-muted-foreground">
                图片、卡面、像素文字与彩色 Emoji 全部免费使用，历史图纸随时在顶栏切换。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                className="h-11 font-bold"
                onClick={() => imageInput.current?.click()}
              >
                <ImagePlus size={16} />
                上传图片
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 bg-card font-bold"
                onClick={onSample}
              >
                体验示例图纸
              </Button>
            </div>
          </section>

          <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-5 text-[0.76rem] text-muted-foreground">
            <div className="flex items-center gap-2">
              <span
                className="landing-bead-dot size-2.5!"
                style={{ ["--bead" as string]: "#ed3b8f" }}
                aria-hidden="true"
              />
              <span>拼豆图纸生成器 · 作品仅保存在当前浏览器设备</span>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/skill"
                className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Sparkles size={13} />
                Skill 指南
              </Link>
              <Link
                href="/help"
                className="font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                使用帮助
              </Link>
              <span
                className="h-3.5 w-px bg-border"
                aria-hidden="true"
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex min-h-8! min-w-0! cursor-pointer items-center gap-1 rounded-md px-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Upload size={13} />
                    导入图纸
                    <ChevronDown size={13} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="top-auto bottom-[calc(100%+8px)] min-w-40">
                  <DropdownMenuItem onClick={() => backup.current?.click()}>
                    <FileJson />
                    导入 JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => projectFolder.current?.click()}>
                    <FolderInput />
                    导入文件夹
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <button
                ref={settingsButton}
                type="button"
                data-backup-settings
                onClick={openBackupSettings}
                className="inline-flex min-h-8! min-w-0! cursor-pointer items-center gap-1 rounded-md px-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Settings size={13} />
                备份设置
              </button>
            </div>
          </footer>
        </RevealBlock>
      </div>

      {/* Backup & Restore Settings Dialog */}
      <AlertDialog
        open={settingsOpen}
        onOpenChange={open => !directoryBusy && setSettingsOpen(open)}
      >
        <AlertDialogContent
          className="max-w-md!"
          finalFocus={settingsButton}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>备份设置</AlertDialogTitle>
            <AlertDialogDescription>
              下载、恢复备份，或设置自动同步文件夹。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={() => backup.current?.click()}
            >
              <Upload />
              恢复备份
            </Button>
            <Button
              variant="outline"
              disabled={!projects.length || backingUp}
              onClick={() => void backupAll()}
            >
              {backingUp
                ? <LoaderCircle className="spin" />
                : <FileArchive />}
              备份全部
            </Button>
          </div>
          {localBackupSupported
            ? (
                <>
                  <div
                    className="rounded-xl border border-border bg-muted/55 p-3.5"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    <strong className="block text-sm">
                      {backupStatus.folderName || "未选择文件夹"}
                    </strong>
                    <small className="mt-1 block leading-relaxed text-muted-foreground">
                      {backupStatusText}
                    </small>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    {backupStatus.folderName && (
                      <Button
                        variant="ghost"
                        disabled={directoryBusy}
                        onClick={() => void forgetDirectory()}
                      >
                        停止使用
                      </Button>
                    )}
                    {backupStatus.state === "needs-permission" && (
                      <Button
                        variant="outline"
                        disabled={directoryBusy}
                        onClick={() => void reauthorizeDirectory()}
                      >
                        重新授权
                      </Button>
                    )}
                    <Button
                      disabled={directoryBusy}
                      onClick={() => void chooseDirectory()}
                    >
                      {directoryBusy && <LoaderCircle className="spin" />}
                      {backupStatus.folderName ? "更换文件夹" : "选择文件夹"}
                    </Button>
                  </div>
                </>
              )
            : (
                <p className="m-0 rounded-xl bg-muted/55 p-3.5 text-sm leading-relaxed text-muted-foreground">
                  当前浏览器不支持本地文件夹备份，仍可下载和恢复备份。
                </p>
              )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={directoryBusy}>关闭</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
