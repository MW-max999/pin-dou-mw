import {
  Brush,
  Check,
  Clipboard,
  Images,
  Palette,
  Plus,
  Replace,
  Search,
  X,
} from "lucide-react";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import type { BeadColor, PatternStats, Project } from "@/lib/types";
import { PatternCanvas } from "@/components/pattern-canvas";
import { Button } from "@/components/ui/button";
import {
  colorTileStyle,
  ControlTooltip,
  groupColors,
  MATERIAL_LABELS,
  type WorkbenchTool,
} from "@/components/workspace/workbench/workbench-controls";
import { BEAD_COLORS, beadById, patternStats } from "@/lib/beads";

export type LeftRailTab = "palette" | "projects";

const ALL_COLOR_GROUPS = groupColors(BEAD_COLORS);
const SERIES_KEYS = ALL_COLOR_GROUPS.map(([series]) => series);

type PaletteRailProps = {
  activeTab: LeftRailTab;
  busy: boolean;
  currentProjectId: string;
  onAddQuickColor: (id: string) => void;
  onCancelReplace: () => void;
  onChooseColor: (id: string) => void;
  onChooseTool: (tool: WorkbenchTool) => void;
  onClose?: () => void;
  onCopyList: () => Promise<boolean>;
  onNewProject?: () => void;
  onSelectProject?: (id: string) => void;
  onStartReplaceColor: (colorId: string) => void;
  onTabChange: (tab: LeftRailTab) => void;
  projects: Array<Pick<Project, "id" | "name" | "pattern">>;
  quickColorIds: string[];
  replaceSourceId: string | null;
  selected: string;
  showHeader?: boolean;
  stats: PatternStats;
  tool: WorkbenchTool;
  totalBeads: number;
};

