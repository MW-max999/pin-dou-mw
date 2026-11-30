import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const normalizedCss = css.replaceAll("\"", "").replace(/\s+/g, " ");
const result = readFileSync(
  new URL("../components/workspace/result.tsx", import.meta.url),
  "utf8",
);
const workbenchControls = readFileSync(
  new URL("../components/workspace/workbench/workbench-controls.tsx", import.meta.url),
  "utf8",
);
const paletteRail = readFileSync(
  new URL("../components/workspace/workbench/palette-rail.tsx", import.meta.url),
  "utf8",
);
const stageChrome = readFileSync(
  new URL("../components/workspace/workbench/stage-chrome.tsx", import.meta.url),
  "utf8",
);
const inspectorPanel = readFileSync(
  new URL("../components/workspace/workbench/inspector-panel.tsx", import.meta.url),
  "utf8",
);
const workbenchSource = [
  result,
  workbenchControls,
  paletteRail,
  stageChrome,
  inspectorPanel,
].join("\n");
const prepare = readFileSync(
  new URL("../components/workspace/prepare.tsx", import.meta.url),
  "utf8",
);
const workspace = readFileSync(
  new URL("../components/workspace.tsx", import.meta.url),
  "utf8",
);
const header = readFileSync(
  new URL("../components/app-header.tsx", import.meta.url),
  "utf8",
);
const newProjectDialog = readFileSync(
  new URL("../components/new-project-dialog.tsx", import.meta.url),
  "utf8",
);
const home = readFileSync(
  new URL("../components/workspace/home.tsx", import.meta.url),
  "utf8",
);
const specimenStage = readFileSync(
  new URL("../components/workspace/landing/specimen-stage.tsx", import.meta.url),
  "utf8",
);
const miniPegboard = readFileSync(
  new URL("../components/workspace/landing/mini-pegboard.tsx", import.meta.url),
  "utf8",
);
const mardRibbon = readFileSync(
  new URL("../components/workspace/landing/mard-ribbon.tsx", import.meta.url),
  "utf8",
);
const landingSource = [
  home,
  specimenStage,
  miniPegboard,
  mardRibbon,
].join("\n");
const skillPage = readFileSync(
  new URL("../app/skill/page.tsx", import.meta.url),
  "utf8",
);
const copyButton = readFileSync(
  new URL("../app/skill/copy-button.tsx", import.meta.url),
  "utf8",
);
const patternPreview = readFileSync(
  new URL("../components/pattern-preview-dialog.tsx", import.meta.url),
  "utf8",
);
const aiSettings = readFileSync(
  new URL("../components/ai-settings-dialog.tsx", import.meta.url),
  "utf8",
);
const turnstile = readFileSync(
  new URL("../components/turnstile.tsx", import.meta.url),
  "utf8",
);
const layout = readFileSync(
  new URL("../app/layout.tsx", import.meta.url),
  "utf8",
);
const ai = readFileSync(new URL("../lib/ai.ts", import.meta.url), "utf8");

