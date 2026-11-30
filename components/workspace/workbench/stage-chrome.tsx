import {
  Brush,
  Circle,
  Columns2,
  Download,
  Eraser,
  Grid2X2,
  Hand,
  LoaderCircle,
  Maximize2,
  Minus,
  PaintBucket,
  Palette,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pipette,
  Plus,
  Redo2,
  Replace,
  Share2,
  Square,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import type { BeadColor } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  colorTileStyle,
  ControlTooltip,
  type NoticeTone,
  OverflowTooltip,
  type WorkbenchTool,
} from "@/components/workspace/workbench/workbench-controls";

const EDIT_TOOLS = [
  { id: "brush", label: "画笔", shortcut: "2", icon: Brush },
  { id: "eraser", label: "橡皮", shortcut: "3", icon: Eraser },
  { id: "fill", label: "填充", shortcut: "4", icon: PaintBucket },
  { id: "replace", label: "整色替换", shortcut: "5", icon: Replace },
  { id: "eyedropper", label: "吸管取色", shortcut: "6", icon: Pipette },
] as const;

export function StageHeader({
  boardHeight,
  boardWidth,
  busy,
  canRedo,
  canUndo,
  colorCount,
  isBlankCard,
  leftOpen,
  name,
  notice,
  noticeTone,
  onCompare,
  onOpenPreview,
  onRedo,
  onShare,
  onToggleLeft,
  onToggleRight,
  onUndo,
  physicalSize,
  rightOpen,
  totalBeads,
}: {
  boardHeight: number;
  boardWidth: number;
  busy: boolean;
  canRedo: boolean;
  canUndo: boolean;
  colorCount: number;
  isBlankCard: boolean;
  leftOpen: boolean;
  name: string;
  notice: string;
  noticeTone: NoticeTone;
  onCompare: () => void;
  onOpenPreview: () => void;
  onRedo: () => void;
  onShare: () => void;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onUndo: () => void;
  physicalSize: string | null;
  rightOpen: boolean;
  totalBeads: number;
}) {
  return (
    <header className="workbench-pane-head workbench-stage-header">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ControlTooltip label={leftOpen ? "收起配色与图纸栏" : "展开配色与图纸栏"}>
          <Button
            variant="ghost"
            size="icon-sm"
            className="max-[767px]:hidden"
            aria-label={leftOpen ? "收起左侧面板" : "展开左侧面板"}
            aria-expanded={leftOpen}
            onClick={onToggleLeft}
          >
            {leftOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
          </Button>
        </ControlTooltip>
        <div className="workbench-stage-heading">
          <strong className="workbench-stage-title">{name}</strong>
          <div className="workbench-stage-facts">
            <span>
              {boardWidth}
              ×
              {boardHeight}
              {" 格"}
            </span>
            <span>
              {colorCount}
              {" 色"}
            </span>
            <span className="max-[480px]:hidden">
              {totalBeads.toLocaleString("zh-CN")}
              {" 颗"}
            </span>
            {physicalSize && (
              <span className="workbench-stage-physical">
                约
                {" "}
                {physicalSize}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-none items-center gap-1">
        <div
          className="workbench-status-pill max-[560px]:max-w-[96px] max-[420px]:hidden"
          data-tone={busy ? "busy" : noticeTone}
          role="status"
          aria-live="polite"
        >
          {busy
            ? <LoaderCircle className="spin size-3.5 text-primary" />
            : noticeTone === "warning"
              ? <TriangleAlert className="status-warning-icon size-3.5" />
              : <span className="status-dot" />}
          <OverflowTooltip text={notice} />
        </div>

        <span
          className="workbench-head-divider max-[480px]:hidden"
          aria-hidden="true"
        />

        <div
          className="flex items-center gap-0.5"
          aria-label="历史记录"
        >
          <ControlTooltip label="撤销（⌘Z）">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canUndo || busy}
              aria-label="撤销"
              onClick={onUndo}
            >
              <Undo2 />
            </Button>
          </ControlTooltip>
          <ControlTooltip label="重做（⇧⌘Z）">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canRedo || busy}
              aria-label="重做"
              onClick={onRedo}
            >
              <Redo2 />
            </Button>
          </ControlTooltip>
        </div>

        {!isBlankCard && (
          <ControlTooltip label="对比原图">
            <Button
              variant="ghost"
              size="sm"
              className="max-[900px]:size-8 max-[900px]:px-0"
              disabled={busy}
              aria-label="对比原图"
              onClick={onCompare}
            >
              <Columns2 />
              <span className="max-[900px]:hidden">对比原图</span>
            </Button>
          </ControlTooltip>
        )}

        {!rightOpen && (
          <>
            <ControlTooltip label="分享图纸">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={busy}
                aria-label="分享图纸"
                onClick={onShare}
              >
                <Share2 />
              </Button>
            </ControlTooltip>
            <ControlTooltip label="预览并下载图纸">
              <Button
                variant="default"
                size="sm"
                className="max-[640px]:size-8 max-[640px]:px-0"
                disabled={busy}
                aria-label="预览并下载图纸"
                onClick={onOpenPreview}
              >
                <Download />
                <span className="max-[640px]:hidden">下载</span>
              </Button>
            </ControlTooltip>
          </>
        )}

        <ControlTooltip label={rightOpen ? "收起设置" : "展开设置"}>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={rightOpen ? "收起设置" : "展开设置"}
            aria-expanded={rightOpen}
            aria-controls="workbench-panel"
            onClick={onToggleRight}
          >
            {rightOpen
              ? (
                  <>
                    <PanelBottomClose className="min-[768px]:hidden!" />
                    <PanelRightClose className="max-[767px]:hidden!" />
                  </>
                )
              : (
                  <>
                    <PanelBottomOpen className="min-[768px]:hidden!" />
                    <PanelRightOpen className="max-[767px]:hidden!" />
                  </>
                )}
          </Button>
        </ControlTooltip>
      </div>
    </header>
  );
}

export function StageContextStrip({
  busy,
  colors,
  onCancelReplace,
  onOpenPalette,
  onSelectColor,
  replaceSourceId,
  selected,
  showQuickColors,
}: {
  busy: boolean;
  colors: BeadColor[];
  onCancelReplace: () => void;
  onOpenPalette: () => void;
  onSelectColor: (id: string) => void;
  replaceSourceId: string | null;
  selected: string;
  showQuickColors: boolean;
}) {
  if (!replaceSourceId && !showQuickColors) return null;

  return (
    <div
      className="workbench-context-strip"
      aria-label="编辑颜色快捷栏"
    >
      {replaceSourceId
        ? (
            <div className="flex items-center gap-2 text-xs text-accent-foreground">
              <Replace
                size={13}
                className="text-primary"
              />
              <span className="whitespace-nowrap">
                替换
                {" "}
                <strong>{replaceSourceId}</strong>
                {" "}
                为：
              </span>
            </div>
          )
        : (
            <span className="flex-none text-[11px] font-semibold text-muted-foreground">
              快捷色
            </span>
          )}
      <div className="workbench-tool-colors">
        {colors.map(color => (
          <button
            type="button"
            key={color.id}
            className="workbench-tool-color"
            style={colorTileStyle(color)}
            aria-label={`选择颜色 ${color.id}`}
            aria-pressed={selected === color.id}
            disabled={busy}
            onClick={() => onSelectColor(color.id)}
          >
            {color.id}
          </button>
        ))}
      </div>
      {replaceSourceId
        ? (
            <Button
              variant="ghost"
              size="xs"
              onClick={onCancelReplace}
            >
              取消
            </Button>
          )
        : (
            <Button
              variant="ghost"
              size="xs"
              className="flex-none text-muted-foreground"
              onClick={onOpenPalette}
            >
              全部色板
            </Button>
          )}
    </div>
  );
}

export function StageDock({
  busy,
  codes,
  grid,
  onChooseTool,
  onFitBoard,
  onOpenPalette,
  onResetZoom,
  onToggleCodes,
  onToggleGrid,
  onToggleShape,
  onZoomIn,
  onZoomOut,
  scale,
  selectedColor,
  shape,
  spacePanning,
  tool,
}: {
  busy: boolean;
  codes: boolean;
  grid: boolean;
  onChooseTool: (tool: WorkbenchTool) => void;
  onFitBoard: () => void;
  onOpenPalette: () => void;
  onResetZoom: () => void;
  onToggleCodes: () => void;
  onToggleGrid: () => void;
  onToggleShape: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  scale: number;
  selectedColor: BeadColor;
  shape: "square" | "circle";
  spacePanning: boolean;
  tool: WorkbenchTool;
}) {
  const showActiveColorChip = tool !== "hand" && tool !== "eraser";

  return (
    <footer className="workbench-stage-footer">
      <div className="workbench-dock">
        <div
          className="workbench-dock-group workbench-toolbar"
          role="toolbar"
          aria-label="编辑工具"
        >
          <ControlTooltip
            label="抓手（1、H、Esc 或按住空格）"
            side="top"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={tool === "hand" || spacePanning}
              aria-label="抓手"
              onClick={() => onChooseTool("hand")}
            >
              <Hand />
              <kbd>1</kbd>
            </Button>
          </ControlTooltip>
          <i aria-hidden="true" />
          {EDIT_TOOLS.map(({ id, label, shortcut, icon: Icon }) => (
            <ControlTooltip
              key={id}
              label={`${label}（${shortcut}）`}
              side="top"
            >
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={tool === id}
                aria-label={label}
                disabled={busy}
                onClick={() => onChooseTool(id)}
              >
                <Icon />
                <kbd>{shortcut}</kbd>
              </Button>
            </ControlTooltip>
          ))}
          {showActiveColorChip && (
            <ControlTooltip
              label={`当前颜色 ${selectedColor.id}，点击切换色板`}
              side="top"
            >
              <button
                type="button"
                className="workbench-dock-color-chip"
                style={colorTileStyle(selectedColor)}
                aria-label={`当前颜色 ${selectedColor.id}`}
                onClick={onOpenPalette}
              >
                {selectedColor.id}
              </button>
            </ControlTooltip>
          )}
        </div>

        <span
          className="workbench-dock-rule"
          aria-hidden="true"
        />

        <div
          className="workbench-dock-group workbench-display-controls"
          aria-label="图纸显示方式"
        >
          <ControlTooltip
            label="显示网格（G）"
            side="top"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={grid}
              aria-label="显示网格"
              onClick={onToggleGrid}
            >
              <Grid2X2 />
              <span>网格</span>
            </Button>
          </ControlTooltip>
          <ControlTooltip
            label="显示色号（C）"
            side="top"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={codes}
              aria-label="显示色号"
              onClick={onToggleCodes}
            >
              <Palette />
              <span>色号</span>
            </Button>
          </ControlTooltip>
          <ControlTooltip
            label={shape === "square" ? "切换为圆豆" : "切换为方格"}
            side="top"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={shape === "circle"}
              aria-label={shape === "square" ? "切换为圆豆" : "切换为方格"}
              onClick={onToggleShape}
            >
              {shape === "square" ? <Square /> : <Circle />}
              <span>{shape === "square" ? "方格" : "圆豆"}</span>
            </Button>
          </ControlTooltip>
        </div>

        <span
          className="workbench-dock-rule"
          aria-hidden="true"
        />

        <div
          className="workbench-dock-group workbench-zoom-controls"
          aria-label="缩放控制"
        >
          <ControlTooltip
            label="缩小画布（-）"
            side="top"
          >
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="缩小画布"
              onClick={onZoomOut}
            >
              <Minus />
            </Button>
          </ControlTooltip>
          <ControlTooltip
            label="恢复 100% 缩放"
            side="top"
          >
            <Button
              variant="ghost"
              size="sm"
              className="workbench-zoom-readout"
              aria-label="恢复 100% 缩放"
              onClick={onResetZoom}
            >
              {Math.round(scale * 100)}
              %
            </Button>
          </ControlTooltip>
          <ControlTooltip
            label="放大画布（+）"
            side="top"
          >
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="放大画布"
              onClick={onZoomIn}
            >
              <Plus />
            </Button>
          </ControlTooltip>
          <ControlTooltip
            label="显示完整豆板（0）"
            side="top"
          >
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="显示完整豆板"
              onClick={onFitBoard}
            >
              <Maximize2 />
            </Button>
          </ControlTooltip>
        </div>
      </div>
    </footer>
  );
}
