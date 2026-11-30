"use client";

import { Images, Palette, SlidersHorizontal, X } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type ReactZoomPanPinchRef,
  TransformComponent,
  TransformWrapper,
} from "react-zoom-pan-pinch";
import type {
  GenerationSettings,
  Pattern,
  Project,
} from "@/lib/types";
import {
  PatternCanvas,
  PatternGridAxis,
} from "@/components/pattern-canvas";
import { PatternPreviewDialog } from "@/components/pattern-preview-dialog";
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
import { InspectorPanel } from "@/components/workspace/workbench/inspector-panel";
import {
  type LeftRailTab,
  PaletteRail,
} from "@/components/workspace/workbench/palette-rail";
import {
  StageContextStrip,
  StageDock,
  StageHeader,
} from "@/components/workspace/workbench/stage-chrome";
import {
  type NoticeTone,
  PatternComparisonDialog,
  ProcessingModeGuideDialog,
  type WorkbenchTool,
} from "@/components/workspace/workbench/workbench-controls";
import {
  BEAD_COLORS,
  beadById,
  patternContentSize,
  patternStats,
} from "@/lib/beads";
import {
  applyCellEdits,
  findCellEdits,
  replaceAllColor,
  replaceConnectedRegion,
  setCell,
} from "@/lib/editor";
import {
  analyzePatternStructure,
  cleanFloatingBeads,
  copyPatternPng,
  downloadPatternPng,
  imageToPattern,
  readBlobAsDataUrl,
  removeBackground,
  renderGenerationSource,
  renderPattern,
  sharePatternPng,
} from "@/lib/pattern";
import { saveProject } from "@/lib/projects";
import { DEFAULT_SETTINGS, DEFAULT_TRANSFORM } from "@/lib/types";

type HistoryEntry = Pick<
  Project,
  "backgroundRemoved" | "pattern" | "processedSource" | "settings"
> & { hasManualEdits: boolean };

type MobileTab = "settings" | "palette" | "projects";

async function generatedProjectPattern(
  project: Project,
  onProgress: (message: string) => void = () => {},
) {
  const originalUrl = await readBlobAsDataUrl(
    project.generatedSource ?? project.source,
  );
  const transform = project.generatedSource
    ? DEFAULT_TRANSFORM
    : project.transform;
  let processedSource = project.processedSource;
  let sourceUrl = originalUrl;
  if (project.settings.background !== "keep") {
    if (processedSource && project.backgroundRemoved)
      sourceUrl = await readBlobAsDataUrl(processedSource);
    else {
      sourceUrl = await removeBackground(
        originalUrl,
        project.settings.background,
        onProgress,
      );
      processedSource = await fetch(sourceUrl).then(response => response.blob());
    }
  }
  return {
    originalUrl,
    pattern: await imageToPattern(
      sourceUrl,
      project.sourceName,
      project.settings,
      transform,
      project.settings.background === "keep" ? undefined : originalUrl,
    ),
    processedSource,
    transform,
  };
}

