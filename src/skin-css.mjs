import { COMPOSER_INDICATOR_ANIMATIONS, HEX_COLOR, TAGLINE_GRADIENTS } from "./constants.mjs";
import { taglineFontFamily } from "./tagline-fonts.mjs";

const DEFAULT_COLORS = {
  accent: "#24c9d7",
  secondary: "#ef8fd3",
  surface: "#f7fbff",
  text: "#17344f",
};

function color(value, fallback) {
  const result = value ?? fallback;
  if (!HEX_COLOR.test(result)) throw new Error(`无效主题颜色：${result}`);
  return result;
}

function copy(value, fallback = "") {
  return JSON.stringify(typeof value === "string" ? value : fallback);
}

const DATA_URL = /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i;

export function buildSkinCss({
  theme,
  heroDataUrl,
  logoDataUrl = null,
  polaroidDataUrl = null,
  composerIdleDataUrl = null,
  composerWorkingDataUrl = null,
  composerFastIdleDataUrl = null,
  composerFastWorkingDataUrl = null,
}) {
  if (!DATA_URL.test(heroDataUrl)) {
    throw new Error("hero 必须是本地 PNG、JPEG 或 WebP 数据");
  }
  if (logoDataUrl !== null && !DATA_URL.test(logoDataUrl)) {
    throw new Error("logo 必须是本地 PNG、JPEG 或 WebP 数据");
  }
  if (polaroidDataUrl !== null && !DATA_URL.test(polaroidDataUrl)) {
    throw new Error("polaroid 必须是本地 PNG、JPEG 或 WebP 数据");
  }
  const composerIndicatorConfig = theme.composerIndicator ?? null;
  if (composerIndicatorConfig !== null) {
    if (
      typeof composerIndicatorConfig !== "object"
      || Array.isArray(composerIndicatorConfig)
      || typeof composerIndicatorConfig.enabled !== "boolean"
      || !COMPOSER_INDICATOR_ANIMATIONS.includes(composerIndicatorConfig.animation)
      || typeof composerIndicatorConfig.contextWindow !== "boolean"
    ) {
      throw new Error("composerIndicator 配置或图片无效");
    }
  }
  const composerIndicator = composerIndicatorConfig?.enabled === true
    ? composerIndicatorConfig
    : null;
  if (
    composerIndicator !== null
    && (!DATA_URL.test(composerIdleDataUrl ?? "") || !DATA_URL.test(composerWorkingDataUrl ?? ""))
  ) {
    throw new Error("composerIndicator 配置或图片无效");
  }
  if (composerIndicator === null && (composerIdleDataUrl !== null || composerWorkingDataUrl !== null)) {
    throw new Error("composerIndicator 图片缺少主题配置");
  }
  const hasComposerFastIndicator = composerFastIdleDataUrl !== null || composerFastWorkingDataUrl !== null;
  if (
    (composerFastIdleDataUrl === null) !== (composerFastWorkingDataUrl === null)
    || (composerFastIdleDataUrl !== null && !DATA_URL.test(composerFastIdleDataUrl))
    || (composerFastWorkingDataUrl !== null && !DATA_URL.test(composerFastWorkingDataUrl))
  ) {
    throw new Error("composerIndicator Fast images are invalid");
  }
  if (composerIndicator === null && hasComposerFastIndicator) {
    throw new Error("composerIndicator Fast images require an enabled composer indicator");
  }
  const colors = {
    accent: color(theme.colors?.accent, DEFAULT_COLORS.accent),
    secondary: color(theme.colors?.secondary, DEFAULT_COLORS.secondary),
    surface: color(theme.colors?.surface, DEFAULT_COLORS.surface),
    text: color(theme.colors?.text, DEFAULT_COLORS.text),
  };
  const cardOpacity = theme.cardOpacity ?? 90;
  if (!Number.isInteger(cardOpacity) || cardOpacity < 0 || cardOpacity > 100) {
    throw new Error("cardOpacity 必须是 0 到 100 的整数");
  }
  const id = String(theme.id ?? "custom").replace(/[^a-z0-9_-]/gi, "");
  const modeLabel = typeof theme.copy?.tagline === "string" && theme.copy.tagline.trim()
    ? theme.copy.tagline.trim()
    : null;
  const modeLabelFontFamily = taglineFontFamily(theme.copy?.taglineFont);
  const taglineGradient = theme.copy?.taglineGradient ?? "accent-secondary";
  if (!TAGLINE_GRADIENTS.includes(taglineGradient)) {
    throw new Error("无效 tagline 渐变预设");
  }
  const modeLabelGradient = taglineGradient === "secondary-accent"
    ? "var(--heige-secondary), var(--heige-accent)"
    : "var(--heige-accent), var(--heige-secondary)";

  return `/* HEIGE_CODEX_SKIN:${id} */
:root[data-codex-window-type="electron"] {
  color-scheme: light !important;
  --heige-accent: ${colors.accent};
  --heige-secondary: ${colors.secondary};
  --heige-surface: ${colors.surface};
  --heige-text: ${colors.text};
  --heige-native-light-ink: #172033;
  --color-background-surface: color-mix(in srgb, var(--heige-surface) 90%, transparent) !important;
  --color-background-panel: color-mix(in srgb, var(--heige-surface) 94%, transparent) !important;
  --color-background-button-primary: var(--heige-accent) !important;
  --color-text-foreground: var(--heige-text) !important;
  --color-border: color-mix(in srgb, var(--heige-accent) 45%, transparent) !important;
}

#root {
  color: var(--heige-text) !important;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--heige-surface) 80%, transparent) 0 22%, transparent 46%),
    linear-gradient(180deg, transparent 0 45%, color-mix(in srgb, var(--heige-surface) 78%, transparent) 78% 100%),
    /* 不用 fixed 背景附着：流式输出/滚动时会强制整视口逐帧重绘 */
    url(${JSON.stringify(heroDataUrl)}) right center / cover no-repeat !important;
}

#root::before {
  position: fixed;
  z-index: 20;
  top: 76px;
  left: max(380px, 24vw);
  content: ${copy(theme.copy?.brand)};
  color: var(--heige-accent);
  font: 800 clamp(16px, 2vw, 30px)/1.2 ui-rounded, system-ui;
  text-shadow: 0 2px 10px white;
  pointer-events: none;
}

#root::after {
  position: fixed;
  z-index: 20;
  top: 120px;
  left: max(380px, 24vw);
  max-width: 42vw;
  content: ${copy(theme.copy?.headline)};
  color: var(--heige-text);
  font: 750 clamp(18px, 2.7vw, 42px)/1.15 ui-rounded, system-ui;
  text-shadow: 0 2px 12px white;
  pointer-events: none;
}

.app-shell-left-panel {
  background: transparent !important;
  border-right-color: transparent !important;
  backdrop-filter: none !important;
}

/* Codex 26.1117 的页面框架会在 #root 壁纸上再绘制一层原生背景。 */
:root[data-codex-window-type="electron"] [data-app-shell-frame][data-app-shell-page-surface="true"] {
  background: transparent !important;
}

/* 工作区的独立底板在主内容渐变下方绘制原生实色，保留其边框伪元素。 */
:root[data-codex-window-type="electron"] [data-app-shell-workspace] > [data-app-shell-surface-backing="true"] {
  background-color: transparent !important;
}

.main-surface,
.browser-main-surface,
[data-app-shell-main-surface] {
  background: linear-gradient(180deg, transparent 0 40%, color-mix(in srgb, var(--heige-surface) 74%, transparent) 100%) !important;
}

/* Codex 26.818 把旧 main-surface 拆成带稳定 data 属性的外层，以及
 * data-app-shell-focus-area 下新增的 Electron 整屏表面。后者若不单独清除，
 * 仍会用 --color-background-surface 挡住 #root 的主题图。 */
[data-app-shell-focus-area="main"] > div > [class~="electron:bg-surface"] {
  background: transparent !important;
}

[data-local-conversation-final-assistant],
[data-response-annotation-conversation] {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

/* ChatGPT 模式的回复没有 Codex 的 annotation 属性，使用消息角色后缀定位
 * 直接回复容器；避免给内部 Markdown 再加一层背景或依赖构建哈希类名。 */
:root[data-heige-readability="on"] [data-content-search-unit-key$=":assistant"] > .group,
:root[data-heige-readability="on"] [data-response-annotation-conversation] {
  box-sizing: border-box;
  color: var(--heige-text) !important;
  background: color-mix(in srgb, var(--heige-surface) ${cardOpacity}%, transparent) !important;
  border: 1px solid color-mix(in srgb, var(--heige-accent) 18%, transparent) !important;
  border-radius: 22px;
  padding: 14px 16px 12px;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

.composer-surface-chrome,
[data-codex-composer-root] [data-composer-surface-variant],
[data-user-message-bubble],
[data-codex-approval-surface] {
  color: var(--heige-text) !important;
  border: 1px solid color-mix(in srgb, var(--heige-accent) 24%, transparent) !important;
  /* 不透明度 60%→80%、blur 22px→8px：气泡盖在流式内容上，大模糊是卡顿主因 */
  background: color-mix(in srgb, var(--heige-surface) 80%, transparent) !important;
  box-shadow: 0 8px 24px color-mix(in srgb, var(--heige-accent) 12%, transparent) !important;
  backdrop-filter: blur(8px) saturate(1.08);
}

[data-app-action-sidebar-thread-active="true"] {
  background: linear-gradient(90deg, color-mix(in srgb, var(--heige-accent) 22%, transparent), color-mix(in srgb, var(--heige-secondary) 16%, transparent)) !important;
}

/* 非当前任务不常驻展示共享工作区的 PR 状态，悬停时仍可检查。
 * 直接命中 svg 而不做父级反向匹配：流式输出高频改 DOM 时反向失效扫描代价最高。 */
[data-app-action-sidebar-thread-active="false"] svg[class*="pr-status-dot-color"] {
  opacity: 0 !important;
}

[data-app-action-sidebar-thread-active="false"]:hover svg[class*="pr-status-dot-color"] {
  opacity: 1 !important;
}

/* 环境信息面板复用阅读增强的主题表面；顶部原生浅色按钮仍使用固定深色文字。 */
[data-pip-obstacle="thread-summary-panel"] {
  color: var(--heige-text) !important;
  background: transparent !important;
  border: 0 !important;
}

[data-pip-obstacle="thread-summary-panel"] > div > div.bg-token-dropdown-background {
  background: color-mix(in srgb, var(--heige-surface) ${cardOpacity}%, transparent) !important;
  border: 1px solid color-mix(in srgb, var(--heige-accent) 18%, transparent) !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

/* 新版会同时挂载多个环境信息面板，直接匹配原生面板表面。
 * 旧版继续使用从 data-slot 子节点定位的标记。 */
[data-summary-panel-variant="summary"].bg-surface-elevated-secondary,
[data-heige-role="thread-summary-panel-surface"] {
  color: var(--heige-text) !important;
  background: color-mix(in srgb, var(--heige-surface) ${cardOpacity}%, transparent) !important;
  border: 1px solid color-mix(in srgb, var(--heige-accent) 18%, transparent) !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

[data-pip-obstacle="thread-summary-panel"] header.bg-token-dropdown-background {
  background: transparent !important;
}

[data-pip-obstacle="thread-summary-panel"] button,
[data-pip-obstacle="thread-summary-panel"] .text-fade-truncate,
[data-pip-obstacle="thread-summary-panel"] .text-token-foreground,
[data-summary-panel-variant="summary"].bg-surface-elevated-secondary :is(button, [data-slot="thread-summary-panel-item-label"], .text-token-foreground),
[data-heige-role="thread-summary-panel-surface"] button,
[data-heige-role="thread-summary-panel-surface"] [data-slot="thread-summary-panel-item-label"],
[data-heige-role="thread-summary-panel-surface"] .text-token-foreground {
  color: var(--heige-text) !important;
}

div.no-drag.pointer-events-auto button.bg-token-bg-fog {
  color: var(--heige-native-light-ink) !important;
}
${modeLabel === null ? "" : `
/* 当前模式入口使用主题品牌文本；保留原生按钮和下拉箭头的交互。 */
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="当前模式"] > span.truncate.font-openai-sans.font-semibold,
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="current mode" i] > span.truncate.font-openai-sans.font-semibold {
  overflow: visible !important;
  font-size: 0 !important;
}

