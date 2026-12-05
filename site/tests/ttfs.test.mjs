import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { TextDecoder } from 'node:util';

import { FACTIONS, CHARACTERS } from '../data/world-data.js';
import { CITIES } from '../data/cities-data.js';
import { SOLAR_PLANETS, SPACE_FLEETS } from '../data/solar-data.js';
import { TECH_ICONS } from '../data/tech-icons.js';
import { TECH_TREES, getTechTreeForFaction } from '../data/tech-tree-data.js';
import {
  ARSENAL_CATEGORIES,
  ARSENAL_DATA,
  getSpecialUnits,
  getSpecialConstructions,
} from '../data/arsenal-data.js';
import { MISSIONS_DATA } from '../data/missions-data.js';
import { CHAPTERS } from '../data/chapters.js';
import { FACTION_EMBLEMS } from '../data/emblems.js';
import { WORLD_MAP_FEATURES } from '../data/world-map-paths.js';
import { HERO_BATTLE_SLIDES } from '../data/hero-gallery.js';
import { FACTION_DOCTRINE_GALLERIES, getFactionGallery } from '../data/faction-gallery.js';
import { SOUNDTRACK_TRACKS } from '../data/soundtrack-data.js';
import { parseMarkdown, renderMarkdown } from '../scripts/md-importer.js';

const siteRoot = fileURLToPath(new URL('../', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const factions = ['nation', 'organization', 'united'];
const arsenalCounts = {
  infantry: 8,
  artillery: 7,
  aircraft: 8,
  naval: 7,
  constructions: 12,
};
const imageExtension = /\.(?:avif|gif|jpe?g|png|webp)$/i;
const utf8 = new TextDecoder('utf-8', { fatal: true });

function readUtf8(path) {
  try {
    return utf8.decode(readFileSync(path));
  } catch (error) {
    assert.fail(path + ' must be readable, valid UTF-8 (' + error.message + ')');
  }
}

function filesUnder(root, include) {
  const files = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...filesUnder(path, include));
    } else if (entry.isFile() && include(path)) {
      files.push(path);
    }
  }
  return files.sort();
}

function sourceFiles() {
  return [
    join(siteRoot, 'index.html'),
    ...filesUnder(join(siteRoot, 'data'), (path) => path.endsWith('.js')),
    ...filesUnder(join(siteRoot, 'scripts'), (path) => path.endsWith('.js')),
    ...filesUnder(join(siteRoot, 'styles'), (path) => path.endsWith('.css')),
  ];
}

function assertNoMatch(source, pattern, path, description) {
  const match = source.match(pattern);
  if (match) {
    const line = source.slice(0, match.index).split('\n').length;
    assert.fail(relative(siteRoot, path) + ':' + line + ' contains ' + description +
      ' (' + JSON.stringify(match[0]) + ')');
  }
}

function values(collection, label) {
  assert.ok(collection && typeof collection === 'object', label + ' must be a collection');
  return Object.values(collection);
}

function factionOf(record) {
  const faction = record.factionId ?? record.faction ?? record.owner ??
    record.ownerId ?? record.controlledBy ?? record.alignment;
  return faction && typeof faction === 'object' ? faction.id : faction;
}

function factionEntry(registry, faction) {
  return Array.isArray(registry)
    ? registry.find((record) => (factionOf(record) ?? record.id) === faction)
    : registry[faction];
}

function assertContent(value, label) {
  if (typeof value === 'string') {
    assert.ok(value.trim(), label + ' must contain text');
  } else {
    assert.ok(values(value, label).length > 0, label + ' must contain entries');
  }
}

function assertRange(value, min, max, label) {
  assert.ok(Number.isFinite(value) && value >= min && value <= max,
    label + ' must be within ' + min + '..' + max + ' (received ' + value + ')');
}

function uniqueIds(records, label) {
  const ids = records.map(({ id }) => id);
  for (const id of ids) {
    assert.ok((typeof id === 'string' && id.trim()) || Number.isInteger(id),
      label + ' entries must have IDs');
  }
  assert.equal(new Set(ids).size, ids.length, label + ' IDs must be unique');
  return new Set(ids);
}

