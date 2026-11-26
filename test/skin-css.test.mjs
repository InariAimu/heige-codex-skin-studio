import assert from "node:assert/strict";
import test from "node:test";

import { buildSkinCss } from "../src/skin-css.mjs";

test("builds one fast generic skin from a theme and image data URL", () => {
  const css = buildSkinCss({
    theme: {
      id: "miku-488137",
      colors: { accent: "#19c9e5", secondary: "#ed6ec1", surface: "#f5f6fc", text: "#122c60" },
      copy: {
        brand: "Miku Codex",
        headline: "一起创造吧",
        tagline: "Denia",
        taglineFont: "gabriola",
        taglineGradient: "secondary-accent",
      },
    },
    heroDataUrl: "data:image/webp;base64,AAAA",
  });

  assert.match(css, /HEIGE_CODEX_SKIN:miku-488137/);
  assert.match(css, /data:image\/webp;base64,AAAA/);
  assert.match(
    css,
    /\.app-shell-left-panel\s*\{[^}]*background:\s*transparent\s*!important[^}]*border-right-color:\s*transparent\s*!important[^}]*backdrop-filter:\s*none\s*!important/s,
  );
  assert.match(
    css,
    /:root\[data-codex-window-type="electron"\]\s+\[data-app-shell-frame\]\[data-app-shell-page-surface="true"\]\s*\{[^}]*background:\s*transparent\s*!important/s,
    "26.1117 的桌面页面框架不能遮住皮肤背景",
  );
  assert.match(
    css,
    /:root\[data-codex-window-type="electron"\]\s+\[data-app-shell-workspace\]\s*>\s*\[data-app-shell-surface-backing="true"\]\s*\{\s*background-color:\s*transparent\s*!important\s*;\s*\}/,
    "26.1117 的工作区底板必须透出壁纸，同时保留原生边框",
  );
  assert.match(
    css,
    /\.main-surface,\s*\.browser-main-surface,\s*\[data-app-shell-main-surface\]\s*\{[^}]*background:\s*linear-gradient\(180deg,\s*transparent 0 40%,\s*color-mix\(in srgb, var\(--heige-surface\) 74%, transparent\) 100%\)\s*!important/s,
    "26.818 的主内容面改用稳定 data 属性；保留旧 class 以兼容 26.715",
  );
  assert.match(
    css,
    /\[data-app-shell-focus-area="main"\]\s*>\s*div\s*>\s*\[class~="electron:bg-surface"\]\s*\{[^}]*background:\s*transparent\s*!important/s,
    "26.818 在主内容面内部新增了整屏 electron:bg-surface，必须一并透明化",
  );
  assert.doesNotMatch(
    css,
    /_MainContent(?:Surface|Viewport|Frame)_[a-z0-9_]+/i,
    "不得依赖 26.818 构建时生成的 CSS Modules 哈希类名",
  );
  assert.match(
    css,
    /\.composer-surface-chrome,\s*\[data-codex-composer-root\]\s+\[data-composer-surface-variant\],/,
    "26.818 composer 表面改用稳定 data-composer-surface-variant",
  );
  assert.match(
    css,
    /linear-gradient\(90deg,\s*color-mix\(in srgb, var\(--heige-surface\) 80%, transparent\) 0 22%, transparent 46%\)/,
  );
  assert.match(
    css,
    /aria-label\*="当前模式"[^}]*font-size:\s*0\s*!important/s,
  );
  assert.match(
    css,
    /aria-label\*="当前模式"[^}]*::before[^}]*content:\s*"Denia"[^}]*color:\s*transparent\s*!important[^}]*linear-gradient\(90deg, var\(--heige-secondary\), var\(--heige-accent\)\)[^}]*background-clip:\s*text[^}]*font-family:\s*Gabriola,\s*"Segoe Script"/s,
  );
  assert.match(
    css,
    /\[data-local-conversation-final-assistant\],\s*\[data-response-annotation-conversation\]\s*\{[^}]*background:\s*transparent[^}]*box-shadow:\s*none/s,
  );
  assert.match(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\]\s*\{[^}]*var\(--heige-surface\) 90%/s,
  );
  assert.doesNotMatch(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-local-conversation-final-assistant\]\s*\{/,
  );
  assert.match(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\]\s*\{[^}]*box-sizing:\s*border-box[^}]*border-radius:\s*22px[^}]*padding:\s*14px 16px 12px/s,
  );
  assert.match(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\]\s*\{[^}]*box-shadow:\s*none[^}]*backdrop-filter:\s*none/s,
  );
  assert.doesNotMatch(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\]\s*\{[^}]*backdrop-filter:\s*blur/s,
  );
  assert.match(
    css,
    /\.composer-surface-chrome,[\s\S]*background:\s*color-mix\(in srgb, var\(--heige-surface\) 80%, transparent\)/,
  );
  assert.match(
    css,
    /\.composer-surface-chrome,[\s\S]*backdrop-filter:\s*blur\(8px\)/,
    "气泡/输入框模糊半径上限 8px：盖在流式内容上的大模糊是卡顿主因",
  );
  assert.doesNotMatch(
    css,
    /background-attachment:\s*fixed|no-repeat\s+fixed/,
    "皮肤背景禁用 fixed 附着：滚动/流式 relayout 会强制整视口逐帧重绘",
  );
  assert.doesNotMatch(
    css,
    /\.composer-surface-chrome,[\s\S]*\[data-local-conversation-final-assistant\],[\s\S]*var\(--heige-surface\) 88%/,
  );
  assert.match(css, /pointer-events:\s*none/);
  assert.match(
    css,
    /\[data-app-action-sidebar-thread-active="false"\]\s+svg\[class\*="pr-status-dot-color"\]\s*\{[^}]*opacity:\s*0/s,
  );
  assert.match(
    css,
    /\[data-app-action-sidebar-thread-active="false"\]:hover\s+svg\[class\*="pr-status-dot-color"\]\s*\{[^}]*opacity:\s*1/s,
  );
  assert.doesNotMatch(
    css,
    /:has\(/,
    "皮肤样式禁用 :has()，流式输出高频 DOM 变更下反向失效扫描代价过高",
  );
  assert.match(css, /--heige-native-light-ink:\s*#172033/);
  assert.match(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s*\{[^}]*color:\s*var\(--heige-text\)\s*!important[^}]*background:\s*transparent\s*!important[^}]*border:\s*0\s*!important/s,
  );
  assert.match(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s*>\s*div\s*>\s*div\.bg-token-dropdown-background\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--heige-surface\) 90%, transparent\)\s*!important[^}]*border:\s*1px solid color-mix\(in srgb, var\(--heige-accent\) 18%, transparent\)\s*!important[^}]*box-shadow:\s*none\s*!important[^}]*backdrop-filter:\s*none\s*!important/s,
  );
  assert.match(
    css,
    /\[data-summary-panel-variant="summary"\]\.bg-surface-elevated-secondary,\s*\[data-heige-role="thread-summary-panel-surface"\]\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--heige-surface\) 90%, transparent\)\s*!important[^}]*border:\s*1px solid color-mix\(in srgb, var\(--heige-accent\) 18%, transparent\)\s*!important[^}]*box-shadow:\s*none\s*!important/s,
    "26.1117 直接匹配多个面板，旧版仍能通过运行时标记着色",
  );
  assert.match(
    css,
    /\[data-summary-panel-variant="summary"\]\.bg-surface-elevated-secondary\s+:is\(button,\s*\[data-slot="thread-summary-panel-item-label"\],\s*\.text-token-foreground\)[^}]*\{[^}]*color:\s*var\(--heige-text\)\s*!important/s,
  );
  assert.match(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s+header\.bg-token-dropdown-background\s*\{[^}]*background:\s*transparent\s*!important/s,
  );
  assert.match(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s+button,[\s\S]*\[data-pip-obstacle="thread-summary-panel"\]\s+\.text-fade-truncate,[\s\S]*\[data-pip-obstacle="thread-summary-panel"\]\s+\.text-token-foreground,[\s\S]*?\{[^}]*color:\s*var\(--heige-text\)\s*!important/s,
  );
  assert.match(
    css,
    /\[data-heige-role="thread-summary-panel-surface"\]\s+button,[\s\S]*\[data-slot="thread-summary-panel-item-label"\][\s\S]*color:\s*var\(--heige-text\)\s*!important/s,
  );
  assert.match(
    css,
    /div\.no-drag\.pointer-events-auto\s+button\.bg-token-bg-fog\s*\{[^}]*color:\s*var\(--heige-native-light-ink\)\s*!important/s,
  );
  assert.doesNotMatch(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s+\*\s*\{/,
    "原生浅色面板不得用通配规则覆盖增删统计等语义颜色",
  );
  assert.doesNotMatch(css, /https?:\/\//);
});

