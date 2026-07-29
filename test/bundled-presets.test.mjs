import assert from "node:assert/strict";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { loadTheme } from "../src/theme-schema.mjs";

const themesRoot = fileURLToPath(new URL("../themes", import.meta.url));
const requiredPresets = new Map([
  ["dragonball-nimbus", {
    name: "龙珠 · 筋斗云",
    previewFocus: { x: 72, y: 24 },
    thumbnailFocus: { x: 66, y: 31 },
    thumbnailZoom: 350,
    appearance: "light",
    colors: {
      surface: "#F3F7FF",
      text: "#14213D",
    },
  }],
  ["dragonball-super-saiyan", {
    name: "龙珠 · 超级赛亚人",
    previewFocus: { x: 67, y: 3 },
    thumbnailFocus: { x: 67, y: 15 },
    thumbnailZoom: 400,
    appearance: "light",
    colors: {
      surface: "#FFF8E8",
      text: "#282033",
    },
  }],
]);

test("every bundled preset validates and ships a real hero", async () => {
  const ids = (await readdir(themesRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  assert.ok(ids.includes("miku-488137"), "the Miku showcase preset must stay bundled");
  assert.ok(ids.length >= 9, `expected the full preset lineup, found ${ids.length}`);

  for (const [id, expected] of requiredPresets) {
    assert.ok(ids.includes(id), `${id}: preset must stay bundled`);
    const theme = await loadTheme(join(themesRoot, id));
    assert.equal(theme.manifest.name, expected.name);
    assert.deepEqual(theme.manifest.previewFocus, expected.previewFocus);
    assert.deepEqual(theme.manifest.thumbnailFocus, expected.thumbnailFocus);
    assert.equal(theme.manifest.thumbnailZoom, expected.thumbnailZoom);
    assert.equal(theme.manifest.appearance, expected.appearance);
    assert.equal(theme.manifest.colors.surface, expected.colors.surface);
    assert.equal(theme.manifest.colors.text, expected.colors.text);
    assert.equal(theme.assetMetadata.hero.width, 1600);
    assert.equal(theme.assetMetadata.hero.height, 900);
  }

  for (const id of ids) {
    const theme = await loadTheme(join(themesRoot, id));
    assert.equal(theme.manifest.id, id, `${id}: manifest id must match its directory`);
    const hero = await stat(theme.heroPath);
    assert.ok(hero.size > 10_000, `${id}: hero looks empty`);
    assert.ok(hero.size < 1_000_000, `${id}: hero too heavy for the switcher payload`);
  }

  const denia = await loadTheme(join(themesRoot, "denia-dark"));
  assert.equal(denia.manifest.cardOpacity, 60);
  assert.deepEqual(denia.manifest.composerIndicator, {
    enabled: true,
    idleImage: "composer-idle.webp",
    workingImage: "composer-working.webp",
    fastIdleImage: "composer-fast-idle.webp",
    fastWorkingImage: "composer-fast-idle.webp",
    animation: "spectrum-pulse",
    contextWindow: true,
  });
  assert.deepEqual(denia.assetMetadata.composerIdle, {
    mime: "image/webp",
    width: 607,
    height: 103,
  });
  assert.deepEqual(denia.assetMetadata.composerWorking, {
    mime: "image/webp",
    width: 607,
    height: 103,
  });
  assert.deepEqual(denia.assetMetadata.composerFastIdle, {
    mime: "image/webp",
    width: 607,
    height: 103,
  });
  assert.deepEqual(denia.assetMetadata.composerFastWorking, {
    mime: "image/webp",
    width: 607,
    height: 103,
  });

  const phoebe = await loadTheme(join(themesRoot, "phoebe-light"));
  assert.equal(phoebe.manifest.appearance, "light");
  assert.equal(phoebe.manifest.colors.accent, "#D6A54A");
  assert.equal(phoebe.manifest.colors.secondary, "#4E86B8");
  assert.equal(phoebe.manifest.composerIndicator, null);
  assert.deepEqual(phoebe.assetMetadata.hero, {
    mime: "image/webp",
    width: 1600,
    height: 900,
  });

  const cartethyia = await loadTheme(join(themesRoot, "cartethyia-light"));
  assert.equal(cartethyia.manifest.appearance, "light");
  assert.equal(cartethyia.manifest.colors.accent, "#65BFE8");
  assert.equal(cartethyia.manifest.colors.secondary, "#D7AD55");
  assert.deepEqual(cartethyia.manifest.copy, {
    tagline: "Cartethyia Codex",
    taglineFont: "gabriola",
    taglineGradient: "secondary-accent",
  });
  assert.equal(cartethyia.manifest.composerIndicator, null);
  assert.deepEqual(cartethyia.assetMetadata.hero, {
    mime: "image/webp",
    width: 1600,
    height: 900,
  });
});
