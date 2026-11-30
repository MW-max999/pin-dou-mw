<div align="center">
  <img src="./public/logo.svg" width="84" alt="拼豆图纸生成器 Logo" />
  <h1>拼豆图纸生成器</h1>
  <p>把任何图片、文字或 Emoji，变成真正能照着拼的 <strong>MARD 291 色</strong> 拼豆施工图</p>
  <p>
    <a href="https://pindou.kuizuo.me"><strong>在线体验</strong></a> ·
    <a href="https://pindou.kuizuo.me/skill"><strong>Skill 指南</strong></a> ·
    <a href="https://pindou.kuizuo.me/help"><strong>使用帮助</strong></a> ·
    <a href="#快速开始">本地运行</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/配色-MARD%20291%20色-ed3b8f?style=flat-square" alt="MARD 291 色配色" />
    <img src="https://img.shields.io/badge/匹配-CIEDE2000%20色差-182235?style=flat-square" alt="CIEDE2000 感知色差匹配" />
    <img src="https://img.shields.io/badge/编辑-三栏逐格工作台-3b82f6?style=flat-square" alt="三栏逐格工作台" />
    <img src="https://img.shields.io/badge/存储-100%25%20本地离线-2f9d61?style=flat-square" alt="100% 本地离线" />
  </p>
</div>

<p align="center">
  <a href="https://pindou.kuizuo.me">
    <img src="./public/readme/home.png" alt="拼豆图纸生成器首页预览" width="100%" />
  </a>
</p>

## 效果一览

上传任意图片后，自动完成构图裁切、轮廓像素化、MARD 色号映射与配豆统计；每格标注真实色号与 5 格定位线，导出即可直接配豆开拼。

| 原始图片 | 拼豆像素预览 | 完整施工图（含坐标与配豆表） |
| :---: | :---: | :---: |
| <img src="./public/samples/mcd-lulu.png" width="220" alt="原始图片示例" /> | <img src="./public/skill/mcd-lulu-preview.png" width="220" alt="50×50 拼豆像素预览" /> | <img src="./public/skill/mcd-lulu-pattern.png" width="260" alt="完整带色号拼豆施工图" /> |

## 核心特性

### 四种创作入口
- **图片转图纸**：支持拖拽、相册选择与剪贴板 `⌘V / Ctrl+V` 直接粘贴（JPG、PNG、WebP、HEIC），先裁切旋转再生成。
- **标准卡面**：内置银行卡 / 身份证标准比例（`17 × 11` 格，约 `85.6 × 54 mm`），开板即画。
- **像素文字**：输入 `1–5` 个字符，自由切换横竖排版、字号格数与 MARD 291 任意色号并实时预览。
- **彩色 Emoji**：保留设备原生 Emoji 造型，自动收敛为清晰好拼的最多 12 色 MARD 配方。

### 三栏图纸工作台

<p align="center">
  <a href="https://pindou.kuizuo.me">
    <img src="./public/readme/workbench.png" alt="三栏拼豆图纸工作台预览" width="100%" />
  </a>
</p>

- **左侧配色与图纸栏**：降序展示本图用豆数量与占比、支持一键发起整色替换与复制配豆清单；可切换 MARD 291 完整色库（按系列筛选、自然排序、双击收藏快捷色）或在历史图纸间快速切换。
- **中央无遮挡画布**：触控板 / 鼠标滚轮 / 双指流畅缩放平移，悬停即时显示坐标与 MARD 色号，支持原图对比与单手快捷键精修。
- **右侧参数检查器**：实时调整豆板格数、颜色上限、颜色合并程度、纯色去背景、水平镜像与三种处理模式（`轮廓增强` / `纯色块` / `自然平均`）；高级设置内置 MARD 套盒色库规模、抖动算法（Bayer / Floyd-Steinberg）与对比度 / 饱和度微调，底部常驻规格账本与 PNG 施工图导出 / 分享。

### 本地优先与灵活备份
- **无需注册，隐私留在本机**：默认全部运算在浏览器内完成，原图、参数与图纸自动保存于当前设备 IndexedDB。
- **可移植备份与自动同步**：支持导出 / 拖入导入 `.pindou.json` 作品文件，在支持 File System Access API 的浏览器中还可绑定本地文件夹自动同步。

<details>
<summary><strong>工作台快捷键速查</strong></summary>