describe("统一图纸工作台", () => {
  it("顶部可以进入包含安装、使用和真实效果的 Skill 指南", () => {
    expect(header).toContain("href=\"/skill\"");
    expect(header.indexOf("href=\"/skill\"")).toBeLessThan(
      header.indexOf("使用帮助"),
    );
    expect(skillPage).toContain("id=\"install\"");
    expect(skillPage).toContain("id=\"demo\"");
    expect(skillPage).toContain("npx skills add kuizuo/pin-dou");
    expect(skillPage).toContain("/skill/mcd-lulu-pattern.png");
    expect(skillPage.match(/<CopyButton/g)).toHaveLength(2);
    expect(skillPage).toContain("<NewProjectTrigger");
    expect(copyButton).toContain("navigator.clipboard.writeText(value)");
    expect(copyButton).toContain("已复制");
    expect(copyButton).toContain("setState(\"idle\"), 2000");
    expect(header).toContain("listProjects()");
    expect(header).toContain("router.push(projectPath(id))");
    expect(header).toContain("else openDialog()");
    expect(newProjectDialog).toContain("input.current?.click()");
    expect(workspace).toContain("<Dialog.Popup");
    expect(workspace).toContain("<Prepare");
    expect(existsSync(new URL("../app/new/page.tsx", import.meta.url))).toBe(false);
  });

  it("首页聚焦直觉化拼豆制图体验且底部不再展示作品列表", () => {
    expect(home).not.toContain("我的作品");
    expect(home).toContain("<SpecimenStage />");
    expect(home).toContain("<MiniPegboard");
    expect(home).toContain("<MardRibbon />");
    expect(home).toContain("导入 JSON");
    expect(home).toContain("导入文件夹");
    expect(home).toContain("webkitdirectory");
    expect(home).toContain("droppedJsonFiles(data)");
    expect(home).toContain("window.addEventListener(\"paste\", handlePaste)");
    expect(specimenStage).toContain("role=\"slider\"");
    expect(specimenStage).toContain("MARD 拼豆图");
    expect(miniPegboard).toContain("11 × 11 豆板");
    expect(miniPegboard).toContain("实时配豆统计");
    expect(mardRibbon).toContain("MARD 291 SPECIMEN WALL");
    expect(landingSource).toContain("landing-bead-piece");
  });

  it("备份和恢复操作集中在备份设置弹窗", () => {
    const settings = home.indexOf("<AlertDialogTitle>备份设置</AlertDialogTitle>");
    expect(settings).toBeGreaterThan(-1);
    expect(home.indexOf("恢复备份")).toBeGreaterThan(settings);
    expect(home.indexOf("备份全部")).toBeGreaterThan(settings);
  });

  it("图纸工作台支持共享弹窗直接预览图纸", () => {
    expect(result).toContain("<PatternPreviewDialog");
  });

  it("按钮的键盘焦点清晰但不过重", () => {
    expect(normalizedCss).toContain("button:not([data-slot]):focus-visible");
  });

  it("生成前只保留裁切和生成方式，详细参数留到生成后", () => {
    expect(prepare).not.toContain("生成前确认");
    expect(prepare).not.toContain("裁切需要保留的画面");
    expect(prepare).not.toContain("生成像素稿");
    expect(prepare).toContain("生成方式");
    expect(prepare).toContain("本地处理");
    expect(prepare).toContain("AI 处理");
    expect(prepare).toContain("1:1 裁切");
    expect(prepare).toContain("3:4 裁切");
    expect(prepare).toContain("4:3 裁切");
    expect(prepare).toContain("aspect={aspect}");
    expect(prepare).not.toContain("颜色上限");
    expect(prepare).not.toContain("图案最长边");
    expect(normalizedCss).not.toContain(".prepare-submit-bar");
    expect(prepare).toContain("裁切图片");
  });

  it("格数和颜色使用常用值按钮，也可直接填写", () => {
    expect(workbenchSource).toContain("label=\"豆板格数\"");
    expect(workbenchSource).not.toContain("label=\"格数\"");
    expect(workbenchSource).toContain("presets={[29, 52, 78, 104]}");
    expect(workbenchSource).toContain("presets={[8, 12, 16, 20]}");
    expect(workbenchSource).toContain("aria-label={`自定义${label}`}");
    expect(workbenchSource).toContain("setCustomizing(true)");
    expect(workbenchSource).toContain("自定义");
    expect(workbenchSource).toContain("type=\"number\"");
    expect(workbenchSource).toContain("修改格数并重排图纸？");
    expect(workbenchSource).toContain("当前手工编辑不会保留");
    expect(workbenchSource).toContain("applyAdjustments(next, true)");
    expect(workbenchSource).not.toContain("disabled={hasManualEdits}");
    expect(workbenchSource).not.toMatch(/type="range"[\s\S]{0,160}longestEdge/);
    expect(workbenchSource).not.toMatch(/type="range"[\s\S]{0,160}maxColors/);
  });

  it("生成时保存完整图片调整结果，原图对比直接使用该结果", () => {
    expect(workspace).toContain("const adjustedSource = await renderGenerationSource(");
    expect(workspace).toContain("adjustedSourceBlob");
    expect(result).toContain("renderGenerationSource(");
    expect(result).toContain("projectRef.current.transform");
    expect(result).toContain("projectRef.current.generatedSource");
    expect(result).toContain("? await readBlobAsDataUrl(source)");
    expect(result).not.toContain("original: await readBlobAsDataUrl(projectRef.current.source)");
  });

  it("三个 AI 服务都在设置弹窗中，密钥不挤占主界面", () => {
    expect(aiSettings).toContain("Cloudflare AI");
    expect(aiSettings).toContain("Gemini API Key");
    expect(aiSettings).toContain("GPT Image 2");
    expect(aiSettings).toContain("OpenAI API Key");
    expect(aiSettings).toContain("保存在当前浏览器");
    expect(aiSettings).toContain("不会写入作品或备份");
    expect(aiSettings).toContain("支持拼豆像素画重绘与忠实像素化");
    expect(prepare).not.toContain("支持拼豆像素画重绘与忠实像素化");
    expect(prepare).toContain("拼豆重绘");
    expect(prepare).toContain("忠实像素");
    expect(prepare).toContain("参考格数");
    expect(aiSettings).toContain("hidden={provider !== \"cloudflare\"}");
    expect(aiSettings).toContain("hidden={provider !== \"openai\"}");
    expect(turnstile).toContain("\"appearance\": \"always\"");
    expect(turnstile).toContain("window.turnstile?.reset(widgetId)");
    expect(aiSettings).toContain("active={open}");
    expect(prepare).toContain("Date.now() - turnstileTime.current < 290_000");
    expect(prepare).toContain("AI 设置，当前使用");
    expect(prepare).not.toContain("gemini-key-field");
    expect(
      [prepare, result, aiSettings, ai].join("\n"),
    ).not.toContain("localStorage");
    expect(workspace).toContain("pindou-generation-mode-v1");
    expect(workspace).toContain("pindou-ai-provider-v1");
  });

  it("Gemini 密钥保存在当前浏览器，清空后删除", () => {
    expect(workspace).toContain("GEMINI_KEY_STORAGE_KEY");
    expect(workspace).toContain("savedGeminiKey");
    expect(workspace).toContain("window.localStorage.getItem(GEMINI_KEY_STORAGE_KEY)");
    expect(workspace).toContain("window.localStorage.setItem(GEMINI_KEY_STORAGE_KEY, value)");
    expect(workspace).toContain("window.localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)");
    expect(workspace).toContain("onGeminiKeyChange={rememberGeminiKey}");
  });

  it("OpenAI 密钥保存在当前浏览器，清空后删除", () => {
    expect(workspace).toContain("OPENAI_KEY_STORAGE_KEY");
    expect(workspace).toContain("savedOpenaiKey");
    expect(workspace).toContain("window.localStorage.getItem(OPENAI_KEY_STORAGE_KEY)");
    expect(workspace).toContain("window.localStorage.setItem(OPENAI_KEY_STORAGE_KEY, value)");
    expect(workspace).toContain("window.localStorage.removeItem(OPENAI_KEY_STORAGE_KEY)");
    expect(workspace).toContain("onOpenaiKeyChange={rememberOpenaiKey}");
  });

  it("移除独立编辑页，把查看和编辑放在同一画布", () => {
    expect(
      existsSync(
        new URL("../app/patterns/[id]/edit/page.tsx", import.meta.url),
      ),
    ).toBe(false);
    expect(
      existsSync(
        new URL("../components/workspace/pixel-editor.tsx", import.meta.url),
      ),
    ).toBe(false);
    expect(result).toContain("className={`pattern-workbench");
    expect(result).toContain("<TransformWrapper");
    expect(result).toContain("<PatternCanvas");
    expect(result).toContain("onStrokeStart={beginStroke}");
    expect(result).toContain(
      "excluded: isEditing && !spacePanning ? [\"pattern-canvas\"] : []",
    );
    expect(result).toContain("pinch={{ disabled: false, allowPanning: true }}");
    expect(workspace).not.toContain("PixelEditor");
    expect(workspace).not.toContain("onEdit");
  });

  it("画布占满顶栏以外的空间并取消页面滚动", () => {
    expect(css.match(/\.pattern-workbench \{([^}]*)\}/)?.[1]).toContain(
      "height: calc(100dvh - 60px)",
    );
    expect(css.match(/\.pattern-workbench \{([^}]*)\}/)?.[1]).toContain(
      "overflow: hidden",
    );
    expect(css.match(/\.pattern-workbench \{([^}]*)\}/)?.[1]).toContain(
      "grid-template-rows: minmax(0, 1fr)",
    );
    expect(css.match(/\.workbench-sheet \{([^}]*)\}/)?.[1]).toContain(
      "border-radius: 14px",
    );
    expect(css.match(/\.workbench-canvas \{([^}]*)\}/)?.[1]).toContain(
      "radial-gradient",
    );
    expect(css.match(/\.workbench-board \{([^}]*)\}/)?.[1]).toContain(
      "box-shadow",
    );
    expect(result).toContain(
      "min-[1120px]:grid-cols-[var(--workbench-rail-width)_minmax(0,1fr)_var(--workbench-panel-width)]",
    );
  });

  it("工具和操作采用工整三栏结构，不遮挡画布", () => {
    expect(stageChrome).toContain("workbench-stage-header");
    expect(stageChrome).toContain("workbench-stage-footer");
    expect(stageChrome).toContain("workbench-dock");
    expect(stageChrome).toContain("workbench-toolbar");
    expect(stageChrome).toContain("workbench-display-controls");
    expect(stageChrome).toContain("workbench-zoom-controls");
    expect(workbenchSource).not.toContain("锁定编辑");
    expect(stageChrome).toContain("抓手");
    expect(stageChrome).toContain("画笔");
    expect(stageChrome).toContain("整色替换");
    expect(stageChrome).toContain("吸管取色");
    expect(workbenchSource).not.toContain("更多工具");
    expect(stageChrome).toContain("<kbd>1</kbd>");
    expect(stageChrome).toContain("<kbd>{shortcut}</kbd>");
    expect(result).toContain("1: \"hand\"");
    expect(result).toContain("2: \"brush\"");
    expect(result).toContain("5: \"replace\"");
    expect(result).toContain("6: \"eyedropper\"");
    expect(workbenchSource).not.toContain("背景恢复");
    expect(patternPreview).toContain("图纸预览");
    expect(patternPreview).toContain("复制图片");
    expect(inspectorPanel).toContain("分享图纸");
    expect(inspectorPanel).toContain("预览并下载图纸");
    expect(patternPreview).toContain("下载 PNG");
    expect(patternPreview).toContain("aria-label=\"关闭预览\"");
    expect(normalizedCss).toContain(".pattern-preview-close { position: absolute; top: 14px; right: 16px;");
    expect(patternPreview).toContain("复制成功");
    expect(patternPreview).toContain("正在复制");
    expect(patternPreview).toContain("setTimeout(() => setCopied(false), 2000)");
    expect(patternPreview).toContain("if (copying || copied) return");
    expect(normalizedCss).toContain(".pattern-preview-copy { width: 116px;");
    expect(normalizedCss).toContain("overscroll-behavior: none");
    expect(patternPreview).toContain("{copied");
    expect(normalizedCss).not.toContain(".pattern-preview-copy-label > span");
    expect(normalizedCss).not.toContain("transition: opacity 140ms ease");
    expect(workbenchSource).not.toContain("aria-label=\"预览图纸\"");
    expect(workbenchSource).not.toContain("aria-label=\"复制图片\"");
    expect(workbenchSource).not.toContain("标准施工图");
    expect(workbenchSource).not.toContain("分页施工图");
  });

  it("图标按钮使用统一提示而不是原生标题", () => {
    expect(stageChrome).toContain("<ControlTooltip");
    expect(stageChrome).toContain("label=\"恢复 100% 缩放\"");
    expect(workbenchSource).not.toMatch(
      /title="(?:锁定编辑|抓手|更多工具|预览图纸|分享图纸|下载图纸|恢复 100% 缩放)/,
    );
  });

  it("同组控件保持统一尺寸并随可用空间收紧", () => {
    expect(normalizedCss).toContain("--workbench-control-size: 32px");
    expect(normalizedCss).toContain("--workbench-pane-head: 48px");
    expect(normalizedCss).toContain("--panel-control-size: 36px");
    expect(normalizedCss).toContain(
      "--workbench-control-size: clamp(34px, 8.15vw, 40px); --panel-control-size: 44px",
    );
    expect(normalizedCss).toContain("@container workbench-stage (max-width: 580px)");
    expect(result).toContain("wheel={{ wheelDisabled: true }}");
    expect(result).toContain(
      "trackPadPanning={{ disabled: false, velocityDisabled: true }}",
    );
  });

  it("颜色块直接显示色号并支持本图用色与全色库切换", () => {
    expect(workbenchControls).toContain("--swatch-foreground");
    expect(paletteRail).toContain("本图用色");
    expect(paletteRail).toContain("MARD 291");
    expect(paletteRail).toContain("复制色号清单");
    expect(paletteRail).toContain("className=\"color-series-heading\"");
    expect(normalizedCss).toContain(
      "grid-template-columns: repeat(auto-fill, minmax(44px, 1fr))",
    );
    expect(normalizedCss).toContain(".color-series-heading::after");
    expect(normalizedCss).toContain(".workbench-usage-bar");
    expect(normalizedCss).toContain(
      ".workbench-tool-color[aria-pressed=true] { border-color: var(--primary); box-shadow: inset 0 0 0 2px var(--primary);",
    );
  });

  it("右侧参数面板分组清晰，底部常驻账本与导出操作", () => {
    expect(result).toContain("const [panelOpen, setPanelOpen] = useState(true)");
    expect(stageChrome).toContain("<PanelBottomOpen className=\"min-[768px]:hidden!\" />");
    expect(stageChrome).toContain("<PanelBottomClose className=\"min-[768px]:hidden!\" />");
    expect(stageChrome).toContain("<PanelRightOpen className=\"max-[767px]:hidden!\" />");
    expect(stageChrome).toContain("<PanelRightClose className=\"max-[767px]:hidden!\" />");
    expect(inspectorPanel).toContain("className=\"workbench-pane-title\">设置</strong>");
    expect(inspectorPanel).toContain("className=\"workbench-recipe-list\"");
    expect(inspectorPanel).toContain("className=\"workbench-disclosure\"");
    expect(inspectorPanel).toContain("className=\"workbench-ledger ");
    expect(paletteRail).toContain("onDoubleClick={() => onAddQuickColor(color.id)}");
    expect(stageChrome).toContain(
      "aria-label={rightOpen ? \"收起设置\" : \"展开设置\"}",
    );
    expect(workbenchSource).not.toContain("MoreHorizontal");
    expect(workbenchSource).not.toContain("应用调整");
    expect(workbenchSource).not.toContain("整体调整");
    expect(workbenchSource).not.toContain(">重新生成图纸</h2>");
    expect(inspectorPanel).toContain("颜色合并程度");
    expect(workbenchControls).toContain("轮廓增强");
    expect(workbenchControls).toContain("纯色块");
    expect(workbenchControls).toContain("自然平均");
    expect(workbenchControls.indexOf("轮廓增强")).toBeLessThan(
      workbenchControls.indexOf("自然平均"),
    );
    expect(result).toContain("scheduleAdjustments");
    expect(paletteRail).toContain("aria-label=\"选择拼豆颜色\"");
  });

  it("设置页可以二次确认删除当前图纸并返回首页", () => {
    expect(result).toContain("删除后只能通过已有备份恢复");
    expect(result).toContain("确认删除");
    expect(result).toContain("await onDelete()");
    expect(workspace).toContain("await deleteProject(current.id)");
    expect(workspace).toContain("window.history.replaceState(null, \"\", \"/\")");
  });

  it("设置面板使用紧凑的背景开关和手机上下分区", () => {
    expect(inspectorPanel).toContain("<Switch");
    expect(inspectorPanel).toContain("checked={draftSettings.background === \"plain\"}");
    expect(inspectorPanel).toContain("<strong>水平镜像</strong>");
    expect(inspectorPanel).toContain("checked={draftSettings.mirror}");
    expect(inspectorPanel).toContain("aria-label=\"水平镜像图纸\"");
    expect(result).toContain("applied");
    expect(result).toContain("\"warning\"");
    expect(stageChrome).toContain("data-tone={busy ? \"busy\" : noticeTone}");
    expect(workbenchControls).toContain("element.scrollWidth > element.clientWidth");
    expect(stageChrome).toContain("<OverflowTooltip text={notice} />");
    expect(workbenchControls).toContain("delay={0}");
    expect(workbenchControls).toContain("open={open}");
    expect(normalizedCss).toContain(
      ".workbench-status-pill[data-tone=warning]",
    );
    expect(normalizedCss).toContain(".workbench-option-rows");
    expect(result).not.toContain("workbench-sheet-backdrop");
  });

  it("AI 图纸生成后不再提供重新生成入口", () => {
    expect(workbenchSource).not.toContain("重新生成");
    expect(workbenchSource).not.toContain("生成新图纸");
    expect(workbenchSource).not.toContain("AiSettingsDialog");
    expect(normalizedCss).not.toContain(".panel-ai-source");
    expect(normalizedCss).not.toContain(".panel-ai-picker");
  });

  it("裁切时不显示返回按钮，AI 处理时仍可返回当前图片", () => {
    expect(prepare).toContain("{!showVariants && (");
    expect(prepare).toContain("预览 AI 处理效果大图");
    expect(prepare).toContain("AI 处理效果大图预览");
    expect(prepare).toContain("{showVariants && (");
    expect(prepare).toContain("onClick={onReturnToImage}");
    expect(prepare).not.toContain("onBack");
    expect(prepare).toContain("{!showVariants && (");
    expect(prepare).not.toContain("showVariants ? \"重新生成\"");
    expect(workspace).toContain("onReturnToImage={() => {");
    expect(workspace).toContain("aiRunRef.current += 1");
    expect(prepare).not.toContain("重新截取");
    expect(prepare).toContain("AI 处理");
    expect(prepare).toContain("dialog.current?.showModal()");
  });

  it("右侧参数面板包含平涂去渐变与自动描边控制", () => {
    expect(inspectorPanel).toContain("<strong>平涂去渐变</strong>");
    expect(inspectorPanel).toContain("<span>自动描边</span>");
    expect(inspectorPanel).toContain("aria-label=\"自动描边模式\"");
  });

  it("生成时安全自动去纯色背景，遇到复杂背景自动回退保留不阻断生成", () => {
    expect(workspace).toContain("tryRemoveBackground(");
    expect(workspace).toContain("autoBackgroundFallback");
    expect(workspace).toContain("effectiveSettings = { ...settings, background: \"keep\" }");
  });

  it("AI 处理文案说明正在处理图片，成功后可重新生成", () => {
    expect(prepare).toContain("<span className=\"eyebrow\">AI 图片处理</span>");
    expect(prepare).toContain("? \"正在处理图片\"");
    expect(prepare).toContain("今日免费额度已用完");
    expect(prepare).toContain("改用 Gemini / GPT Image");
    expect(prepare).not.toContain("正在为你整理图纸");
    expect(workspace).toContain("图片处理完成，请确认效果");
    const regenerate = prepare.indexOf("onClick={onRetry}");
    const choose = prepare.indexOf("onClick={() => onChoose(candidate)}");
    expect(regenerate).toBeGreaterThan(-1);
    expect(regenerate).toBeLessThan(choose);
  });

  it("AI 处理失败后可以直接修改服务设置", () => {
    expect(prepare).toContain("修改 AI 设置");
    expect(prepare).toContain("onClick={onOpenSettings}");
  });

  it("记住上一次选择的图片处理方式", () => {
    expect(workspace).toContain("savedGenerationMode");
    expect(workspace).toContain("window.localStorage.setItem");
    expect(workspace).toContain("mode: preferredMode");
    expect(prepare).toContain("onModeChange(mode)");
  });

  it("桌面使用三栏布局，平板收起左侧为抽屉，手机上下分区", () => {
    expect(result).toContain(
      "min-[1120px]:grid-cols-[var(--workbench-rail-width)_minmax(0,1fr)_var(--workbench-panel-width)]",
    );
    expect(result).toContain(
      "min-[768px]:max-[1119px]:grid-cols-[minmax(0,1fr)_var(--workbench-panel-width)]",
    );
    expect(result).toContain(
      "max-[767px]:grid-rows-[minmax(280px,50dvh)_minmax(0,1fr)]",
    );
    expect(result).toContain("workbench-mobile-panel");
    expect(result).toContain("max-[767px]:h-[calc(100dvh-56px)]!");
    expect(layout).toContain("max-[641px]:[&_button]:min-h-11");
    expect(css).not.toMatch(/@media\s*\((?:max|min)-width/);
  });

  it("手机端图片工具和生成操作保持紧凑排列", () => {
    expect(prepare).toContain("lg:grid-cols-[minmax(0,1fr)_286px]");
    expect(prepare).toContain("max-[1023px]:grid-cols-2");
    expect(prepare).toContain("max-[640px]:gap-1.5");
    expect(prepare).toContain("grid grid-cols-4 gap-1.5");
  });

  it("首页和裁切区支持拖入图片，替换前需要确认", () => {
    expect(newProjectDialog).toContain("松开即可上传");
    expect(newProjectDialog).toContain("从相册选择图片");
    expect(newProjectDialog).not.toContain("capture=");
    expect(newProjectDialog).toContain("event.dataTransfer.files[0]");
    expect(prepare).toContain("松开即可替换图片");
    expect(prepare).toContain("替换当前图片？");
    expect(prepare).toContain("确认替换");
  });

  it("编辑工具悬停格子时显示坐标、色号和颜色块", () => {
    const canvas = readFileSync("components/pattern-canvas.tsx", "utf8");
    expect(result).toContain("showCellTooltip={isEditing");
    expect(canvas).toContain("className=\"pattern-cell-tooltip\"");
    expect(canvas).toContain("hoverColor?.id || \"空白\"");
    expect(css).toContain(".pattern-cell-tooltip > i");
  });

  it("离开前保护未应用调整，并保持浅色顶栏", () => {
    expect(workspace).toContain("还有未应用的调整");
    expect(workspace).toContain("放弃并离开");
    expect(workspace).toContain("<AlertDialog");
    expect(workspace).not.toMatch(/\b(confirm|prompt)\(/);
    expect(header).toContain("sticky top-0 z-50");
    expect(header).toContain("bg-card");
    expect(header).toContain("我的图纸");
    expect(header).toContain("新建图纸");
    expect(header).toContain("pattern={currentProject.pattern}");
    expect(header).toContain("<Images />");
    expect(header).toContain("[&_canvas]:w-full!");
    expect(header).toContain("[&_canvas]:object-contain");
    expect(header).toContain("top-[calc(100%+1px)]");
  });
});