function assetPath(reference, label) {
  assert.equal(typeof reference, 'string', label + ' must provide an asset path');
  const path = reference.split(/[?#]/, 1)[0].replace(/^(?:\.\.\/|\.\/|\/)/, '');
  assert.match(path, /^assets\/[^\\]+$/, label + ' must use a local asset');
  assert.ok(!path.split('/').includes('..'), label + ' must stay within assets/');
  return path;
}

function imagePath(reference, label) {
  const path = assetPath(reference, label);
  assert.match(path, imageExtension, label + ' must use an image file');
  return path;
}

function seconds(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return undefined;
  const timestamp = value.trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)\s*s?$/i);
  return timestamp ? Number(timestamp[1] ?? 0) * 60 + Number(timestamp[2]) : undefined;
}

function trailerTiming(entry) {
  const cue = typeof entry === 'string' ? { time: entry } : entry;
  const time = cue.time ?? cue.timestamp ?? cue.range;
  const [start, end] = typeof time === 'string'
    ? time.split(/\s*(?:[-–—]|\bto\b)\s*/i)
    : [time];
  return {
    start: seconds(cue.start ?? cue.startAt ?? cue.startSec ?? cue.startSeconds ?? cue.from ?? cue.at ?? cue.t ?? start),
    end: seconds(cue.end ?? cue.endAt ?? cue.endSec ?? cue.endSeconds ?? cue.to ?? end),
    duration: seconds(cue.duration ?? cue.durationSeconds ?? cue.seconds),
  };
}

function assertTrailer(faction, id) {
  const trailer = faction.trailer ?? faction.trailerTimeline ?? faction.trailerBeats;
  const timeline = Array.isArray(trailer) ? trailer
    : trailer?.timeline ?? trailer?.scenes ?? trailer?.segments ?? trailer?.beats ?? trailer?.shots;
  assert.ok(Array.isArray(timeline) && timeline.length > 0, id + ' must define a trailer timeline');
  const declared = seconds(trailer.duration ?? trailer.durationSeconds ?? trailer.lengthSeconds ??
    faction.trailerDuration ?? faction.trailerDurationSeconds);
  if (declared !== undefined) {
    assert.equal(declared, 30, id + ' declared trailer duration');
  }
  const timings = timeline.map(trailerTiming);
  let end = 0;
  for (const [index, cue] of timings.entries()) {
    const label = id + ' trailer cue ' + (index + 1);
    const start = cue.start ?? end;
    const next = timings[index + 1]?.start;
    const stop = cue.end ?? (cue.duration === undefined ? next ?? declared : start + cue.duration);
    assert.equal(start, end, label + ' must begin where the previous cue ended');
    assertRange(stop, start, 30, label + ' end');
    assert.ok(stop > start, label + ' must have a positive duration');
    if (cue.duration !== undefined) {
      assert.equal(stop - start, cue.duration, label + ' duration');
    }
    end = stop;
  }
  assert.equal(end, 30, id + ' trailer timeline must end at 30 seconds');
}