export function PaletteRail({
  activeTab,
  busy,
  currentProjectId,
  onAddQuickColor,
  onCancelReplace,
  onChooseColor,
  onChooseTool,
  onClose,
  onCopyList,
  onNewProject,
  onSelectProject,
  onStartReplaceColor,
  onTabChange,
  projects,
  quickColorIds,
  replaceSourceId,
  selected,
  showHeader = true,
  stats,
  tool,
  totalBeads,
}: PaletteRailProps) {
  const [paletteScope, setPaletteScope] = useState<"used" | "all">("used");
  const [query, setQuery] = useState("");
  const [activeSeries, setActiveSeries] = useState<string>("all");
  const [copiedList, setCopiedList] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedColor = beadById(selected);
  const selectedStat = useMemo(
    () => stats.find(item => item.color.id === selected),
    [selected, stats],
  );
  const maxBeadCount = stats[0]?.count || 1;

  const extraQuickColors = useMemo(() => {
    const usedIds = new Set(stats.map(item => item.color.id));
    return quickColorIds
      .filter(id => !usedIds.has(id))
      .map(id => beadById(id));
  }, [quickColorIds, stats]);

  const filteredGroups = useMemo(() => {
    const keyword = query.trim().toUpperCase();
    return ALL_COLOR_GROUPS
      .filter(([series]) => activeSeries === "all" || series === activeSeries)
      .map(([series, colors]) => [
        series,
        keyword
          ? colors.filter(color => color.id.includes(keyword))
          : colors,
      ] as [string, BeadColor[]])
      .filter(([, colors]) => colors.length > 0);
  }, [activeSeries, query]);

  const projectSummaries = useMemo(
    () =>
      projects.map(item => ({
        colorCount: patternStats(item.pattern).length,
        item,
      })),
    [projects],
  );

  const hasProjects = projects.length > 0 && Boolean(onSelectProject);

  function handleCopyList() {
    if (!stats.length) return;
    void onCopyList().then((ok) => {
      if (!ok) return;
      setCopiedList(true);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedList(false), 1800);
    });
  }

  return (
    <div className="workbench-rail-inner">
      {showHeader && (
        <header className="workbench-pane-head">
          {hasProjects
            ? (
                <div
                  className="workbench-segmented is-compact flex-1"
                  role="tablist"
                  aria-label="左侧工作区"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "palette"}
                    onClick={() => onTabChange("palette")}
                  >
                    <Palette size={13} />
                    <span>配色</span>
                    <em className="workbench-count-chip">{stats.length}</em>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "projects"}
                    onClick={() => onTabChange("projects")}
                  >
                    <Images size={13} />
                    <span>图纸</span>
                    <em className="workbench-count-chip">{projects.length}</em>
                  </button>
                </div>
              )
            : (
                <h2 className="workbench-pane-title">
                  配色与色板
                  <em className="workbench-count-chip">{stats.length}</em>
                </h2>
              )}
          {onClose && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="min-[1120px]:hidden"
              aria-label="收起左侧面板"
              onClick={onClose}
            >
              <X />
            </Button>
          )}
        </header>
      )}

      {activeTab === "palette" || !hasProjects
        ? (
            <>
              <div className="workbench-rail-summary">
                <div className="workbench-active-swatch-card">
                  <span
                    className="workbench-active-swatch-tile"
                    style={colorTileStyle(selectedColor)}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono text-[13px] font-bold text-foreground">
                        MARD
                        {" "}
                        {selectedColor.id}
                      </strong>
                      <span className="workbench-meta-badge">
                        {MATERIAL_LABELS[selectedColor.material]}
                      </span>
                    </div>
                    <p className="m-0 mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {selectedStat
                        ? `本图已用 ${selectedStat.count.toLocaleString("zh-CN")} 颗`
                        : "当前图纸未使用此色"}
                    </p>
                  </div>
                  {tool === "hand" || tool === "eraser"
                    ? (
                        <ControlTooltip label="切换到画笔绘制此色（2）">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label="使用画笔绘制当前颜色"
                            disabled={busy}
                            onClick={() => onChooseTool("brush")}
                          >
                            <Brush size={14} />
                          </Button>
                        </ControlTooltip>
                      )
                    : null}
                </div>

                {replaceSourceId && (
                  <div
                    className="workbench-replace-banner"
                    role="status"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      将
                      {" "}
                      <strong>{replaceSourceId}</strong>
                      {" "}
                      整色替换为下方所选色
                    </span>
                    <button
                      type="button"
                      className="workbench-inline-link"
                      onClick={onCancelReplace}
                    >
                      取消
                    </button>
                  </div>
                )}

                <div
                  className="workbench-segmented is-sub"
                  role="tablist"
                  aria-label="色板视图"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={paletteScope === "used"}
                    onClick={() => setPaletteScope("used")}
                  >
                    本图用色
                    {" "}
                    <span className="font-mono text-[10.5px] opacity-75">
                      {stats.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={paletteScope === "all"}
                    onClick={() => setPaletteScope("all")}
                  >
                    MARD 291
                  </button>
                </div>
              </div>

              {paletteScope === "used"
                ? (
                    <div
                      className="workbench-rail-scroll"
                      aria-label="本图使用颜色列表"
                    >
                      {stats.length > 0
                        ? (
                            <div className="grid gap-0.5 px-2 pb-3">
                              {stats.map(({ color, count }) => {
                                const isSelected = selected === color.id;
                                const isReplacingThis = replaceSourceId === color.id;
                                const percent = totalBeads > 0
                                  ? Math.max(1, Math.round((count / totalBeads) * 100))
                                  : 0;
                                return (
                                  <div
                                    key={color.id}
                                    className={`workbench-color-row${isSelected ? " is-selected" : ""}${isReplacingThis ? " is-replacing" : ""}`}
                                  >
                                    {isSelected && (
                                      <span
                                        className="workbench-rail-selected-bar"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <button
                                      type="button"
                                      className="workbench-color-row-btn"
                                      aria-label={`选择颜色 ${color.id}，共 ${count} 颗`}
                                      aria-pressed={isSelected}
                                      disabled={busy}
                                      onClick={() => onChooseColor(color.id)}
                                    >
                                      <span
                                        className="workbench-color-row-swatch"
                                        style={colorTileStyle(color)}
                                        aria-hidden="true"
                                      />
                                      <span className="workbench-color-row-main">
                                        <span className="workbench-color-row-top">
                                          <strong>{color.id}</strong>
                                          <small>
                                            {count.toLocaleString("zh-CN")}
                                            {" "}
                                            颗 ·
                                            {" "}
                                            {percent}
                                            %
                                          </small>
                                        </span>
                                        <span
                                          className="workbench-usage-bar"
                                          style={{
                                            "--usage-ratio": count / maxBeadCount,
                                            "--usage-swatch": color.hex,
                                          } as CSSProperties}
                                        />
                                      </span>
                                    </button>
                                    <div className="workbench-row-actions">
                                      <ControlTooltip
                                        label={`整色替换 ${color.id}`}
                                        side="right"
                                      >
                                        <button
                                          type="button"
                                          className="workbench-row-icon-btn"
                                          aria-label={`整色替换 ${color.id}`}
                                          disabled={busy}
                                          onClick={() => onStartReplaceColor(color.id)}
                                        >
                                          <Replace size={13} />
                                        </button>
                                      </ControlTooltip>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )
                        : (
                            <div className="workbench-rail-empty">
                              <p>当前画板还没有拼豆</p>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPaletteScope("all")}
                              >
                                从 291 色库选色
                              </Button>
                            </div>
                          )}

                      {extraQuickColors.length > 0 && (
                        <div className="border-t border-border px-3 pt-2.5 pb-3">
                          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                            <span>已收藏快捷色</span>
                            <span className="font-mono">{extraQuickColors.length}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {extraQuickColors.map(color => (
                              <button
                                key={color.id}
                                type="button"
                                className="workbench-tool-color"
                                style={colorTileStyle(color)}
                                aria-label={`选择快捷颜色 ${color.id}`}
                                aria-pressed={selected === color.id}
                                disabled={busy}
                                onClick={() => onChooseColor(color.id)}
                              >
                                {color.id}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                : (
                    <fieldset className="panel-palette flex min-h-0 flex-1 flex-col border-0 p-0">
                      <legend className="sr-only">调色盘</legend>
                      <div className="grid gap-2 border-b border-border px-3 py-2.5">
                        <label className="workbench-search-box">
                          <Search size={13} />
                          <input
                            type="text"
                            value={query}
                            placeholder="筛选色号，如 H7、A15…"
                            aria-label="筛选色号"
                            onChange={event => setQuery(event.target.value)}
                          />
                          {query && (
                            <button
                              type="button"
                              aria-label="清空筛选"
                              onClick={() => setQuery("")}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </label>
                        <div
                          className="workbench-series-chips"
                          role="group"
                          aria-label="按色系筛选"
                        >
                          <button
                            type="button"
                            aria-pressed={activeSeries === "all"}
                            onClick={() => setActiveSeries("all")}
                          >
                            全
                          </button>
                          {SERIES_KEYS.map(series => (
                            <button
                              key={series}
                              type="button"
                              aria-pressed={activeSeries === series}
                              onClick={() => setActiveSeries(series)}
                            >
                              {series}
                            </button>
                          ))}
                        </div>
                        <small className="text-[10.5px] text-muted-foreground">
                          单击选色 · 双击添加颜色到快捷色
                        </small>
                      </div>
                      <div
                        className="workbench-rail-scroll px-3 pt-2.5 pb-4"
                        aria-label="选择拼豆颜色"
                      >
                        <div className="panel-color-groups">
                          {filteredGroups.length
                            ? filteredGroups.map(([series, colors]) => (
                                <section
                                  className="color-series"
                                  key={series}
                                >
                                  <div className="color-series-heading">
                                    {series}
                                  </div>
                                  <div className="panel-all-colors">
                                    {colors.map(color => (
                                      <button
                                        type="button"
                                        key={color.id}
                                        className={
                                          selected === color.id ? "selected" : ""
                                        }
                                        style={colorTileStyle(color)}
                                        aria-label={`选择颜色 ${color.id}`}
                                        aria-pressed={selected === color.id}
                                        disabled={busy}
                                        onClick={() => onChooseColor(color.id)}
                                        onDoubleClick={() => onAddQuickColor(color.id)}
                                      >
                                        {color.id}
                                      </button>
                                    ))}
                                  </div>
                                </section>
                              ))
                            : (
                                <p className="py-6 text-center text-xs text-muted-foreground">
                                  没有匹配的色号
                                </p>
                              )}
                        </div>
                      </div>
                    </fieldset>
                  )}

              <footer className="workbench-pane-footer">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">配豆清单</span>
                  <span className="font-mono text-[11.5px] font-medium text-foreground tabular-nums">
                    {stats.length}
                    {" "}
                    色 ·
                    {" "}
                    {totalBeads.toLocaleString("zh-CN")}
                    {" "}
                    颗
                  </span>
                </div>
                <Button
                  className="h-9 w-full"
                  variant="outline"
                  disabled={!stats.length}
                  onClick={handleCopyList}
                >
                  {copiedList ? <Check /> : <Clipboard />}
                  {copiedList ? "已复制色号清单" : "复制色号清单"}
                </Button>
              </footer>
            </>
          )
        : (
            <>
              <div
                className="workbench-rail-scroll px-2 py-2"
                aria-label="我的图纸列表"
              >
                <div className="grid gap-1">
                  {projectSummaries.map(({ colorCount, item }) => {
                    const isCurrent = item.id === currentProjectId;
                    return (
                      <div
                        key={item.id}
                        className={`workbench-project-row${isCurrent ? " is-selected" : ""}`}
                      >
                        {isCurrent && (
                          <span
                            className="workbench-rail-selected-bar"
                            aria-hidden="true"
                          />
                        )}
                        <button
                          type="button"
                          className="workbench-project-row-btn"
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={() => onSelectProject?.(item.id)}
                        >
                          <span
                            className="workbench-project-thumb"
                            aria-hidden="true"
                          >
                            <PatternCanvas
                              pattern={item.pattern}
                              showGrid={false}
                            />
                          </span>
                          <span className="grid min-w-0 gap-1">
                            <strong className="truncate text-[13px] font-medium text-foreground">
                              {item.name}
                            </strong>
                            <small className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {item.pattern.width}
                              ×
                              {item.pattern.height}
                              {" · "}
                              {colorCount}
                              {" 色"}
                            </small>
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              <footer className="workbench-pane-footer">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">本地作品库</span>
                  <span className="font-mono text-[11.5px] font-medium text-foreground tabular-nums">
                    {projects.length}
                    {" "}
                    个图纸
                  </span>
                </div>
                {onNewProject && (
                  <Button
                    className="h-9 w-full"
                    variant="outline"
                    onClick={onNewProject}
                  >
                    <Plus />
                    新建图纸
                  </Button>
                )}
              </footer>
            </>
          )}
    </div>
  );
}