.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="当前模式"] > span.truncate.font-openai-sans.font-semibold::before,
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="current mode" i] > span.truncate.font-openai-sans.font-semibold::before {
  content: ${copy(modeLabel)};
  display: inline-block;
  color: transparent !important;
  background: linear-gradient(90deg, ${modeLabelGradient});
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-family: ${modeLabelFontFamily} !important;
  font-size: 21px !important;
  font-style: italic;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: .01em;
  text-shadow:
    0 0 7px color-mix(in srgb, var(--heige-secondary) 62%, transparent),
    0 1px 0 rgba(255,255,255,.34);
  transform: skewX(-4deg);
}
`}${composerIndicator === null ? "" : `
/* 输入框底部主题状态条：由局部 DOM 观察器写入工作态和原生 context window 百分比。 */
.composer-surface-chrome > [data-heige-role="composer-indicator"],
[data-codex-composer-root] [data-composer-surface-variant] > [data-heige-role="composer-indicator"] {
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: 9px;
  width: clamp(180px, 42%, 360px);
  height: 42px;
  transform: translateX(-50%);
  pointer-events: none;
  contain: layout paint style;
}

.composer-surface-chrome > [data-heige-role="composer-indicator"] > [data-heige-role="composer-indicator-image"],
[data-codex-composer-root] [data-composer-surface-variant] > [data-heige-role="composer-indicator"] > [data-heige-role="composer-indicator-image"] {
  position: absolute;
  inset: 0 0 3px;
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
  transition: opacity 160ms ease-out;
}

