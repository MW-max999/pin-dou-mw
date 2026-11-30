import {
  CircleHelp,
  Download,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import type { GenerationSettings, OutlineMode } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  PresetNumberControl,
  PROCESSING_MODE_GUIDES,
  RangeSliderControl,
} from "@/components/workspace/workbench/workbench-controls";

const OUTLINE_OPTIONS: ReadonlyArray<{
  id: OutlineMode;
  title: string;
  description: string;
}> = [
  {
    id: "none",
    title: "关闭",
    description: "不额外添加外轮廓描边，保留原图边界。",
  },
  {
    id: "auto",
    title: "随色",
    description: "沿去背主体外圈自动加深匹配同色系深色描边。",
  },
  {
    id: "brown",
    title: "深棕",
    description: "统一温暖深棕外轮廓，更接近可爱像素画。",
  },
  {
    id: "black",
    title: "纯黑",
    description: "统一黑色外轮廓，层次分明且易熨烫成型。",
  },
];

const PALETTE_OPTIONS = [
  { size: 48, label: "48色" },
  { size: 72, label: "72色" },
  { size: 120, label: "120色" },
  { size: 221, label: "221实色" },
  { size: 291, label: "291全色" },
] as const;

const DITHERING_OPTIONS = [
  {
    id: "none",
    title: "关闭",
    description: "色块整洁易摆，推荐新手优先使用。",
  },
  {
    id: "bayer",
    title: "有序网格",
    description: "以规律网点过渡色彩，减少大面积色带。",
  },
  {
    id: "floyd-steinberg",
    title: "柔和扩散",
    description: "误差扩散保留照片与复杂光影层次。",
  },
] as const;

type InspectorPanelProps = {
  boardHeight: number;
  boardWidth: number;
  busy: boolean;
  canResetSettings: boolean;
  colorCount: number;
  diagonalCount: number;
  draftSettings: GenerationSettings;
  floatingCount: number;
  isBlankCard: boolean;
  onClose?: () => void;
  onOpenDelete: () => void;
  onOpenPreview: () => void;
  onOpenProcessingGuide: () => void;
  onRemoveFloatingBeads: () => void;
  onRequestLongestEdge: (value: number) => void;
  onResetSettings: () => void;
  onShare: () => void;
  onUpdateSettings: (partial: Partial<GenerationSettings>) => void;
  pendingLongestEdge: number | null;
  physicalSize: string | null;
  showHeader?: boolean;
  totalBeads: number;
};

