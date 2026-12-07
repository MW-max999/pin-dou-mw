/* eslint-disable @next/next/no-img-element -- local Blob/data URL previews cannot use the Next image optimizer */

import {
  ArrowLeft,
  Check,
  CircleAlert,
  Crop,
  FlipHorizontal,
  FlipVertical,
  ImageIcon,
  ImagePlus,
  LoaderCircle,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  Sparkles,
  WandSparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type PercentCrop,
} from "react-image-crop";
import type {
  AiProvider,
  AiRequest,
  AiStyleCandidate,
  AiStyleFailure,
} from "@/lib/ai";
import type {
  AiStyle,
  GenerationSettings,
  SourceTransform,
} from "@/lib/types";
import { AiSettingsDialog } from "@/components/ai-settings-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AI_PROVIDER_NAMES } from "@/lib/ai";
import { fitPreviewSize, renderSourcePreview } from "@/lib/pattern";
import { DEFAULT_TRANSFORM } from "@/lib/types";
import { cn } from "@/lib/utils";

export type Draft = {
  file: File;
  dataUrl: string;
  transform: SourceTransform;
  settings: GenerationSettings;
};

const AI_TARGET_SIZES = [36, 52, 64, 80] as const;

const ASPECT_OPTIONS: ReadonlyArray<{
  label: string;
  ariaLabel: string;
  value: number | undefined;
}> = [
  { label: "自由", ariaLabel: "自由比例裁切", value: undefined },
  { label: "1:1", ariaLabel: "1:1 裁切", value: 1 },
  { label: "3:4", ariaLabel: "3:4 裁切", value: 3 / 4 },
  { label: "4:3", ariaLabel: "4:3 裁切", value: 4 / 3 },
];

