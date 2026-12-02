import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FACTIONS, TACTICAL_SECTORS, MISSIONS, CHARACTERS, ARSENAL } from '../data/world-data.js';
import { CHAPTERS } from '../data/chapters.js';
import { FACTION_EMBLEMS } from '../data/emblems.js';
import { WORLD_MAP_FEATURES } from '../data/world-map-paths.js';
import { SOUNDTRACK_TRACKS } from '../data/soundtrack.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(siteRoot, '..');

test('Canonical factions (nation, organization, united) exist with emblems, colors, dotted names, and 30s trailer timelines', () => {
  assert.deepEqual(
    FACTIONS.map((f) => f.id),
    ['nation', 'organization', 'united']
  );
  assert.deepEqual(
    FACTIONS.map((f) => f.name),
    ['N.A.T.I.O.N', 'O.R.G.A.N.I.Z.A.T.I.O.N', 'U.N.I.T.E.D']
  );
  for (const faction of FACTIONS) {
    assert.ok(FACTION_EMBLEMS[faction.id], `Missing SVG emblem for ${faction.id}`);
    assert.match(faction.color, /^#[0-9a-f]{6}$/i);
    assert.ok(faction.trailerBeats.length >= 4);
    assert.equal(faction.trailerBeats[0].startSec, 0);
    assert.equal(faction.trailerBeats[faction.trailerBeats.length - 1].endSec, 30);
    for (let i = 1; i < faction.trailerBeats.length; i++) {
      assert.equal(
        faction.trailerBeats[i].startSec,
        faction.trailerBeats[i - 1].endSec,
        `Trailer beat gap in ${faction.id}`
      );
    }
  }
});

test('Code-rendered vector map covers all 3 blocs including split Russia (Urals) and split India', () => {
  assert.ok(WORLD_MAP_FEATURES.length >= 180, `Expected >= 180 vector map features, got ${WORLD_MAP_FEATURES.length}`);
  const byId = new Map(WORLD_MAP_FEATURES.map((f) => [f.id, f]));
  assert.equal(byId.get('RUS-W')?.faction, 'organization');
  assert.equal(byId.get('RUS-E')?.faction, 'nation');
  assert.equal(byId.get('IND-W')?.faction, 'organization');
  assert.equal(byId.get('IND-E')?.faction, 'nation');
  assert.equal(byId.get('USA')?.faction, 'united');
  assert.equal(byId.get('BRA')?.faction, 'united');
  assert.equal(byId.get('AUS')?.faction, 'nation');
  assert.equal(byId.get('FRA')?.faction, 'organization');
  assert.equal(byId.get('EGY')?.faction, 'organization');
});

test('All 7+ tactical sectors carry Surface/Upper Sky-Ring telemetry and >= 46px mobile pin separation', () => {
  assert.ok(TACTICAL_SECTORS.length >= 7);
  const factionIds = new Set(FACTIONS.map((f) => f.id));
  for (const sector of TACTICAL_SECTORS) {
    assert.ok(factionIds.has(sector.controller), `Invalid controller on ${sector.id}`);
    assert.ok(sector.x >= 5 && sector.x <= 95, `x out of bounds on ${sector.id}`);
    assert.ok(sector.y >= 5 && sector.y <= 95, `y out of bounds on ${sector.id}`);
    assert.ok(sector.surface?.status && sector.surface?.brief);
    assert.ok(sector.upperSky?.status && sector.upperSky?.brief);
  }
  for (let i = 0; i < TACTICAL_SECTORS.length; i++) {
    for (let j = i + 1; j < TACTICAL_SECTORS.length; j++) {
      const a = TACTICAL_SECTORS[i];
      const b = TACTICAL_SECTORS[j];
      const dx = (a.x - b.x) * 3.47;
      const dy = (a.y - b.y) * 1.82;
      const dist = Math.hypot(dx, dy);
      assert.ok(dist >= 46, `Sector pins ${a.id} and ${b.id} too close on 390px mobile (${dist.toFixed(1)}px)`);
    }
  }
});

test('Site UI and content modules are 100% English with zero Vietnamese diacritics or mojibake', async () => {
  const viPattern = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const mojibakePattern = /Â·|Â°|â€|â€“/;
  const filesToCheck = ['index.html', 'scripts/app.js', 'scripts/soundtrack.js', 'data/world-data.js', 'data/soundtrack.js', 'data/chapters.js', 'data/emblems.js'];
  for (const rel of filesToCheck) {
    const content = await fs.readFile(path.join(siteRoot, rel), 'utf8');
    const match = content.match(viPattern);
    assert.equal(match, null, `Found non-English Vietnamese character "${match?.[0]}" in ${rel}`);
    const bad = content.match(mojibakePattern);
    assert.equal(bad, null, `Found UTF-8 mojibake "${bad?.[0]}" in ${rel}`);
  }
});

test('Every faction has >= 3 missions and >= 3 characters with valid chapter/sector links', () => {
  const sectorIds = new Set(TACTICAL_SECTORS.map((s) => s.id));
  const chapterIds = new Set(CHAPTERS.map((c) => c.id));

  for (const faction of FACTIONS) {
    const missions = MISSIONS[faction.id] || [];
    const chars = CHARACTERS[faction.id] || [];
    assert.ok(missions.length >= 3, `Expected >= 3 missions for ${faction.id}`);
    assert.ok(chars.length >= 3, `Expected >= 3 characters for ${faction.id}`);
    for (const m of missions) {
      assert.ok(sectorIds.has(m.sectorId), `Unknown sectorId ${m.sectorId} on ${m.id}`);
      assert.ok(chapterIds.has(m.chapterId), `Unknown chapterId ${m.chapterId} on ${m.id}`);
    }
  }
});

test('Every faction has >= 6 Arsenal assets covering Ground, Air & Naval, and Structures', () => {
  for (const faction of FACTIONS) {
    const items = ARSENAL[faction.id] || [];
    assert.ok(items.length >= 6, `Expected >= 6 arsenal items for ${faction.id}`);
    const cats = new Set(items.map((i) => i.category));
    assert.ok(cats.has('ground') && cats.has('air-naval') && cats.has('structures'));
    for (const item of items) {
      assert.equal(item.stats.length, 3);
      for (const st of item.stats) {
        assert.ok(st.value >= 0 && st.value <= 100, `Stat out of bounds on ${item.id}`);
      }
    }
  }
});

test('Cover wallpaper and key art assets exist on disk (> 20KB each)', async () => {
  const requiredAssets = [
    'assets/entry-wallpaper.jpg',
    'assets/faction-meridian.jpg',
    'assets/faction-aegis.jpg',
    'assets/faction-solaris.jpg',
    'assets/earth-tactical-map.jpg',
  ];
  for (const rel of requiredAssets) {
    const stat = await fs.stat(path.join(siteRoot, rel));
    assert.ok(stat.size > 20 * 1024, `Asset ${rel} unexpectedly small: ${stat.size}`);
  }
});

test('Offline Three.js WebGL & Motion.dev bundles and FX modules are wired', async () => {
  const vendorModules = [
    { rel: 'vendor/three/three.module.js', minBytes: 400 * 1024 },
    { rel: 'vendor/three/three.core.js', minBytes: 900 * 1024 },
    { rel: 'vendor/motion/motion.js', minBytes: 50 * 1024 },
    { rel: 'scripts/three-hero.js', minBytes: 1024 },
    { rel: 'scripts/motion-fx.js', minBytes: 1024 },
    { rel: 'scripts/cursor-fx.js', minBytes: 1024 },
  ];
  for (const mod of vendorModules) {
    const stat = await fs.stat(path.join(siteRoot, mod.rel));
    assert.ok(stat.size >= mod.minBytes, `${mod.rel} unexpectedly small: ${stat.size}`);
  }
  const indexHtml = await fs.readFile(path.join(siteRoot, 'index.html'), 'utf8');
  assert.match(indexHtml, /<script src="\.\/vendor\/motion\/motion\.js"><\/script>/);
  const threeHero = await fs.readFile(path.join(siteRoot, 'scripts/three-hero.js'), 'utf8');
  assert.match(threeHero, /from '\.\.\/vendor\/three\/three\.module\.js'/);
  assert.doesNotMatch(threeHero, /TorusGeometry/);
});

test('All skills listed in references/skills-capabilities.json exist with valid SKILL.md frontmatter', async () => {
  const raw = await fs.readFile(path.join(repoRoot, 'references/skills-capabilities.json'), 'utf8');
  const registry = JSON.parse(raw);
  assert.ok(Array.isArray(registry.skills) && registry.skills.length >= 10);
  for (const skill of registry.skills) {
    const skillMdPath = path.join(repoRoot, skill.path, 'SKILL.md');
    const content = await fs.readFile(skillMdPath, 'utf8');
    assert.match(content, /^---\r?\n[\s\S]*?name:\s*\S+[\s\S]*?---/, `Missing frontmatter in ${skill.path}/SKILL.md`);
  }
});

test('Broadcast Soundtrack Deck includes Bewitched and 11 embeddable Mental Omega + RA3 Uprising themes', async () => {
  assert.equal(SOUNDTRACK_TRACKS.length, 12);
  const byId = new Map(SOUNDTRACK_TRACKS.map((t) => [t.id, t]));
  assert.equal(byId.get('bewitched')?.youtubeId, 'WaG-3w3ZkrU');
  assert.equal(byId.get('ra3-uprising')?.youtubeId, 'FC0WSu-bqBc');
  assert.equal(byId.get('soviet-march')?.youtubeId, 'VbJ4dcNzytc');
  assert.equal(byId.get('stormbringer')?.youtubeId, '6MzXNTP5SS8');
  assert.equal(byId.get('hell-march-3')?.youtubeId, '7CQbtzINjeQ');
  assert.equal(byId.get('grinder-2')?.youtubeId, 'ZBfnVsFcGyU');
  assert.equal(byId.get('yuriko-theme')?.youtubeId, 'NVv04q8qnMM');
  assert.equal(byId.get('yuriko-combat')?.youtubeId, 'hyQITBla0sI');
  assert.equal(SOUNDTRACK_TRACKS.filter((t) => t.series === 'mental-omega').length, 6);
  assert.equal(SOUNDTRACK_TRACKS.filter((t) => t.series === 'ra3-uprising').length, 6);
  const deckSource = await fs.readFile(path.join(siteRoot, 'scripts/soundtrack.js'), 'utf8');
  assert.ok(deckSource.length >= 1024, `soundtrack.js unexpectedly small: ${deckSource.length}`);
  assert.match(deckSource, /strict-origin-when-cross-origin/);
  assert.match(deckSource, /autoplay/);
  assert.doesNotMatch(deckSource, /width:\s*'1'/);
  const appSource = await fs.readFile(path.join(siteRoot, 'scripts/app.js'), 'utf8');
  assert.doesNotMatch(appSource, /CH-03 \/\/ LIVE INTERFERENCE/);
});