test("rejects invalid colors instead of emitting arbitrary CSS", () => {
  assert.throws(
    () => buildSkinCss({ theme: { id: "bad", colors: { accent: "red;display:none" } }, heroDataUrl: "data:image/png;base64,AA" }),
    /颜色/,
  );
});

test("uses the default safe tagline font preset and rejects unknown presets", () => {
  const heroDataUrl = "data:image/png;base64,AA";
  const css = buildSkinCss({
    theme: { id: "default-font", copy: { tagline: "Castorice" } },
    heroDataUrl,
  });
  assert.match(css, /font-family:\s*"Brush Script MT",\s*"Segoe Script"/);
  assert.throws(
    () => buildSkinCss({
      theme: { id: "bad-font", copy: { tagline: "Bad", taglineFont: "serif;display:none" } },
      heroDataUrl,
    }),
    /无效 tagline 字体预设/,
  );
  assert.throws(
    () => buildSkinCss({
      theme: { id: "bad-gradient", copy: { tagline: "Bad", taglineGradient: "raw-css" } },
      heroDataUrl,
    }),
    /无效 tagline 渐变预设/,
  );
});

test("builds a safe composer indicator with context progress and spectrum animation", () => {
  const css = buildSkinCss({
    theme: {
      id: "denia-dark",
      composerIndicator: {
        enabled: true,
        idleImage: "composer-idle.webp",
        workingImage: "composer-working.webp",
        fastIdleImage: "composer-fast-idle.webp",
        fastWorkingImage: "composer-fast-working.webp",
        animation: "spectrum-pulse",
        contextWindow: true,
      },
    },
    heroDataUrl: "data:image/webp;base64,AAAA",
    composerIdleDataUrl: "data:image/webp;base64,SUQ=",
    composerWorkingDataUrl: "data:image/webp;base64,V09SSw==",
    composerFastIdleDataUrl: "data:image/webp;base64,RkFTVElETEU=",
    composerFastWorkingDataUrl: "data:image/webp;base64,RkFTVFdPUks=",
  });
  assert.match(css, /data-heige-role="composer-indicator"/);
  assert.match(css, /bottom: 9px/);
  assert.match(css, /data-heige-composer-layer="idle"/);
  assert.match(css, /data:image\/webp;base64,SUQ=/);
  assert.match(css, /data:image\/webp;base64,V09SSw==/);
  assert.match(css, /data-heige-composer-layer="fast-idle"/);
  assert.match(css, /data-heige-composer-layer="fast-working"/);
  assert.match(css, /data-heige-fast-mode="on"/);
  assert.match(css, /data:image\/webp;base64,RkFTVElETEU=/);
  assert.match(css, /data:image\/webp;base64,RkFTVFdPUks=/);
  assert.match(css, /data-heige-fast-mode="on"[^}]*composer-spectrum-bar[^}]*#E391DF 0%[^}]*#C86DD3 25%[^}]*#9E6BD3 50%[^}]*#7458CA 75%[^}]*rgb\(72 64 186 \/ 32%\) 100%/s);
  assert.match(css, /#8A5CDA 58%/);
  assert.doesNotMatch(css, /@keyframes heige-spectrum-bar/);
  assert.match(css, /data-heige-role="composer-spectrum-bar"/);
  assert.match(css, /data-heige-spectrum-side="left"[^}]*flex-direction: row-reverse/s);
  assert.doesNotMatch(css, /data-heige-spectrum-side="(?:left|right)"[^}]*translateX/s);
  assert.match(css, /data-heige-spectrum-side="left"[^}]*left: -4px/s);
  assert.match(css, /data-heige-spectrum-side="right"[^}]*right: -4px/s);
  assert.match(css, /width: calc\(58% \+ 8px\)/);
  assert.match(css, /max-width: calc\(100% - 56px\)/);
  assert.match(css, /height: 4px/);
  assert.match(css, /top: calc\(54% \+ 4\.5px\)/);
  assert.match(css, /center \/ min\(10%, 17px\) 100% no-repeat/);
  assert.match(css, /calc\(50% - min\(47%, 106px\)\) 58% \/ min\(8%, 15px\) 44% no-repeat/);
  assert.match(css, /calc\(50% \+ min\(47%, 106px\)\) 58% \/ min\(8%, 15px\) 44% no-repeat/);
  assert.match(css, /min\(calc\(90% - 40px\), 167px\) 4% no-repeat/);
  assert.match(css, /width: 65%/);
  assert.match(css, /height: 17px/);
  assert.match(css, /top: 5px/);
  assert.match(css, /flex: 0 1 96px/);
  assert.match(css, /width: 96px/);
  assert.match(css, /border-radius: 2px/);
  assert.match(css, /clip-path: inset\(var\(--heige-spectrum-low-inset\) 0 0 round 2px\)/);
  assert.match(css, /clip-path: inset\(var\(--heige-spectrum-live-inset\) 0 0 round 2px\)/);
  assert.match(css, /transition: clip-path 150ms ease-out/);
  assert.doesNotMatch(css, /@property --heige-wave|sin\(/);
  assert.doesNotMatch(css, /translateY\(/);
  assert.match(css, /#F8DDE1 0%,[^}]*#F4A3B0 25%,[^}]*#E77B65 50%,[^}]*#C85D38 75%,[^}]*rgb\(166 71 46 \/ 20%\) 100%[^}]*bottom \/ 100% 17px no-repeat/s);
  assert.match(css, /gap: 1px/);
  assert.match(css, /0 0 \.5px color-mix\(in srgb, #E77B65 42%, transparent\)/);
  assert.doesNotMatch(css, /scaleY\(1\.06\)/);
  assert.match(css, /data-heige-role="composer-context-fill"/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(css, /:has\(/);

  assert.throws(
    () => buildSkinCss({
      theme: {
        id: "bad-indicator",
        composerIndicator: {
          enabled: true,
          idleImage: "idle.webp",
          workingImage: "working.webp",
          animation: "url(evil)",
          contextWindow: true,
        },
      },
      heroDataUrl: "data:image/webp;base64,AAAA",
      composerIdleDataUrl: "data:image/webp;base64,SUQ=",
      composerWorkingDataUrl: "data:image/webp;base64,V09SSw==",
    }),
    /composerIndicator/,
  );

  const disabledCss = buildSkinCss({
    theme: {
      id: "disabled-indicator",
      composerIndicator: {
        enabled: false,
        idleImage: "idle.webp",
        workingImage: "working.webp",
        animation: "spectrum-pulse",
        contextWindow: true,
      },
    },
    heroDataUrl: "data:image/webp;base64,AAAA",
  });
  assert.doesNotMatch(disabledCss, /data-heige-role="composer-indicator"/);
});

test("uses a theme-specific card opacity for readability and environment cards", () => {
  const css = buildSkinCss({
    theme: { id: "denia-dark", cardOpacity: 94 },
    heroDataUrl: "data:image/webp;base64,AAAA",
  });
  assert.match(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-content-search-unit-key\$=":assistant"\]\s*>\s*\.group,\s*:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\]\s*\{[^}]*var\(--heige-surface\) 94%, transparent/,
    "ChatGPT 与 Codex 回复共用阅读增强开关和主题卡片透明度",
  );
  assert.match(
    css,
    /:root\[data-heige-readability="on"\]\s+\[data-response-annotation-conversation\][\s\S]*?var\(--heige-surface\) 94%, transparent/,
  );
  assert.match(
    css,
    /\[data-pip-obstacle="thread-summary-panel"\]\s*>\s*div\s*>\s*div\.bg-token-dropdown-background[\s\S]*?var\(--heige-surface\) 94%, transparent/,
  );
  assert.match(
    css,
    /\[data-heige-role="thread-summary-panel-surface"\][\s\S]*?var\(--heige-surface\) 94%, transparent/,
  );
  assert.throws(
    () => buildSkinCss({
      theme: { id: "bad-opacity", cardOpacity: 94.5 },
      heroDataUrl: "data:image/webp;base64,AAAA",
    }),
    /cardOpacity/,
  );
});

test("rejects 5 and 7 digit hex colors that CSS cannot parse", () => {
  const hero = "data:image/png;base64,iVBORw0KGgo=";
  for (const bad of ["#12345", "#1234567"]) {
    assert.throws(
      () => buildSkinCss({ theme: { id: "t", colors: { accent: bad } }, heroDataUrl: hero }),
      /无效主题颜色/,
      `${bad} 应被拒绝`,
    );
  }
  for (const good of ["#123", "#1234", "#123456", "#12345678"]) {
    assert.doesNotThrow(
      () => buildSkinCss({ theme: { id: "t", colors: { accent: good } }, heroDataUrl: hero }),
      `${good} 应通过`,
    );
  }
});