| 快捷键 | 功能 | 快捷键 | 功能 |
| :---: | --- | :---: | --- |
| `1` | 抓手平移 | `G` | 开关网格线 |
| `2` | 画笔落豆 | `C` | 开关格内色号 |
| `3` | 橡皮擦除 | `Space` | 按住临时平移 |
| `4` | 区域填充（油漆桶） | `0` | 适应画布视图 |
| `5` | 整色替换 | `⌘Z` / `Ctrl+Z` | 撤销一笔操作 |
| `6` / `I` | 吸管取色 | `⇧⌘Z` / `Ctrl+Y` | 重做操作 |

</details>

## 转换原理

```mermaid
flowchart LR
    A[原图裁切] --> B{生成方式}
    B -->|本地算法| C[边缘识别去背景]
    B -->|可选 AI 辅助| D[像素轮廓整理]
    D --> C
    C --> E[轮廓增强 / 纯色块 / 自然平均采样]
    E --> F[CIEDE2000 匹配 MARD 291 色]
    F --> G[颜色量化合并与去碎色]
    G --> H[逐格精修 & 施工图导出]
```

- **白色豆与空白格严格区分**：背景只从画面边缘连通识别，避免误删主体内部浅色区域；实体白色豆（如 `H2` / `T1`）独立计入购豆清单。
- **缺色友好**：在工作台中排除手头缺货的色号后，系统会自动按感知色差顺延替换为最接近的可用色号，随时可撤销。

## 可选：安装 Agent Skill

在支持 Skill 的 AI 工具（如 Claude Code、Codex、Cursor 等）中，可以通过对话直接生成拼豆预览、完整施工图、购豆清单与可导入网页继续精修的 `.pindou.json` 文件：

```bash
npx skills add kuizuo/pin-dou --skill image-to-pindou -g -y
```

安装后，发送图片并输入：

```text
使用 $image-to-pindou，把这张图片做成 50×50 的拼豆图纸，移除背景，最多使用 18 种颜色。
```

更多说明与实拍样例请查看在线 [Skill 使用指南](https://pindou.kuizuo.me/skill)。

## 快速开始

环境要求：Node.js 20+ 与 [pnpm](https://pnpm.io/)。

```bash
git clone https://github.com/kuizuo/pin-dou.git
cd pin-dou
pnpm install
pnpm dev
```

打开 `http://localhost:3000` 即可使用。

<details>
<summary><strong>AI 处理服务与 Cloudflare Worker 本地联调</strong></summary>

网页端 AI 像素整理支持三种方式（均为可选，不影响本地模式）：

1. **Cloudflare AI**：默认公共通道，完成安全验证即可使用，无需填写密钥。
2. **Gemini**：在弹窗中填写个人 Gemini API Key。
3. **GPT Image 2**：在弹窗中填写个人 OpenAI API Key。

> 个人 API Key 仅保存在当前浏览器 `localStorage`，不会写入作品文件或本地备份。

如需本地联调 Cloudflare Worker：

```bash
cp .env.example .env.local
cp worker/.dev.vars.example worker/.dev.vars
```

分别启动前端与 Worker：

```bash
pnpm dev
pnpm worker:dev
```

</details>

## 开发与构建命令

```bash
pnpm test          # 运行 Vitest 单元测试
pnpm lint          # ESLint 代码规范检查
pnpm typecheck     # TypeScript 类型检查
pnpm build         # 生产构建（Next.js standalone）
pnpm worker:check  # Cloudflare Worker 部署干跑检查
pnpm deploy        # 通过 OpenNext 构建并部署到 Cloudflare
```

## 致谢与数据来源

- [`maxcleme/beadcolors`](https://github.com/maxcleme/beadcolors)：提供 MARD 291 色标准数据。
- [`magic-wand-tool`](https://www.npmjs.com/package/magic-wand-tool)：用于识别与画幅边缘相连的纯色背景。
- [`react-zoom-pan-pinch`](https://www.npmjs.com/package/react-zoom-pan-pinch)：提供工作台画布缩放与平移能力。
- [`color-diff`](https://www.npmjs.com/package/color-diff)：提供色彩空间转换与匹配参考。
- [`CIawevy/pindou-skill`](https://github.com/CIawevy/pindou-skill)：`image-to-pindou` Skill 的参考项目。