[data-heige-role="composer-indicator-image"][data-heige-composer-layer="idle"] {
  background-image: url(${JSON.stringify(composerIdleDataUrl)});
  opacity: 1;
}

[data-heige-role="composer-indicator-image"][data-heige-composer-layer="working"] {
  background-image: url(${JSON.stringify(composerWorkingDataUrl)});
  opacity: 0;
  /* contain 后图片最大约 230px 宽：中央只保留人物，横线左右各内裁 20px；
   * 两个月牙外弧用独立的 15px 对称蒙版补回，避开紧邻月牙的静态频谱。 */
  -webkit-mask:
    linear-gradient(#000 0 0) center / min(10%, 17px) 100% no-repeat,
    linear-gradient(#000 0 0) calc(50% - min(47%, 106px)) 58% / min(8%, 15px) 44% no-repeat,
    linear-gradient(#000 0 0) calc(50% + min(47%, 106px)) 58% / min(8%, 15px) 44% no-repeat,
    linear-gradient(#000 0 0) bottom / 100% 42% no-repeat,
    linear-gradient(#000 0 0) center 58% / min(calc(90% - 40px), 167px) 4% no-repeat;
  mask:
    linear-gradient(#000 0 0) center / min(10%, 17px) 100% no-repeat,
    linear-gradient(#000 0 0) calc(50% - min(47%, 106px)) 58% / min(8%, 15px) 44% no-repeat,
    linear-gradient(#000 0 0) calc(50% + min(47%, 106px)) 58% / min(8%, 15px) 44% no-repeat,
    linear-gradient(#000 0 0) bottom / 100% 42% no-repeat,
    linear-gradient(#000 0 0) center 58% / min(calc(90% - 40px), 167px) 4% no-repeat;
}

${hasComposerFastIndicator ? `[data-heige-role="composer-indicator-image"][data-heige-composer-layer="fast-idle"] {
  background-image: url(${JSON.stringify(composerFastIdleDataUrl)});
  opacity: 0;
}

[data-heige-role="composer-indicator-image"][data-heige-composer-layer="fast-working"] {
  background-image: url(${JSON.stringify(composerFastWorkingDataUrl)});
  opacity: 0;
}
` : ""}

[data-heige-role="composer-indicator"][data-heige-task-state="working"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="idle"] {
  opacity: 0;
}

[data-heige-role="composer-indicator"][data-heige-task-state="working"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="working"] {
  opacity: 1;
}

${hasComposerFastIndicator ? `[data-heige-role="composer-indicator"][data-heige-fast-mode="on"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="idle"],
[data-heige-role="composer-indicator"][data-heige-fast-mode="on"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="working"] {
  opacity: 0;
}

[data-heige-role="composer-indicator"][data-heige-fast-mode="on"][data-heige-task-state="idle"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="fast-idle"],
[data-heige-role="composer-indicator"][data-heige-fast-mode="on"][data-heige-task-state="working"]
  > [data-heige-role="composer-indicator-image"][data-heige-composer-layer="fast-working"] {
  opacity: 1;
}
` : ""}

[data-heige-role="composer-spectrum"] {
  position: absolute;
  z-index: 1;
  top: 5px;
  left: 50%;
  width: 65%;
  height: 17px;
  transform: translateX(-50%);
  display: flex;
  justify-content: space-between;
  opacity: 0;
  transition: opacity 140ms ease-out;
}

[data-heige-role="composer-indicator"][data-heige-task-state="working"]
  > [data-heige-role="composer-spectrum"] {
  opacity: 1;
}

[data-heige-role="composer-spectrum-side"] {
  flex: 0 1 96px;
  width: 96px;
  max-width: 48%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  gap: 1px;
}

[data-heige-spectrum-side="left"] {
  flex-direction: row-reverse;
  position: relative;
  left: -4px;
}

[data-heige-spectrum-side="right"] {
  position: relative;
  right: -4px;
}

[data-heige-role="composer-spectrum-bar"] {
  flex: 1 1 0;
  min-width: 1px;
  height: 100%;
  border-radius: 2px;
  background: linear-gradient(
    to top,
    #F8DDE1 0%,
    #F4A3B0 25%,
    #E77B65 50%,
    #C85D38 75%,
    rgb(166 71 46 / 20%) 100%
  ) bottom / 100% 17px no-repeat;
  box-shadow: 0 0 .5px color-mix(in srgb, #E77B65 42%, transparent);
  opacity: .9;
  clip-path: inset(var(--heige-spectrum-low-inset) 0 0 round 2px);
  ${composerIndicator.animation === "none" ? "clip-path: inset(var(--heige-spectrum-peak-inset) 0 0 round 2px);" : ""}
}

${hasComposerFastIndicator ? `[data-heige-role="composer-indicator"][data-heige-fast-mode="on"]
  [data-heige-role="composer-spectrum-bar"] {
  background: linear-gradient(
    to top,
    #E391DF 0%,
    #C86DD3 25%,
    #9E6BD3 50%,
    #7458CA 75%,
    rgb(72 64 186 / 32%) 100%
  ) bottom / 100% 17px no-repeat;
  box-shadow: 0 0 1px color-mix(in srgb, #8A5CDA 58%, transparent);
}
` : ""}

${composerIndicator.animation === "spectrum-pulse" ? `[data-heige-role="composer-indicator"][data-heige-task-state="working"]
  [data-heige-role="composer-spectrum-bar"] {
  clip-path: inset(var(--heige-spectrum-live-inset) 0 0 round 2px);
  transition: clip-path 150ms ease-out, opacity 150ms ease-out;
}
` : ""}

[data-heige-role="composer-context-track"] {
  position: absolute;
  z-index: 2;
  left: 50%;
  top: calc(54% + 4.5px);
  width: calc(58% + 8px);
  max-width: calc(100% - 56px);
  height: 4px;
  transform: translate(-50%, -50%);
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--heige-text) 16%, transparent);
  opacity: ${composerIndicator.contextWindow ? ".92" : "0"};
}

[data-heige-role="composer-context-fill"] {
  display: block;
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--heige-accent), var(--heige-secondary));
  box-shadow: 0 0 7px color-mix(in srgb, var(--heige-secondary) 70%, transparent);
  transition: width 180ms ease-out;
}

[data-heige-role="composer-indicator"][data-heige-context-available="false"]
  > [data-heige-role="composer-context-track"] {
  opacity: 0;
}

${composerIndicator.animation === "spectrum-pulse" ? `@media (prefers-reduced-motion: reduce) {
  [data-heige-role="composer-spectrum-bar"] {
    transition: none !important;
    clip-path: inset(var(--heige-spectrum-mid-inset) 0 0 round 2px);
  }
}
` : ""}
`}${logoDataUrl === null ? "" : `
/* 侧栏工作区标题换品牌 Logo，按钮仍可点开模式切换 */
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="ChatGPT"] {
  background: url(${JSON.stringify(logoDataUrl)}) left center / contain no-repeat !important;
  width: 214px;
  height: 78px !important;
  margin: 4px 0 0;
}
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="ChatGPT"] > span,
.app-shell-left-panel button[aria-haspopup="menu"][aria-label*="ChatGPT"] > svg {
  visibility: hidden;
}
`}${polaroidDataUrl === null ? "" : `
/* 右下角拍立得挂件，点击穿透 */
body::after {
  content: "";
  position: fixed;
  right: 20px;
  bottom: 24px;
  width: 200px;
  height: 300px;
  background: url(${JSON.stringify(polaroidDataUrl)}) center / contain no-repeat;
  pointer-events: none;
  z-index: 15;
  filter: drop-shadow(0 12px 26px color-mix(in srgb, var(--heige-text) 24%, transparent));
}
`}`;
}