function CropPreview({
  aspect,
  draft,
  onDimensions,
  onReplaceFile,
  setDraft,
}: {
  aspect?: number;
  draft: Draft;
  onDimensions?: (size: { width: number; height: number }) => void;
  onReplaceFile: (file?: File) => void;
  setDraft: (draft: Draft) => void;
}) {
  const { transform } = draft,
    orientation = `${transform.rotation}:${transform.flipX}:${transform.flipY}`,
    area = useRef<HTMLDivElement>(null),
    [preview, setPreview] = useState<{
      url: string;
      width: number;
      height: number;
    } | null>(null),
    [frame, setFrame] = useState({ width: 0, height: 0 }),
    [dragging, setDragging] = useState(false),
    draftRef = useRef(draft),
    setDraftRef = useRef(setDraft),
    onDimensionsRef = useRef(onDimensions);
  const crop: PercentCrop = {
    unit: "%",
    ...(transform.crop || { x: 0, y: 0, width: 100, height: 100 }),
  };
  useEffect(() => {
    draftRef.current = draft;
    setDraftRef.current = setDraft;
    onDimensionsRef.current = onDimensions;
  }, [draft, onDimensions, setDraft]);
  useEffect(() => {
    let active = true;
    const previewTransform = {
      ...DEFAULT_TRANSFORM,
      rotation: transform.rotation,
      flipX: transform.flipX,
      flipY: transform.flipY,
    };
    void renderSourcePreview(draft.dataUrl, previewTransform).then(
      async (url) => {
        const image = new Image();
        image.src = url;
        try {
          await image.decode();
        }
        catch {
          /* the visible image remains the fallback */
        }
        if (active) {
          const next = {
              url,
              width: image.naturalWidth,
              height: image.naturalHeight,
            },
            box = area.current;
          onDimensionsRef.current?.({
            width: next.width,
            height: next.height,
          });
          if (box)
            setFrame(
              fitPreviewSize(
                next.width,
                next.height,
                box.clientWidth,
                box.clientHeight,
              ),
            );
          setPreview(next);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [
    draft.dataUrl,
    orientation,
    transform.flipX,
    transform.flipY,
    transform.rotation,
  ]);
  useEffect(() => {
    const box = area.current;
    if (!box || !preview) return;
    const resize = () => {
      const next = fitPreviewSize(
        preview.width,
        preview.height,
        box.clientWidth,
        box.clientHeight,
      );
      setFrame(current =>
        current.width === next.width && current.height === next.height
          ? current
          : next,
      );
    };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => observer.disconnect();
  }, [preview]);
  useEffect(() => {
    if (!aspect || !preview) return;
    const next = centerCrop(
        makeAspectCrop(
          { unit: "%", width: 90 },
          aspect,
          preview.width,
          preview.height,
        ),
        preview.width,
        preview.height,
      ),
      current = draftRef.current;
    setDraftRef.current({
      ...current,
      transform: {
        ...current.transform,
        crop: {
          x: next.x,
          y: next.y,
          width: next.width,
          height: next.height,
        },
      },
    });
  }, [aspect, preview]);
  return (
    <div
      ref={area}
      className="relative grid h-[min(54dvh,470px)] min-h-[300px] flex-1 place-items-center overflow-hidden bg-[#f7f2f4] [background-image:linear-gradient(45deg,#ede4e7_25%,transparent_25%),linear-gradient(-45deg,#ede4e7_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ede4e7_75%),linear-gradient(-45deg,transparent_75%,#ede4e7_75%)] [background-position:0_0,0_10px,10px_-10px,-10px_0] [background-size:20px_20px] p-4 max-[641px]:h-[38dvh] max-[641px]:min-h-[240px] max-[641px]:p-2.5"
      role="group"
      aria-label="图片裁切区域"
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={event =>
        !event.currentTarget.contains(event.relatedTarget as Node)
        && setDragging(false)}
      onDragOver={event => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        onReplaceFile(event.dataTransfer.files[0]);
      }}
    >
      {preview && frame.width
        ? (
            <ReactCrop
              className="crop-frame select-none rounded-lg border border-foreground/15 bg-card shadow-[0_18px_48px_-14px_rgb(24_34_53/0.24)] [&_img]:block [&_img]:size-full"
              style={frame}
              crop={crop}
              aspect={aspect}
              minWidth={48}
              minHeight={48}
              keepSelection
              ruleOfThirds
              onChange={(_, percent) =>
                setDraft({
                  ...draft,
                  transform: {
                    ...transform,
                    crop: {
                      x: percent.x,
                      y: percent.y,
                      width: percent.width,
                      height: percent.height,
                    },
                  },
                })}
            >
              <img
                src={preview.url}
                alt="待处理原图"
                draggable={false}
                style={{
                  transform: transform.zoom !== 1
                    ? `scale(${transform.zoom})`
                    : undefined,
                }}
              />
            </ReactCrop>
          )
        : (
            <LoaderCircle className="spin text-muted-foreground" />
          )}
      {dragging && (
        <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-[14px] border-2 border-dashed border-primary bg-[rgb(24_34_53/0.82)] text-base font-extrabold text-white backdrop-blur-xs">
          松开即可替换图片
        </div>
      )}
    </div>
  );
}

function AiPreviewDialog({
  src,
  onClose,
}: {
  src: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    return () => returnFocus.current?.focus();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="pattern-preview-dialog max-[641px]:h-auto! max-[641px]:max-h-[78dvh]! max-[641px]:overflow-hidden!"
      aria-labelledby="ai-preview-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <div className="pattern-preview-card max-[641px]:h-auto! max-[641px]:max-h-[78dvh]!">
        <div className="pattern-preview-heading max-[641px]:flex-col! max-[641px]:items-start!">
          <div>
            <h2 id="ai-preview-title">AI 处理效果预览</h2>
            <p>检查像素效果和原图颜色，不满意可以重新生成</p>
          </div>
          <Button
            variant="outline"
            onClick={onClose}
          >
            返回
          </Button>
        </div>
        <div className="pattern-preview-scroll max-[641px]:max-h-[calc(78dvh-68px)]! max-[641px]:p-3!">
          <img
            src={src}
            alt="AI 处理效果大图预览"
          />
        </div>
      </div>
    </dialog>
  );
}

function VariantCard({
  candidate,
  failure,
  busy,
  onChoose,
  onOpenSettings,
  onPreview,
  onQuotaFallback,
  onRetry,
}: {
  candidate?: AiStyleCandidate;
  failure?: AiStyleFailure;
  busy: boolean;
  onChoose: (candidate: AiStyleCandidate) => void;
  onOpenSettings: () => void;
  onPreview: (src: string) => void;
  onQuotaFallback: () => void;
  onRetry: () => void;
}) {
  const quotaExceeded = failure?.code === "AI_FREE_QUOTA_EXHAUSTED",
    title = quotaExceeded ? "今日免费额度已用完" : "AI 处理效果";
  return (
    <article
      className={cn(
        "grid min-w-0 grid-cols-[156px_minmax(0,1fr)_auto] items-center gap-4 rounded-[14px] border p-3 max-[760px]:grid-cols-[112px_minmax(0,1fr)] max-[520px]:grid-cols-1",
        quotaExceeded
          ? "border-destructive/60 bg-destructive/6"
          : candidate
            ? "border-border bg-card"
            : "border-border bg-muted/60",
      )}
    >
      {candidate
        ? (
            <button
              type="button"
              className="group relative grid aspect-square w-full place-items-center overflow-hidden rounded-[10px] border border-border bg-[#f4edf0] p-0 text-muted-foreground"
              aria-label="预览 AI 处理效果大图"
              onClick={() => onPreview(candidate.image)}
            >
              <img
                src={candidate.image}
                alt={`${title}预览`}
                className="size-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-[rgb(24_34_53/0.82)] px-2 py-1 text-[0.64rem] font-semibold text-white">
                <Maximize2 size={12} />
                查看大图
              </span>
            </button>
          )
        : (
            <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-[10px] border border-border/70 bg-muted text-muted-foreground">
              {busy
                ? <LoaderCircle className="spin" />
                : quotaExceeded
                  ? <CircleAlert className="text-destructive" />
                  : <ImageIcon />}
            </div>
          )}
      <div className="grid min-w-0 gap-1">
        <strong
          className={cn(
            "text-[0.94rem] font-extrabold",
            quotaExceeded ? "text-destructive" : "text-foreground",
          )}
        >
          {title}
        </strong>
        <small
          className={cn(
            "block text-[0.76rem] leading-[1.55] [overflow-wrap:anywhere]",
            quotaExceeded ? "text-destructive/90" : "text-muted-foreground",
          )}
        >
          {failure?.message
            || (candidate
              ? candidate.logicalSize
                ? `已对齐 ${candidate.logicalSize.width}×${candidate.logicalSize.height} 像素格，点击缩略图可放大确认细节，满意后直接进入图纸工作台。`
                : "点击缩略图可放大确认像素细节，满意后直接进入图纸工作台。"
              : "正在重绘像素画并整理轮廓与色块…")}
        </small>
      </div>
      {candidate
        ? (
            <div className="flex flex-wrap gap-2 max-[760px]:col-span-full max-[760px]:w-full max-[760px]:[&>button]:flex-1">
              <Button
                variant="outline"
                onClick={onRetry}
              >
                重新生成
              </Button>
              <Button onClick={() => onChoose(candidate)}>
                使用这个方案
              </Button>
            </div>
          )
        : failure
          ? quotaExceeded
            ? (
                <Button
                  className="max-[760px]:col-span-full! max-[760px]:w-full!"
                  onClick={onQuotaFallback}
                >
                  改用 Gemini / GPT Image
                </Button>
              )
            : (
                <div className="flex flex-wrap gap-2 max-[760px]:col-span-full max-[760px]:w-full max-[760px]:[&>button]:flex-1">
                  <Button
                    variant="outline"
                    onClick={onOpenSettings}
                  >
                    <Settings />
                    修改 AI 设置
                  </Button>
                  <Button onClick={onRetry}>重试</Button>
                </div>
              )
          : null}
    </article>
  );
}

export function Prepare({
  draft,
  setDraft,
  onFile,
  onGenerate,
  onModeChange,
  onReturnToImage,
  busy,
  message,
  candidates,
  failures,
  aiProvider,
  onAiProviderChange,
  geminiKey,
  onGeminiKeyChange,
  openaiKey,
  onOpenaiKeyChange,
  onChooseCandidate,
  onRetry,
  onSwitchSample,
  onClose,
  samplePosition,
  sampleTotal,
}: {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  onFile: (file?: File) => void;
  onGenerate: (request?: AiRequest) => void;
  onModeChange: (mode: GenerationSettings["mode"]) => void;
  onReturnToImage: () => void;
  busy: boolean;
  message: string;
  candidates: AiStyleCandidate[];
  failures: AiStyleFailure[];
  aiProvider: AiProvider;
  onAiProviderChange: (provider: AiProvider) => void;
  geminiKey: string;
  onGeminiKeyChange: (value: string) => void;
  openaiKey: string;
  onOpenaiKeyChange: (value: string) => void;
  onChooseCandidate: (candidate: AiStyleCandidate) => void;
  onRetry: (request: AiRequest) => void;
  onSwitchSample?: () => void;
  onClose: () => void;
  samplePosition: number;
  sampleTotal: number;
}) {
  const { transform, settings } = draft,
    aiMode = settings.mode === "ai",
    quotaExceeded = failures[0]?.code === "AI_FREE_QUOTA_EXHAUSTED",
    showVariants
      = aiMode && (busy || candidates.length > 0 || failures.length > 0);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false),
    [previewSrc, setPreviewSrc] = useState(""),
    [cropAspect, setCropAspect] = useState<number>(),
    [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null),
    [replacementFile, setReplacementFile] = useState<File | null>(null),
    [turnstileToken, setTurnstileToken] = useState(""),
    [turnstileRefresh, setTurnstileRefresh] = useState(0),
    [aiStyle, setAiStyle] = useState<AiStyle>("pixel-illustration"),
    [aiTargetSize, setAiTargetSize] = useState<number>(52),
    [aiRemoveBg, setAiRemoveBg] = useState(true),
    [aiPreserveDetails, setAiPreserveDetails] = useState("");
  const uploadInput = useRef<HTMLInputElement>(null),
    turnstileTime = useRef(0);
  const zoom = Math.max(0.25, Math.min(1.75, transform.zoom || 1));
  const zoomPercent = Math.round(((zoom - 0.25) / 1.5) * 100);

  function changeZoom(value: number) {
    const next = Math.max(0.25, Math.min(1.75, value));
    setDraft({
      ...draft,
      transform: {
        ...transform,
        crop: transform.crop || { x: 0, y: 0, width: 100, height: 100 },
        zoom: next,
      },
    });
  }

  function chooseMode(mode: GenerationSettings["mode"]) {
    setDraft({ ...draft, settings: { ...settings, mode } });
    onModeChange(mode);
  }

  function runAi(action: (request: AiRequest) => void) {
    const credential = aiProvider === "cloudflare"
      ? Date.now() - turnstileTime.current < 290_000
        ? turnstileToken
        : ""
      : (aiProvider === "gemini" ? geminiKey : openaiKey).trim();
    if (!credential) return setAiSettingsOpen(true);
    action({
      provider: aiProvider,
      credential,
      style: aiStyle,
      targetSize: aiTargetSize,
      maxColors: Math.max(settings.maxColors, 16),
      removeBackground: aiRemoveBg,
      preserveDetails: aiPreserveDetails.trim() || undefined,
    });
    if (aiProvider === "cloudflare") {
      setTurnstileToken("");
      setTurnstileRefresh(value => value + 1);
    }
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col bg-card text-foreground">
      {/* Unified Architectural Modal Header */}
      <header className="flex h-[54px] shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-primary/20 bg-accent/70 text-primary">
            <Crop size={15} />
          </span>
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h2 className="m-0 shrink-0 text-[0.98rem] font-extrabold tracking-[-0.02em] text-foreground">
              裁切图片
            </h2>
            <span className="landing-mono hidden truncate text-[0.7rem] text-muted-foreground sm:inline">
              {draft.file.name}
              {dimensions ? ` · ${dimensions.width}×${dimensions.height}` : ""}
            </span>
          </div>
          {onSwitchSample && sampleTotal > 1 && (
            <button
              type="button"
              aria-label={`切换示例，当前第 ${samplePosition} 张，共 ${sampleTotal} 张`}
              disabled={busy}
              onClick={onSwitchSample}
              className="landing-mono inline-flex h-7 min-h-7! min-w-0! shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-[0.7rem] font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-accent/50"
            >
              <RefreshCw size={12} />
              <span>换张示例</span>
              <span className="text-muted-foreground">
                {`${samplePosition}/${sampleTotal}`}
              </span>
            </button>
          )}
        </div>
        <input
          ref={uploadInput}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          onChange={(event) => {
            setReplacementFile(event.target.files?.[0] || null);
            event.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={busy}
          aria-label="关闭图片调整弹窗"
          onClick={onClose}
        >
          <X size={16} />
        </Button>
      </header>

      {!showVariants && (
        <section className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_286px] lg:overflow-hidden">
          {/* Left: Optical Crop Stage + Unified Precision Dock */}
          <div className="flex min-w-0 flex-col bg-[#f7f2f4]">
            <CropPreview
              aspect={cropAspect}
              draft={draft}
              onDimensions={setDimensions}
              onReplaceFile={file => setReplacementFile(file || null)}
              setDraft={setDraft}
            />

            {/* Single Slim Stage Bar: Orientation + Zoom */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3.5 py-2 sm:px-4">
              <div
                className="flex items-center gap-1"
                aria-label="图片方向"
              >
                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <button
                        type="button"
                        aria-label="旋转"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            transform: {
                              ...transform,
                              rotation: ((transform.rotation + 90)
                                % 360) as SourceTransform["rotation"],
                            },
                          })}
                        className="grid size-8 min-h-8! min-w-8! cursor-pointer place-items-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-accent/60 hover:text-primary"
                      >
                        <RotateCw size={15} />
                      </button>
                    )}
                  />
                  <TooltipContent>顺时针旋转 90°</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <button
                        type="button"
                        aria-label="水平翻转"
                        aria-pressed={transform.flipX}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            transform: { ...transform, flipX: !transform.flipX },
                          })}
                        className={cn(
                          "grid size-8 min-h-8! min-w-8! cursor-pointer place-items-center rounded-lg border transition-colors",
                          transform.flipX
                            ? "border-primary bg-accent text-accent-foreground"
                            : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-accent/60 hover:text-primary",
                        )}
                      >
                        <FlipHorizontal size={15} />
                      </button>
                    )}
                  />
                  <TooltipContent>水平翻转</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <button
                        type="button"
                        aria-label="垂直翻转"
                        aria-pressed={transform.flipY}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            transform: { ...transform, flipY: !transform.flipY },
                          })}
                        className={cn(
                          "grid size-8 min-h-8! min-w-8! cursor-pointer place-items-center rounded-lg border transition-colors",
                          transform.flipY
                            ? "border-primary bg-accent text-accent-foreground"
                            : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-accent/60 hover:text-primary",
                        )}
                      >
                        <FlipVertical size={15} />
                      </button>
                    )}
                  />
                  <TooltipContent>垂直翻转</TooltipContent>
                </Tooltip>
              </div>

              <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:max-w-[290px]">
                <button
                  type="button"
                  disabled={zoom <= 0.25}
                  aria-label="缩小图片"
                  onClick={() => changeZoom(zoom - 0.1)}
                  className="grid size-8 min-h-8! min-w-8! cursor-pointer place-items-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-40"
                >
                  <Minus size={14} />
                </button>
                <input
                  className="workbench-range h-8! min-h-8! min-w-0! flex-1"
                  style={{ ["--percent" as string]: `${zoomPercent}%` }}
                  type="range"
                  min="0.25"
                  max="1.75"
                  step="0.05"
                  value={zoom}
                  aria-label="图片缩放"
                  onChange={event => changeZoom(Number(event.target.value))}
                />
                <button
                  type="button"
                  disabled={zoom >= 1.75}
                  aria-label="放大图片"
                  onClick={() => changeZoom(zoom + 0.1)}
                  className="grid size-8 min-h-8! min-w-8! cursor-pointer place-items-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-40"
                >
                  <Plus size={14} />
                </button>
                <button
                  type="button"
                  disabled={zoom === 1}
                  onClick={() => changeZoom(1)}
                  aria-label="恢复默认缩放"
                  className="landing-mono inline-flex h-8 min-h-8! min-w-[56px]! cursor-pointer items-center justify-center gap-1 rounded-lg border border-border bg-background px-2 text-[0.7rem] font-bold text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-65"
                >
                  {zoom !== 1 && <RotateCcw size={11} />}
                  <output>{`${Math.round(zoom * 100)}%`}</output>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Structured Inspector Rail */}
          <aside className="flex min-h-0 flex-col justify-between gap-4 overflow-y-auto border-t border-border bg-card p-4 sm:p-5 lg:border-t-0 lg:border-l">
            <div className="grid gap-5">
              {/* Group 1: Crop Ratio */}
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[0.76rem] font-extrabold text-foreground">
                    裁切比例
                  </span>
                  <span className="landing-mono text-[0.66rem] text-muted-foreground">
                    拖动选框微调构图
                  </span>
                </div>
                <div
                  className="grid grid-cols-4 gap-1.5"
                  aria-label="图片方向与裁切比例"
                >
                  {ASPECT_OPTIONS.map((option) => {
                    const active = cropAspect === option.value;
                    return (
                      <button
                        key={option.label}
                        type="button"
                        aria-label={option.ariaLabel}
                        aria-pressed={active}
                        onClick={() => setCropAspect(option.value)}
                        className={cn(
                          "landing-mono h-9 min-h-9! min-w-0! cursor-pointer rounded-[9px] border text-[0.74rem] font-bold transition-all",
                          active
                            ? "border-primary bg-accent text-accent-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary),transparent_40%)]"
                            : "border-border bg-background/80 text-foreground hover:border-foreground/30 hover:bg-muted/70",
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: Generation Mode */}
              <fieldset className="m-0 grid gap-2 border-0 p-0">
                <legend className="mb-0.5 text-[0.76rem] font-extrabold text-foreground">
                  生成方式
                </legend>
                <div className="grid gap-2 max-[1023px]:grid-cols-2 max-[520px]:grid-cols-1">
                  <button
                    type="button"
                    aria-pressed={!aiMode}
                    onClick={() => chooseMode("local")}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-[12px] border p-3 text-left transition-all",
                      !aiMode
                        ? "border-primary bg-accent/65 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary),transparent_45%)]"
                        : "border-border bg-background/70 hover:border-foreground/30 hover:bg-muted/50",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                        !aiMode
                          ? "border-primary bg-primary text-white"
                          : "border-muted-foreground/45 bg-card",
                      )}
                      aria-hidden="true"
                    >
                      {!aiMode && <Check size={10} />}
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <strong className="text-[0.82rem] font-extrabold text-foreground">
                        本地处理
                      </strong>
                      <small className="text-[0.7rem] leading-[1.45] text-muted-foreground">
                        原图直接落豆，零等待且不上传图片
                      </small>
                    </span>
                  </button>

                  <div
                    className={cn(
                      "rounded-[12px] border transition-all",
                      aiMode
                        ? "border-primary bg-accent/65 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary),transparent_45%)]"
                        : "border-border bg-background/70 hover:border-foreground/30 hover:bg-muted/50",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={aiMode}
                      onClick={() => chooseMode("ai")}
                      className="flex w-full cursor-pointer items-start gap-2.5 p-3 text-left"
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                          aiMode
                            ? "border-primary bg-primary text-white"
                            : "border-muted-foreground/45 bg-card",
                        )}
                        aria-hidden="true"
                      >
                        {aiMode && <Check size={10} />}
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <strong className="inline-flex items-center gap-1 text-[0.82rem] font-extrabold text-foreground">
                          <Sparkles
                            size={13}
                            className="text-primary"
                          />
                          AI 处理
                        </strong>
                        <small className="text-[0.7rem] leading-[1.45] text-muted-foreground">
                          重绘为 1px 描边平涂像素画，再精准对齐豆板
                        </small>
                      </span>
                    </button>
                    {aiMode && (
                      <div className="grid gap-2.5 border-t border-border/75 px-3 py-2.5">
                        <div
                          className="grid grid-cols-2 gap-1 rounded-lg bg-muted/80 p-0.5"
                          role="group"
                          aria-label="AI 重绘风格"
                        >
                          <button
                            type="button"
                            aria-pressed={aiStyle === "pixel-illustration"}
                            onClick={() => {
                              setAiStyle("pixel-illustration");
                              setAiRemoveBg(true);
                            }}
                            className={cn(
                              "h-7 min-h-7! min-w-0! cursor-pointer rounded-md text-[0.68rem] font-bold transition-colors",
                              aiStyle === "pixel-illustration"
                                ? "bg-card text-foreground shadow-xs"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            拼豆重绘
                          </button>
                          <button
                            type="button"
                            aria-pressed={aiStyle === "faithful-pixel"}
                            onClick={() => {
                              setAiStyle("faithful-pixel");
                              setAiRemoveBg(false);
                            }}
                            className={cn(
                              "h-7 min-h-7! min-w-0! cursor-pointer rounded-md text-[0.68rem] font-bold transition-colors",
                              aiStyle === "faithful-pixel"
                                ? "bg-card text-foreground shadow-xs"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            忠实像素
                          </button>
                        </div>

                        <div className="grid gap-1">
                          <div className="flex items-center justify-between text-[0.66rem]">
                            <span className="font-bold text-foreground">参考格数</span>
                            <span className="landing-mono text-muted-foreground">
                              {`${aiTargetSize} 格`}
                            </span>
                          </div>
                          <div
                            className="grid grid-cols-4 gap-1"
                            role="group"
                            aria-label="AI 参考格数"
                          >
                            {AI_TARGET_SIZES.map(size => (
                              <button
                                key={size}
                                type="button"
                                aria-pressed={aiTargetSize === size}
                                onClick={() => setAiTargetSize(size)}
                                className={cn(
                                  "landing-mono h-7 min-h-7! min-w-0! cursor-pointer rounded-md border text-[0.68rem] font-bold transition-colors",
                                  aiTargetSize === size
                                    ? "border-primary bg-card text-accent-foreground"
                                    : "border-border bg-background/80 text-muted-foreground hover:text-foreground",
                                )}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[0.68rem] font-semibold text-foreground">
                            纯白去底去投影
                          </span>
                          <Switch
                            aria-label="AI 纯白去底去投影"
                            checked={aiRemoveBg}
                            onCheckedChange={setAiRemoveBg}
                          />
                        </div>

                        <input
                          type="text"
                          value={aiPreserveDetails}
                          maxLength={120}
                          aria-label="重点保留细节"
                          placeholder="重点保留（可选，如：蓝眼睛、小嘴巴）"
                          onChange={event => setAiPreserveDetails(event.target.value)}
                          className="h-7 w-full rounded-md border border-border bg-card px-2 text-[0.68rem] text-foreground placeholder:text-muted-foreground/80 outline-none focus-visible:border-primary"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 border-t border-border/75 px-3 py-1.5">
                      <span className="landing-mono truncate text-[0.66rem] text-muted-foreground">
                        服务：
                        <strong className="text-foreground">
                          {AI_PROVIDER_NAMES[aiProvider]}
                        </strong>
                      </span>
                      <button
                        type="button"
                        aria-label={`AI 设置，当前使用 ${AI_PROVIDER_NAMES[aiProvider]}`}
                        onClick={() => setAiSettingsOpen(true)}
                        className="inline-flex h-6 min-h-6! min-w-0! cursor-pointer items-center gap-1 rounded-md border border-border bg-card px-2 text-[0.66rem] font-bold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        <Settings size={11} />
                        配置
                      </button>
                    </div>
                  </div>
                </div>
              </fieldset>

              {message && (
                <p
                  className="m-0 flex items-center gap-2 rounded-[10px] border border-[#e7bd6c] bg-[#fff5dc] px-3 py-2 text-[0.72rem] leading-[1.45] text-[#674b12]"
                  role="status"
                >
                  {busy && <LoaderCircle className="spin size-3.5 shrink-0" />}
                  <span>{message}</span>
                </p>
              )}
            </div>

            {/* Sticky Bottom Actions */}
            <div className="grid gap-2 border-t border-border pt-4 max-[1023px]:grid-cols-2 max-[640px]:gap-1.5">
              <Button
                size="lg"
                className="h-11 w-full font-bold max-[1023px]:order-2"
                disabled={busy}
                onClick={() => aiMode ? runAi(onGenerate) : onGenerate()}
              >
                {busy
                  ? (
                      <LoaderCircle className="spin" />
                    )
                  : aiMode
                    ? (
                        <Sparkles size={16} />
                      )
                    : (
                        <WandSparkles size={16} />
                      )}
                {busy ? "正在处理" : "生成图纸"}
              </Button>
              <Button
                variant="outline"
                className="h-10 w-full bg-card font-semibold max-[1023px]:order-1 max-[1023px]:h-11"
                disabled={busy}
                onClick={() => uploadInput.current?.click()}
              >
                <ImagePlus size={15} />
                替换图片
              </Button>
            </div>
          </aside>
        </section>
      )}

      {showVariants && (
        <section
          className="grid gap-4 p-5 sm:p-6"
          aria-label="AI 图片处理方案"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="eyebrow">AI 图片处理</span>
              <h2 className="mt-1 mb-0 text-xl font-black tracking-[-0.02em]">
                {busy
                  ? "正在处理图片"
                  : candidates.length
                    ? "打开大图确认效果"
                    : quotaExceeded
                      ? "今日免费额度已用完"
                      : "这次没有生成成功"}
              </h2>
            </div>
            {message && (
              <p
                className="m-0 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/80 px-3 py-1 text-[0.72rem] font-medium text-muted-foreground"
                role="status"
              >
                {busy && <LoaderCircle className="spin size-3.5" />}
                {message}
              </p>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
            <VariantCard
              candidate={candidates[0]}
              failure={failures[0]}
              busy={busy && !candidates.length}
              onChoose={onChooseCandidate}
              onOpenSettings={() => setAiSettingsOpen(true)}
              onPreview={setPreviewSrc}
              onQuotaFallback={() => {
                onAiProviderChange("gemini");
                setAiSettingsOpen(true);
              }}
              onRetry={() => runAi(onRetry)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button
              variant="outline"
              disabled={busy}
              onClick={onReturnToImage}
            >
              <ArrowLeft size={15} />
              返回裁切
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => uploadInput.current?.click()}
            >
              <ImagePlus size={15} />
              替换图片
            </Button>
          </div>
        </section>
      )}

      <AiSettingsDialog
        geminiKey={geminiKey}
        openaiKey={openaiKey}
        onClose={() => setAiSettingsOpen(false)}
        onGeminiKeyChange={onGeminiKeyChange}
        onOpenaiKeyChange={onOpenaiKeyChange}
        onProviderChange={onAiProviderChange}
        onTurnstileToken={(token) => {
          turnstileTime.current = token ? Date.now() : 0;
          setTurnstileToken(token);
        }}
        open={aiSettingsOpen}
        provider={aiProvider}
        turnstileRefresh={turnstileRefresh}
        turnstileToken={turnstileToken}
      />
      <AlertDialog
        open={Boolean(replacementFile)}
        onOpenChange={open => !open && setReplacementFile(null)}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>替换当前图片？</AlertDialogTitle>
            <AlertDialogDescription>
              替换后，当前裁切、旋转、翻转和生成结果都会重置。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const file = replacementFile;
                setReplacementFile(null);
                onFile(file || undefined);
              }}
            >
              确认替换
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {previewSrc && (
        <AiPreviewDialog
          src={previewSrc}
          onClose={() => setPreviewSrc("")}
        />
      )}
    </main>
  );
}