export function InspectorPanel({
  boardHeight,
  boardWidth,
  busy,
  canResetSettings,
  colorCount,
  diagonalCount,
  draftSettings,
  floatingCount,
  isBlankCard,
  onClose,
  onOpenDelete,
  onOpenPreview,
  onOpenProcessingGuide,
  onRemoveFloatingBeads,
  onRequestLongestEdge,
  onResetSettings,
  onShare,
  onUpdateSettings,
  pendingLongestEdge,
  physicalSize,
  showHeader = true,
  totalBeads,
}: InspectorPanelProps) {
  const dithering = draftSettings.dithering ?? "none";
  const outlineMode = draftSettings.outlineMode ?? "none";
  const flatShading = Boolean(draftSettings.flatShading);
  const activeDitherInfo = DITHERING_OPTIONS.find(item => item.id === dithering)
    ?? DITHERING_OPTIONS[0];
  const activeOutlineInfo = OUTLINE_OPTIONS.find(item => item.id === outlineMode)
    ?? OUTLINE_OPTIONS[0];
  const contrast = draftSettings.contrast ?? 0;
  const saturation = draftSettings.saturation ?? 0;
  const advancedSummary = [
    draftSettings.paletteSize === 221
      ? "221实色"
      : draftSettings.paletteSize === 291
        ? "291全色"
        : `${draftSettings.paletteSize}色`,
    dithering !== "none" ? activeDitherInfo.title : null,
    contrast !== 0 || saturation !== 0 ? "已调色" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="workbench-inspector-inner">
      {showHeader && (
        <header className="workbench-pane-head">
          <strong className="workbench-pane-title">设置</strong>
          <div className="flex items-center gap-1">
            {!isBlankCard && canResetSettings && (
              <button
                type="button"
                className="workbench-inline-link mr-1 inline-flex items-center gap-1"
                disabled={busy}
                onClick={onResetSettings}
              >
                <RotateCcw size={12} />
                重置
              </button>
            )}
            {onClose && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="关闭设置"
                onClick={onClose}
              >
                <X />
              </Button>
            )}
          </div>
        </header>
      )}

      <div className="workbench-panel-scroll">
        <section
          className="panel-section"
          aria-label="调整图纸"
        >
          {(floatingCount > 0 || diagonalCount > 0) && (
            <div className="workbench-structure-note">
              <div className="min-w-0 flex-1">
                <strong className="block text-xs font-semibold">
                  {floatingCount > 0
                    ? `检测到 ${floatingCount} 颗悬空浮豆`
                    : `检测到 ${diagonalCount} 处对角弱连接`}
                </strong>
                <small className="text-[11px] opacity-85">
                  {floatingCount > 0
                    ? "孤立浮豆熨烫时容易脱落，建议一键清理"
                    : "仅斜角相连处熨烫时可能断裂，可手动补一颗加固"}
                </small>
              </div>
              {floatingCount > 0 && (
                <Button
                  size="xs"
                  variant="outline"
                  disabled={busy}
                  onClick={onRemoveFloatingBeads}
                >
                  清理浮豆
                </Button>
              )}
            </div>
          )}

          {!isBlankCard
            ? (
                <>
                  <div className="workbench-inspector-group">
                    <PresetNumberControl
                      key={`${draftSettings.longestEdge}-${pendingLongestEdge ?? "idle"}`}
                      label="豆板格数"
                      min={16}
                      max={192}
                      suffix="格"
                      presets={[29, 52, 78, 104]}
                      value={draftSettings.longestEdge}
                      onChange={onRequestLongestEdge}
                    />
                    <PresetNumberControl
                      label="颜色上限"
                      min={1}
                      max={291}
                      suffix="色"
                      presets={[8, 12, 16, 20]}
                      value={draftSettings.maxColors}
                      onChange={maxColors => onUpdateSettings({ maxColors })}
                    />
                    <div className="workbench-option-rows">
                      <div className="workbench-option-row">
                        <div className="grid gap-0.5">
                          <strong>去除纯色背景</strong>
                          <small>自动保留主体轮廓，清空周围纯色底</small>
                        </div>
                        <Switch
                          aria-label="去除纯色背景"
                          checked={draftSettings.background === "plain"}
                          onCheckedChange={checked =>
                            onUpdateSettings({
                              background: checked ? "plain" : "keep",
                            })}
                        />
                      </div>
                      <div className="workbench-option-row">
                        <div className="grid gap-0.5">
                          <strong>平涂去渐变</strong>
                          <small>保边柔化 3D 软光影，色块更干净</small>
                        </div>
                        <Switch
                          aria-label="平涂去渐变"
                          checked={flatShading}
                          onCheckedChange={checked =>
                            onUpdateSettings({ flatShading: checked })}
                        />
                      </div>
                      <div className="workbench-option-row">
                        <div className="grid gap-0.5">
                          <strong>水平镜像</strong>
                          <small>左右翻转图纸，方便反面熨烫对照</small>
                        </div>
                        <Switch
                          aria-label="水平镜像图纸"
                          checked={draftSettings.mirror}
                          onCheckedChange={checked =>
                            onUpdateSettings({ mirror: checked })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="workbench-inspector-section">
                    <fieldset className="grid gap-2 border-0 p-0">
                      <legend className="workbench-legend-row">
                        <span>自动描边</span>
                        <small className="text-[11px] font-medium text-muted-foreground">
                          {activeOutlineInfo.title}
                        </small>
                      </legend>
                      <div
                        className="workbench-segmented is-sub"
                        role="group"
                        aria-label="自动描边模式"
                      >
                        {OUTLINE_OPTIONS.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={outlineMode === item.id}
                            onClick={() =>
                              onUpdateSettings({ outlineMode: item.id })}
                          >
                            {item.title}
                          </button>
                        ))}
                      </div>
                      <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
                        {activeOutlineInfo.description}
                      </p>
                    </fieldset>

                    <fieldset className="grid gap-2 border-0 p-0">
                      <legend className="workbench-legend-row">
                        <span>处理模式</span>
                        <Button
                          className="min-h-6! text-muted-foreground"
                          variant="ghost"
                          size="xs"
                          aria-label="查看处理模式说明"
                          onClick={onOpenProcessingGuide}
                        >
                          说明
                          <CircleHelp />
                        </Button>
                      </legend>
                      <div className="workbench-recipe-list">
                        {PROCESSING_MODE_GUIDES.map(item => (
                          <button
                            type="button"
                            key={item.id}
                            className="workbench-recipe-row"
                            aria-pressed={draftSettings.processingMode === item.id}
                            onClick={() =>
                              onUpdateSettings({ processingMode: item.id })}
                          >
                            <span
                              className="workbench-recipe-dot"
                              aria-hidden="true"
                            />
                            <strong>{item.title}</strong>
                            <span>{item.short}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <RangeSliderControl
                      label="颜色合并程度"
                      min={0}
                      max={30}
                      value={draftSettings.colorMerge}
                      defaultValue={5}
                      minHint="0 · 保留细节"
                      maxHint="30 · 大幅简化"
                      onChange={colorMerge => onUpdateSettings({ colorMerge })}
                    />
                  </div>

                  <details className="workbench-disclosure">
                    <summary>
                      <span>高级设置</span>
                      <small>{advancedSummary}</small>
                    </summary>
                    <div className="workbench-disclosure-body">
                      <fieldset
                        className="panel-number-control"
                        disabled={busy}
                      >
                        <legend>
                          <span>MARD 色库</span>
                          <small>
                            {draftSettings.paletteSize === 221
                              ? "默认 221 实色"
                              : draftSettings.paletteSize === 291
                                ? "含珠光/透明/夜光"
                                : `精简 ${draftSettings.paletteSize} 色`}
                          </small>
                        </legend>
                        <div>
                          {PALETTE_OPTIONS.map(item => (
                            <button
                              key={item.size}
                              type="button"
                              aria-pressed={draftSettings.paletteSize === item.size}
                              onClick={() =>
                                onUpdateSettings({ paletteSize: item.size })}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </fieldset>

                      <fieldset className="grid gap-2 border-0 p-0">
                        <legend className="workbench-legend-row">
                          <span>渐变抖动</span>
                        </legend>
                        <div
                          className="workbench-segmented is-sub"
                          role="group"
                          aria-label="渐变抖动模式"
                        >
                          {DITHERING_OPTIONS.map(item => (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={dithering === item.id}
                              onClick={() =>
                                onUpdateSettings({ dithering: item.id })}
                            >
                              {item.title}
                            </button>
                          ))}
                        </div>
                        <p className="m-0 text-[11px] leading-relaxed text-muted-foreground">
                          {activeDitherInfo.description}
                        </p>
                      </fieldset>

                      <RangeSliderControl
                        label="对比度微调"
                        min={-30}
                        max={30}
                        value={contrast}
                        defaultValue={0}
                        bipolar
                        formatValue={v => (v > 0 ? `+${v}` : String(v))}
                        onChange={next => onUpdateSettings({ contrast: next })}
                      />

                      <RangeSliderControl
                        label="饱和度微调"
                        min={-30}
                        max={30}
                        value={saturation}
                        defaultValue={0}
                        bipolar
                        formatValue={v => (v > 0 ? `+${v}` : String(v))}
                        onChange={next => onUpdateSettings({ saturation: next })}
                      />
                    </div>
                  </details>
                </>
              )
            : (
                <div className="grid gap-3">
                  <div className="rounded-[10px] border border-border bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
                    <strong className="mb-1 block text-foreground">
                      空白卡面画板
                    </strong>
                    在左侧选择任意 MARD 拼豆色号，点击底部工具栏切换画笔、橡皮或填充，直接在网格中逐格创作。
                  </div>
                  <div className="grid gap-1.5 rounded-[10px] border border-border p-3 text-[11.5px] text-muted-foreground">
                    <strong className="mb-0.5 text-xs text-foreground">
                      常用快捷键
                    </strong>
                    <div className="flex justify-between">
                      <span>抓手 / 画笔 / 橡皮 / 填充</span>
                      <kbd className="font-mono text-foreground">1 – 4</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>整色替换 / 吸管取色</span>
                      <kbd className="font-mono text-foreground">5 / 6</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>按住空格临时拖动画布</span>
                      <kbd className="font-mono text-foreground">Space</kbd>
                    </div>
                    <div className="flex justify-between">
                      <span>网格 / 色号 / 适应画布</span>
                      <kbd className="font-mono text-foreground">G / C / 0</kbd>
                    </div>
                  </div>
                </div>
              )}

          <div className="border-t border-border pt-3">
            <Button
              className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={onOpenDelete}
            >
              <Trash2 />
              删除当前图纸
            </Button>
          </div>
        </section>
      </div>

      <footer className="workbench-pane-footer workbench-inspector-footer max-[767px]:gap-2! max-[767px]:py-2.5!">
        <dl className="workbench-ledger max-[767px]:hidden!">
          <div>
            <dt>豆板</dt>
            <dd>
              {boardWidth}
              {" × "}
              {boardHeight}
              {" 格"}
            </dd>
          </div>
          <div>
            <dt>成品</dt>
            <dd>{physicalSize ? `约 ${physicalSize}` : "暂无图案内容"}</dd>
          </div>
          <div>
            <dt>用豆</dt>
            <dd>
              {colorCount}
              {" 色 · "}
              {totalBeads.toLocaleString("zh-CN")}
              {" 颗"}
            </dd>
          </div>
        </dl>
        <div className="flex items-center gap-2">
          <Button
            className="h-9 flex-1"
            disabled={busy}
            aria-label="预览并下载图纸"
            onClick={onOpenPreview}
          >
            <Download />
            预览并下载
          </Button>
          <Button
            className="h-9"
            variant="outline"
            disabled={busy}
            aria-label="分享图纸"
            onClick={onShare}
          >
            <Share2 />
            分享
          </Button>
        </div>
      </footer>
    </div>
  );
}