function assertSvg(emblem, faction) {
  let svg = typeof emblem === 'string' ? emblem
    : emblem?.svg ?? emblem?.markup ?? emblem?.src ?? emblem?.path;
  assert.equal(typeof svg, 'string', faction + ' must have an SVG emblem');
  if (/^data:image\/svg\+xml\b/i.test(svg)) {
    const comma = svg.indexOf(',');
    assert.ok(comma > 0, faction + ' emblem must have a data URI payload');
    const payload = svg.slice(comma + 1);
    svg = /;base64$/i.test(svg.slice(0, comma))
      ? Buffer.from(payload, 'base64').toString('utf8')
      : decodeURIComponent(payload);
  } else if (/\.svg(?:[?#].*)?$/i.test(svg)) {
    svg = readUtf8(join(siteRoot, assetPath(svg, faction + ' emblem')));
  }
  assert.match(svg, /<svg\b[^>]*(?:\/>|>[\s\S]*<\/svg\s*>)/i, faction + ' emblem SVG');
}

function hasVSource(city) {
  if (typeof city.vSourceYield === 'number') return city.vSourceYield > 0;
  const source = city.hasVSource ?? city.isVSourceCity ?? city.isVSource ?? city.vSource ??
    city.vSourceSite ?? city.vSourceStatus;
  if (typeof source === 'string') {
    return !/^(?:\s*|0|false|none|no(?:\s+v[- ]source)?|non[- ]v[- ]source|absent|inactive|n\/a)$/i
      .test(source.trim());
  }
  if (source && typeof source === 'object') {
    return source.present ?? source.active ?? source.enabled ?? Object.keys(source).length > 0;
  }
  if (source !== undefined) return Boolean(source);
  const resources = [city.resource, city.resources, city.resourceType, city.tags, city.features];
  return /\bv[\s-]?source\b/i.test(JSON.stringify(resources));
}

function missionsFor(faction) {
  if (Array.isArray(MISSIONS_DATA)) {
    return MISSIONS_DATA.filter((mission) => factionOf(mission) === faction);
  }
  const group = MISSIONS_DATA[faction];
  return values(group?.missions ?? group, faction + ' missions');
}

function arsenalFor(faction) {
  const group = Array.isArray(ARSENAL_DATA)
    ? ARSENAL_DATA.filter((item) => factionOf(item) === faction)
    : ARSENAL_DATA[faction];
  const items = group?.items ?? group;
  assert.ok(items, faction + ' must have an arsenal');
  if (Array.isArray(items)) {
    return items.map((item) => ({ item, category: item.categoryId ?? item.category }));
  }
  return Object.entries(items).flatMap(([category, categoryItems]) =>
    values(categoryItems, faction + ' ' + category).map((item) => ({
      item,
      category: item.categoryId ?? item.category ?? category,
    })));
}

test('canonical factions have dotted names, hex colors, SVG emblems and 30-second trailers', () => {
  const ids = Array.isArray(FACTIONS)
    ? FACTIONS.map((faction) => faction.id ?? factionOf(faction))
    : Object.keys(FACTIONS);
  assert.deepEqual(ids.sort(), [...factions].sort());
  assert.ok(values(CHARACTERS, 'characters').length > 0, 'world data must include characters');
  for (const id of factions) {
    const faction = factionEntry(FACTIONS, id);
    const dotted = new RegExp('\\b' + id.split('').join('\\.') + '\\.?(?![\\w.])', 'i');
    const names = [faction.dottedName, faction.name, faction.displayName, faction.shortName,
      faction.label, faction.fullName, faction.title, faction.acronym];
    assert.ok(names.some((name) => typeof name === 'string' && dotted.test(name)),
      id + ' must use its dotted canonical name');
    const color = faction.color ?? faction.accent ?? faction.accentColor ?? faction.primaryColor ??
      faction.phosphor ?? faction.colors?.primary ?? faction.palette?.accent ?? faction.theme?.accent;
    assert.equal(typeof color, 'string', id + ' must define a faction color');
    assert.match(color, /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i, id + ' faction color');
    assertSvg(factionEntry(FACTION_EMBLEMS, id), id);
    assertTrailer(faction, id);
  }
});

test('the vector map has at least 180 features and assigns the canonical territories', () => {
  assert.ok(WORLD_MAP_FEATURES.length >= 180);
  const expected = {
    'RUS-W': 'organization',
    'IND-W': 'organization',
    'RUS-E': 'nation',
    'IND-E': 'nation',
    USA: 'united',
    BRA: 'united',
  };
  for (const [code, faction] of Object.entries(expected)) {
    const matches = WORLD_MAP_FEATURES.filter((feature) => {
      const data = feature.properties ?? feature;
      return [feature.id, data.id, data.code, data.iso, data.iso3].includes(code);
    });
    assert.equal(matches.length, 1, code + ' must identify one map feature');
    const [feature] = matches;
    assert.equal(factionOf(feature.properties ?? feature) ?? factionOf(feature),
      faction, code + ' map faction');
  }
});

test('18 Signature Cities have unique IDs, valid coordinates and V-Source coverage', () => {
  assert.equal(CITIES.length, 18);
  uniqueIds(CITIES, 'city');
  for (const faction of factions) {
    const cities = CITIES.filter((city) => factionOf(city) === faction);
    assert.equal(cities.length, 6, faction + ' city count');
    assert.ok(cities.filter(hasVSource).length >= 3, faction + ' must have at least three V-Source cities');
    for (const city of cities) {
      assertRange(city.x, 2, 98, city.id + ' x');
      assertRange(city.y, 2, 98, city.id + ' y');
      assertRange(city.publicOrder, 0, 100, city.id + ' public order');
      assert.equal(typeof city.image, 'string', city.id + ' image');
      assert.ok(city.image.startsWith('./assets/cities/'), city.id + ' must use a city image');
      imagePath(city.image, city.id);
    }
  }
});

test('the Solar System has eight planets and one fleet per faction with local images and tech traits', () => {
  assert.equal(SOLAR_PLANETS.length, 8);
  assert.equal(SPACE_FLEETS.length, 3);
  for (const faction of factions) {
    assert.equal(SPACE_FLEETS.filter((fleet) => factionOf(fleet) === faction).length,
      1, faction + ' fleet count');
  }
  for (const record of SOLAR_PLANETS) {
    const label = record.id ?? record.name;
    const traits = record.techTraits ?? record.traits;
    assertContent(traits, label + ' tech traits');
    if (Array.isArray(traits)) {
      for (const trait of traits) {
        assertContent(trait, label + ' tech trait');
      }
    }
    imagePath(record.image, label);
  }
  for (const fleet of SPACE_FLEETS) {
    const label = fleet.id ?? fleet.name;
    assertContent(fleet.doctrine, label + ' doctrine');
    assertContent(fleet.armament, label + ' armament');
    imagePath(fleet.image, label);
  }
});

test('technology trees contain 144 nodes with valid tiers, slots, icons and faction prerequisites', () => {
  const iconIds = new Set(Array.isArray(TECH_ICONS)
    ? TECH_ICONS.map((icon) => typeof icon === 'string' ? icon : icon.id)
    : Object.keys(TECH_ICONS));
  let total = 0;
  for (const faction of factions) {
    const tree = getTechTreeForFaction(faction);
    assert.ok(tree, faction + ' tech tree lookup');
    assert.deepEqual(tree, factionEntry(TECH_TREES, faction), faction + ' tree registry entry');
    const branches = values(tree.branches ?? tree, faction + ' tech branches');
    assert.equal(branches.length, 3, faction + ' tech branch count');
    const nodes = tree.nodes ? values(tree.nodes, faction + ' tech nodes')
      : branches.flatMap((branch) => values(branch.nodes ?? branch, faction + ' branch nodes'));
    assert.equal(nodes.length, 48, faction + ' tech node count');
    total += nodes.length;
    const ids = uniqueIds(nodes, faction + ' tech node');
    for (const node of nodes) {
      const label = faction + ' ' + node.id;
      assert.ok(Number.isInteger(node.tier) && Number.isInteger(node.slot),
        label + ' tier and slot must be integers');
      assertRange(node.tier, 1, 4, label + ' tier');
      assertRange(node.slot, 0, 3, label + ' slot');
      assert.ok(Array.isArray(node.requires), label + ' requires must be an array');
      for (const id of node.requires) {
        assert.ok(ids.has(id) && id !== node.id, label + ' invalid prerequisite ' + id);
      }
      assert.ok(iconIds.has(node.iconId), label + ' unknown icon ' + node.iconId);
      for (const field of ['trait', 'bonuses', 'unlocks']) {
        assertContent(node[field], label + ' ' + field);
      }
    }
  }
  assert.equal(total, 144);
});

test('each arsenal has 42 items, valid stat ranges, three special units and three special constructions', () => {
  const categories = Array.isArray(ARSENAL_CATEGORIES)
    ? ARSENAL_CATEGORIES.map((category) => typeof category === 'string'
      ? category : category.id ?? category.key ?? category.value)
    : Object.keys(ARSENAL_CATEGORIES);
  assert.ok(!categories.includes('all'), 'the arsenal must omit the all category');
  assert.deepEqual(categories.sort(), Object.keys(arsenalCounts).sort());
  for (const faction of factions) {
    const arsenal = arsenalFor(faction);
    assert.equal(arsenal.length, 42, faction + ' arsenal size');
    uniqueIds(arsenal.map(({ item }) => item), faction + ' arsenal item');
    for (const [category, count] of Object.entries(arsenalCounts)) {
      assert.equal(arsenal.filter((entry) => entry.category === category).length,
        count, faction + ' ' + category + ' count');
    }
    for (const { item } of arsenal) {
      const label = faction + ' ' + item.id;
      assertContent(item.stats, label + ' stats');
      for (const [name, stat] of Object.entries(item.stats)) {
        assertRange(stat?.value ?? stat, 0, 100, label + ' ' + name);
      }
    }
    const units = getSpecialUnits(faction);
    const constructions = getSpecialConstructions(faction);
    assert.equal(units.length, 3, faction + ' special unit count');
    assert.equal(constructions.length, 3, faction + ' special construction count');
    uniqueIds(units, faction + ' special unit');
    uniqueIds(constructions, faction + ' special construction');
    for (const unit of units) {
      assert.ok(arsenal.some(({ item, category }) => item.id === unit.id && category !== 'constructions'),
        faction + ' special unit ' + unit.id + ' must be in the faction unit roster');
    }
    for (const construction of constructions) {
      assert.ok(arsenal.some(({ item, category }) => item.id === construction.id && category === 'constructions'),
        faction + ' special construction ' + construction.id + ' must be in the faction construction roster');
    }
    const types = constructions.map((item) =>
      item.specialType ?? item.type ?? item.kind ?? item.subtype ?? item.role);
    assert.deepEqual(types.sort(), ['special-structure', 'superweapon', 'superweapon'],
      faction + ' special construction types');
  }
});

test('nine missions reference known cities and chapters and define personnel, type and campaign arc', () => {
  const cities = new Set(CITIES.map(({ id }) => id));
  const chapters = new Set(Array.isArray(CHAPTERS)
    ? CHAPTERS.map(({ id }) => id) : Object.keys(CHAPTERS));
  const count = Array.isArray(MISSIONS_DATA) ? MISSIONS_DATA.length
    : Object.values(MISSIONS_DATA).reduce((sum, group) =>
      sum + values(group?.missions ?? group, 'mission group').length, 0);
  assert.equal(count, 9, 'mission count');
  for (const faction of factions) {
    const missions = missionsFor(faction);
    assert.equal(missions.length, 3, faction + ' mission count');
    for (const mission of missions) {
      const label = faction + ' ' + (mission.id ?? mission.title);
      assert.ok(cities.has(mission.cityId), label + ' unknown city ' + mission.cityId);
      assert.ok(chapters.has(mission.chapterId), label + ' unknown chapter ' + mission.chapterId);
      for (const field of ['personnel', 'missionType', 'campaignArc']) {
        assertContent(mission[field], label + ' ' + field);
      }
    }
  }
});

test('all data modules comply with the hard lore lock', () => {
  const forbidden = /\btanks?\b|cruise\s+missile|nuclear|nuke|warhead|icbm/i;
  for (const path of filesUnder(join(siteRoot, 'data'), (file) => file.endsWith('.js'))) {
    assertNoMatch(readUtf8(path), forbidden, path, 'a forbidden lore term');
  }
});

test('the app exposes both theaters and omits the map legend and catch-all filter', () => {
  const path = join(siteRoot, 'scripts', 'app.js');
  const app = readUtf8(path);
  assertNoMatch(app, /map-legend/i, path, 'a map legend');
  assertNoMatch(app, /\bfilter['"]?\s*:\s*(['"])all\1/i, path, 'a catch-all filter');
  assert.ok(app.includes('TERRAN THEATER'), 'app.js must reference TERRAN THEATER');
  assert.ok(/SOLAR DOMINION|solar-three\.js/.test(app), 'app.js must reference SOLAR DOMINION');
});

test('Markdown importer parses YAML chapter metadata and estimates reading time', () => {
  const chapter = parseMarkdown([
    '---', 'title: A Distant Signal', 'number: 7', 'subtitle: Beyond the Ridge', '---',
    '', '# Heading inside the chapter', '', 'A distant light crossed the horizon.',
  ].join('\n'));
  const metadata = chapter.frontmatter ?? chapter.metadata ?? chapter.meta ?? chapter;
  assert.equal(metadata.title, 'A Distant Signal');
  assert.equal(String(metadata.number), '7');
  assert.equal(metadata.subtitle, 'Beyond the Ridge');
  const minutes = chapter.readingMinutes ?? metadata.readingMinutes;
  assert.ok(Number.isFinite(minutes) && minutes >= 1, 'reading time must be at least one minute');
});

test('Markdown importer falls back to the first heading for the chapter title', () => {
  const chapter = parseMarkdown('# The First Landing\n\nA short dispatch.');
  const metadata = chapter.frontmatter ?? chapter.metadata ?? chapter.meta ?? chapter;
  assert.equal(metadata.title, 'The First Landing');
  const minutes = chapter.readingMinutes ?? metadata.readingMinutes;
  assert.ok(Number.isFinite(minutes) && minutes >= 1, 'short chapters must have a reading estimate');
});

test('Markdown rendering escapes script tags and renders strong emphasis', () => {
  const html = renderMarkdown('<script>alert(1)</script> **bold**');
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<\/?script\b/i);
  assert.match(html, /<strong>bold<\/strong>/);
});

test('first-party sources use valid UTF-8 and contain no known non-English copy or mojibake', () => {
  const mojibake = /\uFFFD|[\u0080-\u009F]|ï»¿|[ÂÃ][\u00A0-\u00BF€‚„…†‡ˆ‰Š‹ŒŽ™š›œžŸ]|â[€‚„…†‡ˆ‰Š‹ŒŽ™š›œžŸ]|ðŸ|á[º»]/u;
  const nonEnglishScript = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Devanagari}]/u;
  const vietnamese = /[ĂăĐđƠơƯư\u1EA0-\u1EF9]|\b(?:trang chu|dang nhap|dang ky|tiep tuc|chon phe|he mat troi|ban do the gioi|cay cong nghe)\b/i;
  for (const path of sourceFiles()) {
    const source = readUtf8(path);
    assertNoMatch(source, mojibake, path, 'mojibake');
    assertNoMatch(source, nonEnglishScript, path, 'non-English script');
    assertNoMatch(source, vietnamese, path, 'Vietnamese text');
  }
});

test('Three.js and Motion are vendored and site code uses offline module paths', () => {
  for (const file of ['vendor/three/three.module.js', 'vendor/three/three.core.js', 'vendor/motion/motion.js']) {
    const stat = statSync(join(siteRoot, file), { throwIfNoEntry: false });
    assert.ok(stat?.isFile() && stat.size > 0, file + ' must be a nonempty vendored bundle');
  }
  const solar = readUtf8(join(siteRoot, 'scripts', 'solar-three.js'));
  assert.match(solar, /\bfrom\s*(['"])\.\.\/vendor\/three\/three\.module\.js\1/);
  const three = readUtf8(join(siteRoot, 'vendor', 'three', 'three.module.js'));
  assert.ok(/\bfrom\s*(['"])\.\/three\.core\.js\1/.test(three), 'Three.js must load its local core');
  const cdn = /(?:https?:)?\/\/(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.sh|cdn\.skypack\.dev|esm\.run|cdn\.esm\.sh|cdn\.jspm\.io)\//i;
  const remoteModule = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\b(?:src|href)\s*=\s*)['"](?:https?:)?\/\/[^'"\s]*(?:three(?:\.js)?|motion)(?:[./@-]|['"])/i;
  for (const path of sourceFiles()) {
    const source = readUtf8(path);
    assertNoMatch(source, cdn, path, 'a CDN link');
    assertNoMatch(source, remoteModule, path, 'a remote Three.js or Motion dependency');
  }
});

test('all 164 content images and core wallpapers exist and exceed 10 KiB each', () => {
  const missions = factions.flatMap(missionsFor);
  const arsenal = factions.flatMap((faction) => arsenalFor(faction).map(({ item }) => item));
  const collections = [
    ['city', CITIES, 18],
    ['planet', SOLAR_PLANETS, 8],
    ['fleet', SPACE_FLEETS, 3],
    ['mission', missions, 9],
    ['arsenal item', arsenal, 126],
  ];
  const images = new Set();
  for (const [label, records, count] of collections) {
    assert.equal(records.length, count, label + ' image count');
    for (const record of records) {
      images.add(imagePath(record.image, label + ' ' + (record.id ?? record.name)));
    }
  }
  assert.equal(images.size, 164, 'content entries must use 164 distinct images');

  const wallpaperName = /(?:^|[\/_.-])(?:wallpapers?|backgrounds?|backdrops?|bg)(?=[\/_.-])/i;
  const wallpapers = new Set(filesUnder(join(siteRoot, 'assets'), (path) => imageExtension.test(path))
    .map((path) => relative(siteRoot, path).split(sep).join('/'))
    .filter((path) => wallpaperName.test(path)));
  const references = /\bassets\/[\w./%-]+\.(?:avif|gif|jpe?g|png|webp)\b/gi;
  for (const path of sourceFiles()) {
    for (const match of readUtf8(path).matchAll(references)) {
      if (wallpaperName.test(match[0])) {
        wallpapers.add(match[0]);
      }
    }
  }
  assert.ok(wallpapers.size > 0, 'the site must have core wallpapers');
  for (const path of new Set([...images, ...wallpapers])) {
    const stat = statSync(join(siteRoot, path), { throwIfNoEntry: false });
    assert.ok(stat?.isFile(), path + ' must exist as a file');
    assert.ok(stat.size > 10 * 1024, path + ' must exceed 10 KiB (received ' + stat.size + ' bytes)');
  }
});

test('the skills capabilities registry exists and contains valid capability data', () => {
  const roots = ['references', '.agents', 'docs'].map((path) => join(repoRoot, path))
    .filter((path) => statSync(path, { throwIfNoEntry: false })?.isDirectory());
  const registries = roots.flatMap((root) => filesUnder(root, (path) =>
    path.endsWith(sep + 'references' + sep + 'skills-capabilities.json')));
  assert.ok(registries.length > 0, 'references/skills-capabilities.json must exist');
  for (const path of registries) {
    const label = relative(repoRoot, path);
    const registry = JSON.parse(readUtf8(path));
    const capabilities = registry?.skills ?? registry?.capabilities ?? registry;
    assert.ok(values(capabilities, label).length > 0, label + ' must contain capability entries');
  }
});

test('10 hero battle slides cover distinct terrains/viewpoints and exist above 10 KiB', () => {
  assert.equal(HERO_BATTLE_SLIDES.length, 10, 'hero gallery must have 10 battle slides');
  uniqueIds(HERO_BATTLE_SLIDES, 'hero slide');
  const terrains = new Set();
  const viewpoints = new Set();
  const images = new Set();

  for (const slide of HERO_BATTLE_SLIDES) {
    const label = 'hero slide ' + slide.id;
    assertContent(slide.title, label + ' title');
    assertContent(slide.terrain, label + ' terrain');
    assertContent(slide.viewpoint, label + ' viewpoint');
    assert.ok(Array.isArray(slide.factions) && slide.factions.length > 0, label + ' factions');
    for (const faction of slide.factions) {
      assert.ok(factions.includes(faction), label + ' unknown faction ' + faction);
    }
    terrains.add(slide.terrain);
    viewpoints.add(slide.viewpoint);

    const path = imagePath(slide.image, label);
    assert.match(path, /^assets\/hero\/hero-battle-\d{2}\.jpg$/, label + ' hero asset path');
    images.add(path);
    const stat = statSync(join(siteRoot, path), { throwIfNoEntry: false });
    assert.ok(stat?.isFile(), path + ' must exist as a file');
    assert.ok(stat.size > 10 * 1024, path + ' must exceed 10 KiB (received ' + stat.size + ' bytes)');
  }

  assert.equal(images.size, 10, 'hero slides must use 10 distinct images');
  assert.equal(terrains.size, 10, 'hero slides must cover 10 distinct terrains');
  assert.equal(viewpoints.size, 10, 'hero slides must cover 10 distinct viewpoints');
});

test('10 soundtrack songs specify female vocals, lyrics, and valid MP3 files above 10 KiB', () => {
  assert.equal(SOUNDTRACK_TRACKS.length, 10, 'soundtrack must have 10 tracks');
  uniqueIds(SOUNDTRACK_TRACKS, 'soundtrack track');
  const audioPaths = new Set();

  for (const track of SOUNDTRACK_TRACKS) {
    const label = 'soundtrack ' + track.id;
    assertContent(track.title, label + ' title');
    assertContent(track.arc, label + ' arc');
    assertContent(track.vocalStyle, label + ' vocalStyle');
    assert.match(track.vocalStyle, /female/i, label + ' must specify female vocals');
    assertContent(track.lyrics, label + ' lyrics');

    const path = assetPath(track.src, label);
    assert.match(path, /^assets\/audio\/ttfs-track-\d{2}\.mp3$/, label + ' audio path');
    audioPaths.add(path);
    const stat = statSync(join(siteRoot, path), { throwIfNoEntry: false });
    assert.ok(stat?.isFile(), path + ' must exist as a file');
    assert.ok(stat.size > 10 * 1024, path + ' must exceed 10 KiB (received ' + stat.size + ' bytes)');
  }

  assert.equal(audioPaths.size, 10, 'soundtrack tracks must use 10 distinct MP3 files');
});

test('each faction has ten distinct doctrine slides and local JPEG assets', () => {
  assert.deepEqual(
    Object.keys(FACTION_DOCTRINE_GALLERIES).sort(),
    [...factions].sort(),
    'doctrine gallery must define all three canonical factions',
  );

  for (const factionId of factions) {
    const slides = FACTION_DOCTRINE_GALLERIES[factionId];
    assert.ok(Array.isArray(slides), `${factionId} must have a slide array`);
    assert.deepEqual(getFactionGallery(factionId), slides);
    assert.equal(slides.length, 10, `${factionId} doctrine gallery must have 10 slides`);
    assert.equal(slides.filter(({ category }) => category === 'Culture').length, 5, `${factionId} culture count`);
    assert.equal(slides.filter(({ category }) => category === 'Military Doctrine').length, 5, `${factionId} doctrine count`);
    uniqueIds(slides, `${factionId} doctrine slide`);

    const titles = new Set();
    const aspects = new Set();
    const images = new Set();

    for (const slide of slides) {
      const label = `${factionId} ${slide.id}`;
      assertContent(slide.title, `${label} title`);
      assertContent(slide.aspect, `${label} aspect`);
      assertContent(slide.caption, `${label} caption`);
      titles.add(slide.title.trim().toLowerCase());
      aspects.add(slide.aspect.trim().toLowerCase());

      const path = imagePath(slide.image, label);
      assert.ok(path.startsWith(`assets/factions/${factionId}/`), `${label} must stay in assets/factions/${factionId}/`);
      assert.match(path, /\.jpg$/i, `${label} must be a .jpg file`);
      images.add(path);

      const stat = statSync(join(siteRoot, path), { throwIfNoEntry: false });
      assert.ok(stat?.isFile(), `${path} must exist as a file`);
      assert.ok(stat.size > 10 * 1024, `${path} must exceed 10 KiB (received ${stat.size} bytes)`);
    }

    assert.equal(titles.size, 10, `${factionId} slides must have unique titles`);
    assert.equal(aspects.size, 10, `${factionId} slides must have unique aspects`);
    assert.equal(images.size, 10, `${factionId} slides must use 10 distinct JPEG files`);
  }
});

test('the soundtrack player enables autoplay and omits the mute control', () => {
  const source = readUtf8(join(siteRoot, 'scripts', 'soundtrack-player.js'));
  assert.match(source, /\.autoplay\s*=\s*true\b/);
  assert.match(source, /\.defaultMuted\s*=\s*false\b/);
  assert.doesNotMatch(source, /\bdata-part\s*=\s*(?:"mute"|'mute'|mute(?=[\s>]))/i);
});

test('index.html links styles/autocast-fx.css and the stylesheet exists', () => {
  const stylesheetPath = join(siteRoot, 'styles', 'autocast-fx.css');
  const stat = statSync(stylesheetPath, { throwIfNoEntry: false });
  assert.ok(stat?.isFile() && stat.size > 0, 'styles/autocast-fx.css must exist and be nonempty');

  const html = readUtf8(join(siteRoot, 'index.html'));
  assert.match(html, /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\.\/styles\/autocast-fx\.css["']/i);
});