export function Result({
  project,
  projects = [],
  onChange,
  onDelete,
  onNewProject,
  onPendingChange,
  onSelectProject,
}: {
  project: Project;
  projects?: Array<Pick<Project, "id" | "name" | "pattern">>;
  onChange: (project: Project) => void;
  onDelete: () => Promise<void>;
  onNewProject?: () => void;
  onPendingChange: (pending: boolean) => void;
  onSelectProject?: (id: string) => void;
}) {
  const isBlankCard = !project.pattern.contentBounds;
  const [pattern, setPattern] = useState(project.pattern);
  const [hasManualEdits, setHasManualEdits] = useState(false);
  const [tool, setTool] = useState<WorkbenchTool>("hand");
  const [selected, setSelected] = useState(
    patternStats(project.pattern)[0]?.color.id || "H7",
  );
  const [quickColorIds, setQuickColorIds] = useState(() =>
    patternStats(project.pattern).map(({ color }) => color.id),
  );
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const [replaceSource, setReplaceSource] = useState<{
    id: string;
    index: number;
  } | null>(null);
  const [grid, setGrid] = useState(true);
  const [codes, setCodes] = useState(false);
  const [shape, setShape] = useState<"square" | "circle">("square");
  const [scale, setScale] = useState(1);
  const [spacePanning, setSpacePanning] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftRailTab>("palette");
  const [mobileTab, setMobileTab] = useState<MobileTab>("settings");
  const [isWideDesktop, setIsWideDesktop] = useState(true);
  const [draftSettings, setDraftSettings] = useState<GenerationSettings>({
    ...project.settings,
    excludedColorIds: [...project.settings.excludedColorIds],
  });
  const [preview, setPreview] = useState<string | null>(null);
  const [notice, setNoticeText] = useState("已保存");
  const [noticeTone, setNoticeTone] = useState<NoticeTone>("success");
  const [comparison, setComparison] = useState<{
    original: string;
    current: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pendingLongestEdge, setPendingLongestEdge] = useState<number | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [processingGuideOpen, setProcessingGuideOpen] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const fitTarget = useRef<HTMLDivElement>(null);
  const transformRef = useRef<ReactZoomPanPinchRef>(null);
  const patternRef = useRef(pattern);
  const projectRef = useRef(project);
  const strokeStart = useRef<Pattern | null>(null);
  const strokeChanged = useRef(0);
  const adjustmentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adjustingRef = useRef(false);
  const draftSettingsRef = useRef(draftSettings);
  const baselineRef = useRef<{
    settingsKey: string;
    cells: Array<string | null>;
    originalUrl: string;
    processedSource?: Blob;
    transform: Project["transform"];
  } | null>(null);
  const pendingCallback = useRef(onPendingChange);
  const keyboardActions = useRef<{
    chooseTool: (tool: WorkbenchTool) => void;
    fitBoard: () => void;
    redo: () => Promise<void>;
    toggleCodes: () => void;
    toggleGrid: () => void;
    undo: () => Promise<void>;
  } | null>(null);

  const stats = useMemo(() => patternStats(pattern), [pattern]);
  const totalBeads = useMemo(
    () => stats.reduce((sum, item) => sum + item.count, 0),
    [stats],
  );
  const contentSize = useMemo(() => patternContentSize(pattern), [pattern]);
  const structure = useMemo(
    () => analyzePatternStructure(pattern.cells, pattern.width),
    [pattern.cells, pattern.width],
  );
  const physicalSize = contentSize
    ? [contentSize.width, contentSize.height]
        .sort((a, b) => b - a)
        .map(size => `${size / 2} cm`)
        .join(" × ")
    : null;

  const quickColors = useMemo(() => {
    const orderedIds = [
      ...stats.map(({ color }) => color.id),
      ...quickColorIds,
    ];
    const uniqueIds = [...new Set(orderedIds)];
    return uniqueIds.flatMap(
      id => BEAD_COLORS.find(color => color.id === id) || [],
    );
  }, [quickColorIds, stats]);

  const selectedColor = beadById(selected);
  const busy = saving || adjusting || deleting;
  const isEditing = tool !== "hand";
  const leftVisible = isWideDesktop ? leftPanelOpen : leftDrawerOpen;
  const showInlineQuickColors
    = ["brush", "fill", "replace"].includes(tool) && !leftVisible;
  const settingsPending
    = JSON.stringify(draftSettings) !== JSON.stringify(project.settings);

  const canResetSettings = useMemo(() => {
    const compareFields = [
      draftSettings.maxColors !== DEFAULT_SETTINGS.maxColors,
      draftSettings.colorMerge !== DEFAULT_SETTINGS.colorMerge,
      draftSettings.processingMode !== DEFAULT_SETTINGS.processingMode,
      draftSettings.paletteSize !== DEFAULT_SETTINGS.paletteSize,
      (draftSettings.dithering ?? "none") !== (DEFAULT_SETTINGS.dithering ?? "none"),
      (draftSettings.contrast ?? 0) !== (DEFAULT_SETTINGS.contrast ?? 0),
      (draftSettings.saturation ?? 0) !== (DEFAULT_SETTINGS.saturation ?? 0),
      Boolean(draftSettings.flatShading) !== Boolean(DEFAULT_SETTINGS.flatShading),
      (draftSettings.outlineMode ?? "none") !== (DEFAULT_SETTINGS.outlineMode ?? "none"),
      draftSettings.background !== DEFAULT_SETTINGS.background,
      draftSettings.mirror !== DEFAULT_SETTINGS.mirror,
      !hasManualEdits && draftSettings.longestEdge !== DEFAULT_SETTINGS.longestEdge,
    ];
    return compareFields.some(Boolean);
  }, [draftSettings, hasManualEdits]);

  function setNotice(message: string, tone: NoticeTone = "success") {
    setNoticeText(message);
    setNoticeTone(tone);
  }

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1120px)");
    const sync = () => {
      setIsWideDesktop(media.matches);
      if (media.matches) setLeftDrawerOpen(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    pendingCallback.current = onPendingChange;
  }, [onPendingChange]);
  useEffect(() => {
    pendingCallback.current(settingsPending);
  }, [settingsPending]);
  useEffect(() => () => pendingCallback.current(false), []);
  useEffect(
    () => () => {
      if (adjustmentTimer.current) clearTimeout(adjustmentTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (!projectRef.current.pattern.contentBounds) return;
    let cancelled = false;
    const settingsKey = JSON.stringify(projectRef.current.settings);
    void generatedProjectPattern(projectRef.current)
      .then(({ originalUrl, pattern: generated, processedSource, transform }) => {
        if (!cancelled) {
          baselineRef.current = {
            settingsKey,
            cells: generated.cells,
            originalUrl,
            processedSource,
            transform,
          };
          setHasManualEdits(
            findCellEdits(patternRef.current.cells, generated.cells).length > 0,
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.id]);
  useEffect(() => {
    if (!settingsPending) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [settingsPending]);
  useEffect(() => {
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (fitTarget.current)
          transformRef.current?.zoomToElement(fitTarget.current, undefined, 0);
      });
    };
    const observer = new ResizeObserver(fit);
    if (canvasRef.current) observer.observe(canvasRef.current);
    fit();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pattern.id]);

  function fitBoard() {
    if (fitTarget.current)
      transformRef.current?.zoomToElement(fitTarget.current, undefined, 200);
  }

  function toggleGrid() {
    setGrid(value => !value);
  }

  function toggleCodes() {
    setCodes((value) => {
      if (!value) setGrid(true);
      return !value;
    });
  }

  function toggleLeftRail() {
    if (window.matchMedia("(min-width: 1120px)").matches)
      setLeftPanelOpen(value => !value);
    else
      setLeftDrawerOpen(value => !value);
  }

  function openPalettePanel() {
    setLeftTab("palette");
    if (window.matchMedia("(max-width: 767px)").matches) {
      setMobileTab("palette");
      setPanelOpen(true);
    }
    else if (window.matchMedia("(min-width: 1120px)").matches) {
      setLeftPanelOpen(true);
    }
    else {
      setLeftDrawerOpen(true);
    }
  }

  function chooseTool(next: WorkbenchTool) {
    if (busy) return;
    setReplaceSource(null);
    setTool(next);
    setNotice(
      next === "hand"
        ? "拖动画布查看"
        : next === "eraser"
          ? "橡皮已启用"
          : next === "eyedropper"
            ? "点击画布格子吸取色号"
            : next === "replace"
              ? "点击格子或左侧色号进行整色替换"
              : `当前颜色 ${selected}`,
    );
  }

  function beginStroke() {
    if (!isEditing || busy) return;
    strokeStart.current = patternRef.current;
    strokeChanged.current = 0;
  }

  function updatePattern(next: Pattern) {
    patternRef.current = next;
    setPattern(next);
  }

  function historyEntry(
    value: Project,
    valuePattern = value.pattern,
    valueHasManualEdits = hasManualEdits,
  ) {
    return {
      backgroundRemoved: value.backgroundRemoved,
      hasManualEdits: valueHasManualEdits,
      pattern: valuePattern,
      processedSource: value.processedSource,
      settings: value.settings,
    } satisfies HistoryEntry;
  }

  function syncHistoryEntry(entry: HistoryEntry) {
    updatePattern(entry.pattern);
    setHasManualEdits(entry.hasManualEdits);
    const settings = {
      ...entry.settings,
      excludedColorIds: [...entry.settings.excludedColorIds],
    };
    draftSettingsRef.current = settings;
    setDraftSettings(settings);
  }

  function editCell(index: number) {
    if (!isEditing || busy) return;
    const current = patternRef.current;
    if (tool === "eyedropper") {
      const sampled = current.cells[index];
      if (!sampled) return setNotice("当前是空白格，请点击有颜色的格子");
      setSelected(sampled);
      setTool("brush");
      return setNotice(`已吸取 ${sampled}，可直接使用画笔`);
    }
    if (tool === "replace") {
      const source = current.cells[index];
      if (!source) return setNotice("请选择一个有颜色的格子");
      setReplaceSource({ id: source, index });
      return setNotice(`已选 ${source}，现在选择替换色`);
    }
    const result
      = tool === "brush"
        ? setCell(current.cells, index, selected)
        : tool === "eraser"
          ? setCell(current.cells, index, null)
          : replaceConnectedRegion(
              current.cells,
              current.width,
              index,
              selected,
            );
    if (!result.changed) return setNotice("没有需要修改的格子");
    strokeChanged.current += result.changed;
    updatePattern({ ...current, cells: result.cells });
    setNotice(
      tool === "fill"
        ? `已填充 ${result.changed} 格`
        : tool === "eraser"
          ? "已改为空白格"
          : `正在使用 ${selected}`,
    );
  }

  async function endStroke() {
    const before = strokeStart.current;
    const after = patternRef.current;
    const changed = strokeChanged.current;
    strokeStart.current = null;
    strokeChanged.current = 0;
    if (!before || !changed || before === after) return;
    setSaving(true);
    setNotice("正在保存…");
    const next = {
      ...projectRef.current,
      pattern: after,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveProject(next);
      projectRef.current = next;
      onChange(next);
      setHistory(items => [
        ...items.slice(-29),
        historyEntry(projectRef.current, before),
      ]);
      setFuture([]);
      setHasManualEdits(true);
      setNotice(`已保存这一笔 · ${changed} 格`);
    }
    catch (error) {
      updatePattern(before);
      setNotice(
        error instanceof Error ? error.message : "保存失败，刚才的修改已撤回。",
        "warning",
      );
    }
    finally {
      setSaving(false);
    }
  }

  function cancelStroke() {
    if (strokeStart.current) updatePattern(strokeStart.current);
    strokeStart.current = null;
    strokeChanged.current = 0;
    setNotice("已切换为双指移动，未保存刚才的一笔");
  }

  async function replaceColor(target: string) {
    if (!replaceSource || busy) return;
    const before = patternRef.current;
    const result = replaceAllColor(before.cells, replaceSource.id, target);
    setReplaceSource(null);
    if (!result.changed) return setNotice("没有需要替换的格子");
    setSaving(true);
    setNotice("正在保存整色替换…");
    const nextPattern = { ...before, cells: result.cells };
    const next = {
      ...projectRef.current,
      pattern: nextPattern,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveProject(next);
      projectRef.current = next;
      updatePattern(nextPattern);
      onChange(next);
      setHistory(items => [
        ...items.slice(-29),
        historyEntry(projectRef.current, before),
      ]);
      setFuture([]);
      setHasManualEdits(true);
      setSelected(target);
      setNotice(`已替换 ${result.changed} 格`);
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "整色替换失败，原图纸已保留。",
        "warning",
      );
    }
    finally {
      setSaving(false);
    }
  }

  function startReplaceColor(colorId: string) {
    if (busy) return;
    const index = patternRef.current.cells.indexOf(colorId);
    setTool("replace");
    setReplaceSource({ id: colorId, index });
    setNotice(`已选 ${colorId}，现在选择替换色`);
  }

  function chooseColor(id: string) {
    if (replaceSource) return void replaceColor(id);
    setSelected(id);
    setNotice(`当前颜色 ${id}`);
  }

  function addQuickColor(id: string) {
    setQuickColorIds(ids => (ids.includes(id) ? ids : [...ids, id]));
    setNotice(`${id} 已加入快捷颜色`);
  }

  async function copyColorList() {
    if (!stats.length) return false;
    const lines = [
      `${pattern.name}（${pattern.width}×${pattern.height}，共 ${stats.length} 色 / ${totalBeads} 颗）`,
      ...stats.map(({ color, count }) => `${color.id}: ${count} 颗`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setNotice("色号清单已复制");
      return true;
    }
    catch {
      setNotice("无法访问剪贴板，请手动复制", "warning");
      return false;
    }
  }

  async function undo() {
    const previous = history.at(-1);
    const current = historyEntry(projectRef.current, patternRef.current);
    if (!previous || busy) return;
    setSaving(true);
    const next = {
      ...projectRef.current,
      ...previous,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveProject(next);
      projectRef.current = next;
      syncHistoryEntry(previous);
      onChange(next);
      setHistory(items => items.slice(0, -1));
      setFuture(items => [...items.slice(-29), current]);
      setNotice("已撤销上一笔");
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "撤销失败，图纸没有改变。",
        "warning",
      );
    }
    finally {
      setSaving(false);
    }
  }

  async function redo() {
    const nextEntry = future.at(-1);
    const current = historyEntry(projectRef.current, patternRef.current);
    if (!nextEntry || busy) return;
    setSaving(true);
    const next = {
      ...projectRef.current,
      ...nextEntry,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveProject(next);
      projectRef.current = next;
      syncHistoryEntry(nextEntry);
      onChange(next);
      setHistory(items => [...items.slice(-29), current]);
      setFuture(items => items.slice(0, -1));
      setNotice("已重做上一笔");
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "重做失败，图纸没有改变。",
        "warning",
      );
    }
    finally {
      setSaving(false);
    }
  }

  async function applyAdjustments(
    requestedSettings: GenerationSettings,
    discardManualEdits = false,
  ) {
    if (adjustingRef.current || saving) return;
    if (
      JSON.stringify(requestedSettings)
      === JSON.stringify(projectRef.current.settings)
    )
      return;
    adjustingRef.current = true;
    setAdjusting(true);
    setNotice("正在保存调整…");
    const current = projectRef.current;
    let applied = false;
    try {
      const currentSettingsKey = JSON.stringify(current.settings);
      let originalUrl: string;
      let baselineCells: Array<string | null>;
      let processedSource: Blob | undefined;
      let transform: Project["transform"];

      if (baselineRef.current?.settingsKey === currentSettingsKey) {
        originalUrl = baselineRef.current.originalUrl;
        baselineCells = baselineRef.current.cells;
        processedSource
          = baselineRef.current.processedSource ?? current.processedSource;
        transform = baselineRef.current.transform;
      }
      else {
        const baseline = await generatedProjectPattern(current, setNotice);
        originalUrl = baseline.originalUrl;
        baselineCells = baseline.pattern.cells;
        processedSource = baseline.processedSource;
        transform = baseline.transform;
      }
      const edits = findCellEdits(patternRef.current.cells, baselineCells);
      const settings = requestedSettings;
      const backgroundRemoved = settings.background !== "keep";
      let sourceUrl = originalUrl;
      if (backgroundRemoved) {
        if (
          processedSource
          && current.backgroundRemoved
          && current.settings.background === settings.background
        )
          sourceUrl = await readBlobAsDataUrl(processedSource);
        else {
          sourceUrl = await removeBackground(
            originalUrl,
            settings.background,
            setNotice,
          );
          processedSource = await fetch(sourceUrl).then(response =>
            response.blob(),
          );
        }
      }
      const generatedPattern = await imageToPattern(
        sourceUrl,
        current.sourceName,
        settings,
        transform,
        backgroundRemoved ? originalUrl : undefined,
      );
      baselineRef.current = {
        settingsKey: JSON.stringify(settings),
        cells: generatedPattern.cells,
        originalUrl,
        processedSource,
        transform,
      };
      const nextPattern
        = edits.length && !discardManualEdits
          ? {
              ...generatedPattern,
              cells: applyCellEdits(
                generatedPattern.cells,
                edits,
                generatedPattern.width,
                current.settings.mirror !== settings.mirror,
              ),
            }
          : generatedPattern;
      const next = {
        ...current,
        name: nextPattern.name,
        pattern: nextPattern,
        settings,
        processedSource,
        backgroundRemoved,
        updatedAt: new Date().toISOString(),
      };
      await saveProject(next);
      projectRef.current = next;
      updatePattern(nextPattern);
      onChange(next);
      setHistory(items => [
        ...items.slice(-29),
        historyEntry(current),
      ]);
      setFuture([]);
      setHasManualEdits(edits.length > 0 && !discardManualEdits);
      setReplaceSource(null);
      setTool("hand");
      setNotice(
        discardManualEdits && edits.length
          ? "格数已更新，手工编辑已舍弃"
          : "调整已保存",
      );
      applied = true;
    }
    catch (error) {
      const savedSettings = {
        ...current.settings,
        excludedColorIds: [...current.settings.excludedColorIds],
      };
      draftSettingsRef.current = savedSettings;
      setDraftSettings(savedSettings);
      setNotice(
        error instanceof Error ? error.message : "调整失败，原图纸已保留。",
        "warning",
      );
    }
    finally {
      adjustingRef.current = false;
      setAdjusting(false);
      if (
        applied
        && JSON.stringify(draftSettingsRef.current)
        !== JSON.stringify(projectRef.current.settings)
      )
        scheduleAdjustments(draftSettingsRef.current);
    }
  }

  function scheduleAdjustments(next: GenerationSettings) {
    draftSettingsRef.current = next;
    setDraftSettings(next);
    if (adjustmentTimer.current) clearTimeout(adjustmentTimer.current);
    adjustmentTimer.current = setTimeout(
      () => void applyAdjustments(draftSettingsRef.current),
      500,
    );
  }

  function updateSettings(partial: Partial<GenerationSettings>) {
    scheduleAdjustments({
      ...draftSettingsRef.current,
      ...partial,
    });
  }

  function resetSettings() {
    scheduleAdjustments({
      ...DEFAULT_SETTINGS,
      excludedColorIds: [],
      longestEdge: hasManualEdits
        ? draftSettingsRef.current.longestEdge
        : DEFAULT_SETTINGS.longestEdge,
      mode: draftSettingsRef.current.mode,
    });
  }

  function requestLongestEdge(longestEdge: number) {
    if (
      hasManualEdits
      && longestEdge !== projectRef.current.settings.longestEdge
    ) {
      setPendingLongestEdge(longestEdge);
      return;
    }
    scheduleAdjustments({
      ...draftSettingsRef.current,
      longestEdge,
    });
  }

  function confirmLongestEdge() {
    if (pendingLongestEdge === null) return;
    const next = {
      ...draftSettingsRef.current,
      longestEdge: pendingLongestEdge,
    };
    setPendingLongestEdge(null);
    draftSettingsRef.current = next;
    setDraftSettings(next);
    void applyAdjustments(next, true);
  }

  async function removeFloatingBeads() {
    if (busy) return;
    const before = patternRef.current;
    const result = cleanFloatingBeads(before.cells, before.width);
    if (!result.removed) return setNotice("当前没有悬空浮豆");
    setSaving(true);
    setNotice("正在清理悬空浮豆…");
    const nextPattern = { ...before, cells: result.cells };
    const next = {
      ...projectRef.current,
      pattern: nextPattern,
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveProject(next);
      projectRef.current = next;
      updatePattern(nextPattern);
      onChange(next);
      setHistory(items => [
        ...items.slice(-29),
        historyEntry(projectRef.current, before),
      ]);
      setFuture([]);
      setHasManualEdits(true);
      setNotice(`已清理 ${result.removed} 颗悬空浮豆`);
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "清理失败，原图纸已保留。",
        "warning",
      );
    }
    finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (adjustmentTimer.current) clearTimeout(adjustmentTimer.current);
    setDeleting(true);
    try {
      await onDelete();
    }
    catch (error) {
      setDeleteOpen(false);
      setNotice(
        error instanceof Error ? error.message : "删除失败，图纸仍然保留。",
        "warning",
      );
    }
    finally {
      setDeleting(false);
    }
  }

  async function openComparison() {
    try {
      const source = projectRef.current.generatedSource;
      setComparison({
        original: source
          ? await readBlobAsDataUrl(source)
          : await renderGenerationSource(
              await readBlobAsDataUrl(projectRef.current.source),
              projectRef.current.transform,
            ),
        current: renderPattern(patternRef.current, false).toDataURL("image/png"),
      });
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "原图对比无法打开。",
        "warning",
      );
    }
  }

  async function copy() {
    try {
      await copyPatternPng(patternRef.current);
      setNotice("图纸已复制到剪贴板");
      return true;
    }
    catch (error) {
      setNotice(
        error instanceof Error ? error.message : "复制失败，请改用下载。",
        "warning",
      );
      return false;
    }
  }

  async function share() {
    try {
      const result = await sharePatternPng(patternRef.current);
      setNotice(
        result === "shared"
          ? "图纸已交给系统分享"
          : "当前设备不支持分享，已下载图纸",
      );
    }
    catch (error) {
      setNotice(
        error instanceof DOMException && error.name === "AbortError"
          ? "已取消分享"
          : error instanceof Error
            ? error.message
            : "分享失败，请改用下载。",
        "warning",
      );
    }
  }

  useEffect(() => {
    keyboardActions.current = {
      chooseTool,
      fitBoard,
      redo,
      toggleCodes,
      toggleGrid,
      undo,
    };
  });

  useEffect(() => {
    function inputActive(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      return (
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
        || target.isContentEditable
      );
    }
    function keyDown(event: KeyboardEvent) {
      if (inputActive(event) || preview) return;
      if (event.key === " ") {
        event.preventDefault();
        setSpacePanning(true);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) void keyboardActions.current?.redo();
        else void keyboardActions.current?.undo();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const shortcut: Record<string, WorkbenchTool> = {
        1: "hand",
        2: "brush",
        3: "eraser",
        4: "fill",
        5: "replace",
        6: "eyedropper",
        b: "brush",
        e: "eraser",
        f: "fill",
        h: "hand",
        i: "eyedropper",
        r: "replace",
      };
      const key = event.key.toLowerCase();
      if (shortcut[key]) {
        event.preventDefault();
        keyboardActions.current?.chooseTool(shortcut[key]);
      }
      else if (event.key === "Escape") {
        setLeftDrawerOpen(false);
        keyboardActions.current?.chooseTool("hand");
      }
      else if (key === "g") {
        event.preventDefault();
        keyboardActions.current?.toggleGrid();
      }
      else if (key === "c") {
        event.preventDefault();
        keyboardActions.current?.toggleCodes();
      }
      else if (event.key === "0") {
        event.preventDefault();
        keyboardActions.current?.fitBoard();
      }
      else if (["+", "="].includes(event.key)) {
        transformRef.current?.zoomIn(0.25, 0);
      }
      else if (event.key === "-") {
        transformRef.current?.zoomOut(0.25, 0);
      }
    }
    const keyUp = (event: KeyboardEvent) => {
      if (event.key === " ") setSpacePanning(false);
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, [preview]);

  const hasProjectSwitcher = projects.length > 0 && Boolean(onSelectProject);

  const sheetGridClass = [
    "workbench-sheet max-[767px]:rounded-none! max-[767px]:border-0! max-[767px]:shadow-none!",
    leftPanelOpen && panelOpen
      ? "min-[1120px]:grid-cols-[var(--workbench-rail-width)_minmax(0,1fr)_var(--workbench-panel-width)]"
      : leftPanelOpen
        ? "min-[1120px]:grid-cols-[var(--workbench-rail-width)_minmax(0,1fr)]"
        : panelOpen
          ? "min-[1120px]:grid-cols-[minmax(0,1fr)_var(--workbench-panel-width)]"
          : "min-[1120px]:grid-cols-[minmax(0,1fr)]",
    panelOpen
      ? "min-[768px]:max-[1119px]:grid-cols-[minmax(0,1fr)_var(--workbench-panel-width)]"
      : "min-[768px]:max-[1119px]:grid-cols-[minmax(0,1fr)]",
    panelOpen
      ? "max-[767px]:grid-cols-[minmax(0,1fr)] max-[767px]:grid-rows-[minmax(280px,50dvh)_minmax(0,1fr)]"
      : "max-[767px]:grid-cols-[minmax(0,1fr)] max-[767px]:grid-rows-[minmax(0,1fr)]",
  ].join(" ");

  const paletteRailProps = {
    activeTab: leftTab,
    busy,
    currentProjectId: project.id,
    onAddQuickColor: addQuickColor,
    onCancelReplace: () => setReplaceSource(null),
    onChooseColor: chooseColor,
    onChooseTool: chooseTool,
    onCopyList: copyColorList,
    onNewProject,
    onSelectProject: (id: string) => {
      setLeftDrawerOpen(false);
      onSelectProject?.(id);
    },
    onStartReplaceColor: startReplaceColor,
    onTabChange: setLeftTab,
    projects,
    quickColorIds,
    replaceSourceId: replaceSource?.id ?? null,
    selected,
    stats,
    tool,
    totalBeads,
  };

  const inspectorPanelProps = {
    boardHeight: pattern.height,
    boardWidth: pattern.width,
    busy,
    canResetSettings,
    colorCount: stats.length,
    diagonalCount: structure.diagonalOnlyIndices.length,
    draftSettings,
    floatingCount: structure.floatingIndices.length,
    isBlankCard,
    onOpenDelete: () => setDeleteOpen(true),
    onOpenPreview: () =>
      setPreview(renderPattern(patternRef.current).toDataURL("image/png")),
    onOpenProcessingGuide: () => setProcessingGuideOpen(true),
    onRemoveFloatingBeads: () => void removeFloatingBeads(),
    onRequestLongestEdge: requestLongestEdge,
    onResetSettings: resetSettings,
    onShare: () => void share(),
    onUpdateSettings: updateSettings,
    pendingLongestEdge,
    physicalSize,
    totalBeads,
  };

  return (
    <main
      className={`pattern-workbench max-[767px]:h-[calc(100dvh-56px)]! max-[767px]:p-0! ${panelOpen ? "has-panel" : ""}`}
    >
      <div className={sheetGridClass}>
        {leftPanelOpen && (
          <aside
            className="workbench-rail max-[1119px]:hidden!"
            aria-label="配色与图纸"
          >
            <PaletteRail {...paletteRailProps} />
          </aside>
        )}

        {leftDrawerOpen && (
          <>
            <div
              className="workbench-drawer-backdrop min-[1120px]:hidden! max-[767px]:hidden!"
              onClick={() => setLeftDrawerOpen(false)}
            />
            <aside
              className="workbench-rail is-drawer min-[1120px]:hidden! max-[767px]:hidden!"
              aria-label="配色与图纸"
            >
              <PaletteRail
                {...paletteRailProps}
                onClose={() => setLeftDrawerOpen(false)}
              />
            </aside>
          </>
        )}

        <section
          className="workbench-stage"
          aria-label="拼豆图纸工作台"
          data-tool={spacePanning ? "hand" : tool}
        >
          <StageHeader
            boardHeight={pattern.height}
            boardWidth={pattern.width}
            busy={busy}
            canRedo={future.length > 0}
            canUndo={history.length > 0}
            colorCount={stats.length}
            isBlankCard={isBlankCard}
            leftOpen={leftVisible}
            name={pattern.name}
            notice={notice}
            noticeTone={noticeTone}
            onCompare={() => void openComparison()}
            onOpenPreview={() =>
              setPreview(
                renderPattern(patternRef.current).toDataURL("image/png"),
              )}
            onRedo={() => void redo()}
            onShare={() => void share()}
            onToggleLeft={toggleLeftRail}
            onToggleRight={() => setPanelOpen(value => !value)}
            onUndo={() => void undo()}
            physicalSize={physicalSize}
            rightOpen={panelOpen}
            totalBeads={totalBeads}
          />

          <StageContextStrip
            busy={busy}
            colors={quickColors}
            onCancelReplace={() => setReplaceSource(null)}
            onOpenPalette={openPalettePanel}
            onSelectColor={chooseColor}
            replaceSourceId={replaceSource?.id ?? null}
            selected={selected}
            showQuickColors={showInlineQuickColors}
          />

          <div
            ref={canvasRef}
            className="workbench-canvas"
            data-tool={spacePanning ? "hand" : tool}
          >
            <TransformWrapper
              ref={transformRef}
              initialScale={1}
              minScale={0.1}
              maxScale={5}
              centerOnInit
              centerZoomedOut
              limitToBounds
              smooth={false}
              wheel={{ wheelDisabled: true }}
              trackPadPanning={{ disabled: false, velocityDisabled: true }}
              panning={{
                disabled: false,
                excluded: isEditing && !spacePanning ? ["pattern-canvas"] : [],
                velocityDisabled: true,
                allowMiddleClickPan: true,
              }}
              pinch={{ disabled: false, allowPanning: true }}
              doubleClick={{ disabled: isEditing, mode: "reset" }}
              zoomAnimation={{ disabled: true }}
              onTransform={(_, state) => setScale(state.scale)}
            >
              <TransformComponent
                wrapperClass="workbench-transform-wrapper"
                contentClass="workbench-transform-content"
              >
                <div
                  ref={fitTarget}
                  className="workbench-board-mat max-[767px]:p-2.5!"
                >
                  <div className="workbench-board max-[767px]:w-[min(84vmin,760px)]! max-[767px]:p-2.5!">
                    <div className="workbench-board-frame">
                      <PatternGridAxis
                        side="top"
                        size={pattern.width}
                      />
                      <PatternGridAxis
                        side="left"
                        size={pattern.height}
                      />
                      <div className="pattern-grid-surface">
                        <PatternCanvas
                          pattern={pattern}
                          showGrid={grid}
                          showCodes={codes}
                          shape={shape}
                          editable={isEditing && !spacePanning && !busy}
                          continuous={["brush", "eraser"].includes(tool)}
                          highlightIndex={replaceSource?.index}
                          showCellTooltip={isEditing && !spacePanning && !busy}
                          onStrokeStart={beginStroke}
                          onPaint={editCell}
                          onStrokeEnd={() => void endStroke()}
                          onStrokeCancel={cancelStroke}
                        />
                      </div>
                      <PatternGridAxis
                        side="right"
                        size={pattern.height}
                      />
                      <PatternGridAxis
                        side="bottom"
                        size={pattern.width}
                      />
                    </div>
                  </div>
                </div>
              </TransformComponent>
            </TransformWrapper>
          </div>

          <StageDock
            busy={busy}
            codes={codes}
            grid={grid}
            onChooseTool={chooseTool}
            onFitBoard={fitBoard}
            onOpenPalette={openPalettePanel}
            onResetZoom={() => transformRef.current?.resetTransform(200)}
            onToggleCodes={toggleCodes}
            onToggleGrid={toggleGrid}
            onToggleShape={() =>
              setShape(value => (value === "square" ? "circle" : "square"))}
            onZoomIn={() => transformRef.current?.zoomIn(0.25, 0)}
            onZoomOut={() => transformRef.current?.zoomOut(0.25, 0)}
            scale={scale}
            selectedColor={selectedColor}
            shape={shape}
            spacePanning={spacePanning}
            tool={tool}
          />
        </section>

        {panelOpen && (
          <aside
            id="workbench-panel"
            className="workbench-panel max-[767px]:hidden!"
            aria-label="图纸设置"
          >
            <InspectorPanel
              {...inspectorPanelProps}
              onClose={() => setPanelOpen(false)}
            />
          </aside>
        )}

        {panelOpen && (
          <aside
            className="workbench-mobile-panel min-[768px]:hidden!"
            aria-label="工作台面板"
          >
            <header className="workbench-pane-head">
              <div
                className="workbench-segmented is-compact flex-1"
                role="tablist"
                aria-label="工作台分区"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "settings"}
                  onClick={() => setMobileTab("settings")}
                >
                  <SlidersHorizontal size={13} />
                  <span>设置</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "palette"}
                  onClick={() => setMobileTab("palette")}
                >
                  <Palette size={13} />
                  <span>配色</span>
                  <em className="workbench-count-chip">{stats.length}</em>
                </button>
                {hasProjectSwitcher && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobileTab === "projects"}
                    onClick={() => setMobileTab("projects")}
                  >
                    <Images size={13} />
                    <span>图纸</span>
                    <em className="workbench-count-chip">{projects.length}</em>
                  </button>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="关闭设置"
                onClick={() => setPanelOpen(false)}
              >
                <X />
              </Button>
            </header>
            {mobileTab === "settings"
              ? (
                  <InspectorPanel
                    {...inspectorPanelProps}
                    showHeader={false}
                  />
                )
              : (
                  <PaletteRail
                    {...paletteRailProps}
                    activeTab={mobileTab === "projects" ? "projects" : "palette"}
                    showHeader={false}
                  />
                )}
          </aside>
        )}
      </div>

      <AlertDialog
        open={pendingLongestEdge !== null}
        onOpenChange={open => !open && setPendingLongestEdge(null)}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>修改格数并重排图纸？</AlertDialogTitle>
            <AlertDialogDescription>
              更改格数会按新尺寸重排图纸，当前手工编辑不会保留。是否继续？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmLongestEdge}
            >
              继续修改
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={open => !open && !deleting && setDeleteOpen(false)}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{`删除“${project.name}”？`}</AlertDialogTitle>
            <AlertDialogDescription>
              删除后只能通过已有备份恢复，这个操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {preview && (
        <PatternPreviewDialog
          src={preview}
          name={pattern.name}
          onClose={() => setPreview(null)}
          onCopy={copy}
          onDownload={() => void downloadPatternPng(patternRef.current)}
        />
      )}
      {comparison && (
        <PatternComparisonDialog
          original={comparison.original}
          current={comparison.current}
          name={pattern.name}
          onClose={() => setComparison(null)}
        />
      )}
      {processingGuideOpen && (
        <ProcessingModeGuideDialog
          onClose={() => setProcessingGuideOpen(false)}
        />
      )}
    </main>
  );
}
