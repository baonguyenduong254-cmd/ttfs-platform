// Canonical World Data for The Two Faces Sky (by Dokutah W.S)
// 100% English · Far-future Earth continuum millennia after Through Frost and Myth.

import { projectLonLat } from './world-map-paths.js';

export const FACTIONS = [
  {
    id: 'nation',
    name: 'N.A.T.I.O.N',
    shortName: 'N.A.T.I.O.N',
    color: '#e03a3e',
    doctrine: 'Continental Mass Mobilization & Eastern Rim Bastions',
    strength: 'Pan-Asian Rail Grid · Australis Arc Fleets',
    frequency: '41.80 MHz // EASTERN-CREST',
    portrait: './assets/faction-meridian.jpg',
    portraitAlt: 'Crimson-lit Sino-Vietnamese supertall bamboo-core citadel, curved-eave steel towers, railgun terraces, and stealth interceptors of N.A.T.I.O.N',
    summary:
      'An industrial eastern colossus anchored across Asia, Oceania, eastern India, and Asian Russia east of the Urals, projecting heavy rail-bastion power toward the central divide.',
    trailerVideoSrc: '',
    trailerBeats: [
      {
        startSec: 0,
        endSec: 6,
        kicker: 'SIGNAL 01 // 00:00 — 00:06',
        headline: 'From the Urals to the Coral Sea, the crimson crest holds.',
        caption: 'N.A.T.I.O.N commands Asian Russia, East Asia, Oceania, and the eastern half of partitioned India.',
      },
      {
        startSec: 6,
        endSec: 12,
        kicker: 'SIGNAL 02 // 00:06 — 00:12',
        headline: 'A continent divided down its oldest meridian.',
        caption: 'Along the 78.5°E Indian frontier and the Ural ridge, radar snow hums between rival armies.',
      },
      {
        startSec: 12,
        endSec: 18,
        kicker: 'SIGNAL 03 // 00:12 — 00:18',
        headline: 'Two faces of the sky—neither concedes an inch.',
        caption: 'Sub-glacial Siberian reactors feed continental rail-batteries stretching to the Australian arc.',
      },
      {
        startSec: 18,
        endSec: 24,
        kicker: 'SIGNAL 04 // 00:18 — 00:24',
        headline: 'Break the violet curtain from the East.',
        caption: 'Eastern Command authorizes forward deployment across the Mid-India Partition Line.',
      },
      {
        startSec: 24,
        endSec: 30,
        kicker: 'SIGNAL 05 // 00:24 — 00:30',
        headline: 'N.A.T.I.O.N — FORGED ACROSS THE EASTERN HALF OF EARTH.',
        caption: 'Broadcast lock verified. Entering N.A.T.I.O.N Tactical Command.',
      },
    ],
  },
  {
    id: 'organization',
    name: 'O.R.G.A.N.I.Z.A.T.I.O.N',
    shortName: 'O.R.G.A.N.I.Z.A.T.I.O.N',
    color: '#7366ff',
    doctrine: 'Central-Hemisphere Enclosure & Stratospheric Needle Doctrine',
    strength: 'Euro-African Axis · Western Ural Shield',
    frequency: '118.40 MHz // NEEDLE-SPIRE',
    portrait: './assets/faction-aegis.jpg',
    portraitAlt: 'Neo-brutalist obsidian-concrete domed citadel, lightning-charged superconducting spire, flying-wing bomber, and armored walkers of O.R.G.A.N.I.Z.A.T.I.O.N',
    summary:
      'A disciplined central-hemisphere union spanning Europe, European Russia, the Middle East, western India, and all of Africa beneath a network of stratospheric spire relays.',
    trailerVideoSrc: '',
    trailerBeats: [
      {
        startSec: 0,
        endSec: 6,
        kicker: 'TELEMETRY 01 // 00:00 — 00:06',
        headline: 'The central hemisphere answers to one winged spire.',
        caption: 'From Europe and European Russia through the Middle East, West India, and all of Africa—O.R.G.A.N.I.Z.A.T.I.O.N holds the axis.',
      },
      {
        startSec: 6,
        endSec: 12,
        kicker: 'TELEMETRY 02 // 00:06 — 00:12',
        headline: 'West of the Urals. West of the Indian divide.',
        caption: 'Armored atmospheric needles pierce the gray ceiling from the Sahara basin to the Baltic rim.',
      },
      {
        startSec: 12,
        endSec: 18,
        kicker: 'TELEMETRY 03 // 00:12 — 00:18',
        headline: 'Every fracture in the lower sky is recorded.',
        caption: 'N.A.T.I.O.N surges along the eastern border while U.N.I.T.E.D fleets watch across the Atlantic.',
      },
      {
        startSec: 18,
        endSec: 24,
        kicker: 'TELEMETRY 04 // 00:18 — 00:24',
        headline: 'Seal the Ural corridor. Lock the Western Indian plain.',
        caption: 'Directive Spire Seven activates full central-hemisphere interception.',
      },
      {
        startSec: 24,
        endSec: 30,
        kicker: 'TELEMETRY 05 // 00:24 — 00:30',
        headline: 'O.R.G.A.N.I.Z.A.T.I.O.N — SOVEREIGN OF THE CENTRAL AXIS.',
        caption: 'Telemetry lock complete. Entering O.R.G.A.N.I.Z.A.T.I.O.N Tactical Command.',
      },
    ],
  },
  {
    id: 'united',
    name: 'U.N.I.T.E.D',
    shortName: 'U.N.I.T.E.D',
    color: '#e5ad45',
    doctrine: 'Bi-Oceanic Hemispheric Defense & Long-Range Horizon Projection',
    strength: 'Pan-American Aerospace Wing · Atlantic-Pacific Bastions',
    frequency: '76.25 MHz // WESTERN-HEM',
    portrait: './assets/faction-solaris.jpg',
    portraitAlt: 'Futuristic fusion-arc supercarrier, pentagonal coastal Aegis bastion, B-2 stealth bomber, and twin-tail F-22 strike fighters of U.N.I.T.E.D beneath golden storm clouds',
    summary:
      'Guardian of the entire Western Hemisphere across North, Central, and South America, bracing behind dual oceanic horizons while Eurasia and Africa ignite.',
    trailerVideoSrc: '',
    trailerBeats: [
      {
        startSec: 0,
        endSec: 6,
        kicker: 'WAVEFRONT 01 // 00:00 — 00:06',
        headline: 'Two oceans guard the Western Hemisphere.',
        caption: 'From the Arctic shelf of North America to the southern tip of Patagonia, U.N.I.T.E.D commands the Americas.',
      },
      {
        startSec: 6,
        endSec: 12,
        kicker: 'WAVEFRONT 02 // 00:06 — 00:12',
        headline: 'While the Old World splits India and Russia in two...',
        caption: 'U.N.I.T.E.D fortifies the Atlantic and Pacific sky-corridors behind unbroken horizon grids.',
      },
      {
        startSec: 12,
        endSec: 18,
        kicker: 'WAVEFRONT 03 // 00:12 — 00:18',
        headline: 'No empire crosses our waters unchallenged.',
        caption: 'Long-wave oceanic listening arrays track every orbital shadow drifting west.',
      },
      {
        startSec: 18,
        endSec: 24,
        kicker: 'WAVEFRONT 04 // 00:18 — 00:24',
        headline: 'Tip the balance when the Two Faces collide.',
        caption: 'Operation Meridian Dawn readies bi-oceanic strike wings along both coastlines.',
      },
      {
        startSec: 24,
        endSec: 30,
        kicker: 'WAVEFRONT 05 // 00:24 — 00:30',
        headline: 'U.N.I.T.E.D — ONE CONTINENT. UNBROKEN HORIZON.',
        caption: 'Signal synchronized. Entering U.N.I.T.E.D Tactical Command.',
      },
    ],
  },
];

// 7 non-overlapping strategic sectors projected from true (lon, lat) coordinates
const RAW_SECTORS = [
  {
    id: 'americas-north',
    name: 'North American Command Grid',
    coords: '41°00′N · 98°00′W',
    lon: -98,
    lat: 41,
    controller: 'united',
    linkedMission: 'op-united-01',
    surface: {
      status: 'FORTIFIED // PAN-AMERICAN CORE',
      altitude: '0.3 km — Interior Basin',
      brief: 'Central command network spanning North America and the Greenland arc, insulated from Old World land wars.',
    },
    upperSky: {
      status: 'SHIELDED // WESTERN HORIZON DOME',
      altitude: '86 km — High-Altitude Relay',
      brief: 'U.N.I.T.E.D interceptor satellites patrol both Atlantic and Pacific approaches.',
    },
  },
  {
    id: 'americas-south',
    name: 'Andean & South Atlantic Spine',
    coords: '19°00′S · 62°00′W',
    lon: -62,
    lat: -19,
    controller: 'united',
    linkedMission: 'op-united-02',
    surface: {
      status: 'ACTIVE // RESOURCE CORRIDOR',
      altitude: '3.2 km — High Cordillera',
      brief: 'High-altitude power and launch bastions anchoring South America’s industrial backbone.',
    },
    upperSky: {
      status: 'CLEAR // EQUATORIAL WATCH',
      altitude: '94 km — Southern Orbital Track',
      brief: 'Long-range optical scopes monitor O.R.G.A.N.I.Z.A.T.I.O.N convoys across the South Atlantic.',
    },
  },
  {
    id: 'euro-ural',
    name: 'Euro–Ural Western Front',
    coords: '53°00′N · 24°00′E',
    lon: 24,
    lat: 53,
    controller: 'organization',
    linkedMission: 'op-org-01',
    surface: {
      status: 'HIGH ALERT // URAL PARTITION BORDER',
      altitude: '0.5 km — Volga–Ural Line',
      brief: 'O.R.G.A.N.I.Z.A.T.I.O.N’s northeastern shield holding Europe and European Russia right up to the 60°E Ural mountain divide.',
    },
    upperSky: {
      status: 'INTERDICTED // HEAVY JAMMING',
      altitude: '82 km — Northern Corridor',
      brief: 'Dense CRT static interference blankets the sky where European Russia meets Siberian N.A.T.I.O.N batteries.',
    },
  },
  {
    id: 'mena-africa',
    name: 'MENA & Pan-African Axis',
    coords: '08°00′N · 22°00′E',
    lon: 22,
    lat: 8,
    controller: 'organization',
    linkedMission: 'op-org-02',
    surface: {
      status: 'SOVEREIGN // CENTRAL CITADEL',
      altitude: '0.4 km — Rift & Levant Spine',
      brief: 'Unbroken O.R.G.A.N.I.Z.A.T.I.O.N stronghold uniting the Middle East and Africa under one command grid.',
    },
    upperSky: {
      status: 'DOMINANT // SPIRE ANCHOR ZONE',
      altitude: '108 km — Equatorial Spire',
      brief: 'Primary stratospheric spire station projecting O.R.G.A.N.I.Z.A.T.I.O.N telemetry over the central globe.',
    },
  },
  {
    id: 'siberian-east',
    name: 'Siberian & East Asia Forge',
    coords: '56°00′N · 114°00′E',
    lon: 114,
    lat: 56,
    controller: 'nation',
    linkedMission: 'op-nation-01',
    surface: {
      status: 'MOBILIZED // ASIAN RUSSIA & EAST RIM',
      altitude: '0.6 km — Sub-Glacial Strata',
      brief: 'N.A.T.I.O.N’s northern industrial heartland spanning Asian Russia and East Asia, built atop ancient frost-era strata.',
    },
    upperSky: {
      status: 'CONTESTED // RAIL-ARTILLERY AIRSPACE',
      altitude: '88 km — Eastern Arc',
      brief: 'Upward thermal plumes and heavy radar-chaff disrupt O.R.G.A.N.I.Z.A.T.I.O.N reconnaissance east of the Urals.',
    },
  },
  {
    id: 'india-partition',
    name: 'Mid-India Partition Line',
    coords: '20°00′N · 78°30′E',
    lon: 78.5,
    lat: 20,
    controller: 'nation',
    linkedMission: 'op-nation-02',
    surface: {
      status: 'FLASHPOINT // 50/50 SUBCONTINENT SPLIT',
      altitude: '0.2 km — Central Deccan Meridian',
      brief: 'Razor-thin fortified frontier splitting India in half along 78.5°E: West India held by O.R.G.A.N.I.Z.A.T.I.O.N, East India held by N.A.T.I.O.N.',
    },
    upperSky: {
      status: 'BLACKOUT // DUAL-SIGNAL CROSSFIRE',
      altitude: '76 km — Monsoon Static Belt',
      brief: 'Conflicting carrier waves from both blocs turn every sky-screen over India into swirling analog snow.',
    },
  },
  {
    id: 'australis-rim',
    name: 'Australis & Pacific Rim',
    coords: '25°00′S · 136°00′E',
    lon: 136,
    lat: -25,
    controller: 'nation',
    linkedMission: 'op-nation-03',
    surface: {
      status: 'FORTIFIED // SOUTHERN BASTION',
      altitude: '0.1 km — Outback & Coral Arc',
      brief: 'Deep-southern anchor of N.A.T.I.O.N across Australia and the Western Pacific, facing U.N.I.T.E.D fleets across the ocean.',
    },
    upperSky: {
      status: 'ACTIVE // LONG-RANGE RELAY',
      altitude: '95 km — Pacific Watch',
      brief: 'Clear southern skies feed early-warning telemetry back to East Asian command.',
    },
  },
];

export const TACTICAL_SECTORS = RAW_SECTORS.map((sec) => {
  const { xPct, yPct } = projectLonLat(sec.lon, sec.lat);
  return { ...sec, x: xPct, y: yPct };
});

export const MISSIONS = {
  nation: [
    {
      id: 'op-nation-01',
      code: 'OP-N01',
      title: 'Ural Gate Ignition',
      status: 'ACTIVE',
      sectorId: 'siberian-east',
      chapterId: 'ch-01',
      objective: 'Sync Asian-Russian rail batteries along the eastern Ural slope to breach O.R.G.A.N.I.Z.A.T.I.O.N radar.',
      brief: 'Under heavy CRT snow, N.A.T.I.O.N armor columns advance from Siberia toward the European frontier.',
    },
    {
      id: 'op-nation-02',
      code: 'OP-N02',
      title: '78th Meridian Hold',
      status: 'DECLASSIFIED',
      sectorId: 'india-partition',
      chapterId: 'prologue',
      objective: 'Defend the Eastern Indian railhead against an O.R.G.A.N.I.Z.A.T.I.O.N night incursion across the partition line.',
      brief: 'Half a subcontinent hangs on a single armored trench cutting straight from north to south India.',
    },
    {
      id: 'op-nation-03',
      code: 'OP-N03',
      title: 'Coral Horizon Watch',
      status: 'STANDBY',
      sectorId: 'australis-rim',
      chapterId: 'ch-02',
      objective: 'Establish long-range oceanic telemetry from Australia toward the Western Hemisphere.',
      brief: 'Confirm whether U.N.I.T.E.D’s Pacific fleets intend to stay neutral during the Old World escalation.',
    },
  ],
  organization: [
    {
      id: 'op-org-01',
      code: 'OP-O01',
      title: 'Seal the Western Urals',
      status: 'ACTIVE',
      sectorId: 'euro-ural',
      chapterId: 'ch-01',
      objective: 'Hold the European Russian border line and deploy stratospheric jamming spires.',
      brief: 'Protect the European mainland by locking every mountain pass from the Arctic coast to the Caspian.',
    },
    {
      id: 'op-org-02',
      code: 'OP-O02',
      title: 'Axis of the Two Skies',
      status: 'DECLASSIFIED',
      sectorId: 'mena-africa',
      chapterId: 'prologue',
      objective: 'Link Middle Eastern sky-towers with the Pan-African spine during atmospheric shift.',
      brief: 'Uninterrupted logistics from the Mediterranean through Africa keep O.R.G.A.N.I.Z.A.T.I.O.N’s central needle powered.',
    },
    {
      id: 'op-org-03',
      code: 'OP-O03',
      title: 'West Deccan Incursion',
      status: 'STANDBY',
      sectorId: 'india-partition',
      chapterId: 'ch-02',
      objective: 'Push across the Mid-India Partition Line from O.R.G.A.N.I.Z.A.T.I.O.N’s western half of the subcontinent.',
      brief: 'A decisive strike across central India would sever N.A.T.I.O.N’s southern supply corridor.',
    },
  ],
  united: [
    {
      id: 'op-united-01',
      code: 'OP-U01',
      title: 'Bi-Oceanic Watch',
      status: 'ACTIVE',
      sectorId: 'americas-north',
      chapterId: 'ch-01',
      objective: 'Maintain zero-breach radar coverage across North America, Greenland, and both ocean approaches.',
      brief: 'As N.A.T.I.O.N and O.R.G.A.N.I.Z.A.T.I.O.N clash across Eurasia, U.N.I.T.E.D secures the entire Western Hemisphere.',
    },
    {
      id: 'op-united-02',
      code: 'OP-U02',
      title: 'Cordillera Relay',
      status: 'DECLASSIFIED',
      sectorId: 'americas-south',
      chapterId: 'ch-02',
      objective: 'Calibrate South American orbital trackers monitoring the Atlantic-African horizon.',
      brief: 'Every spire pulse from O.R.G.A.N.I.Z.A.T.I.O.N’s African axis echoes faintly off the Andean dishes.',
    },
    {
      id: 'op-united-03',
      code: 'OP-U03',
      title: 'Silent Envoy',
      status: 'STANDBY',
      sectorId: 'americas-north',
      chapterId: 'prologue',
      objective: 'Decode unencrypted distress traffic leaking out of the Mid-India Partition zone.',
      brief: 'Even across two oceans, the static carries voices from the world before the sky split.',
    },
  ],
};

export const CHARACTERS = {
  nation: [
    {
      id: 'nat-vanguard',
      callsign: 'SPEARHEAD-01',
      name: 'Kaelen Morozov',
      role: 'Eastern Ural Front Marshal',
      clearance: 'SIBERIAN-EAST SECTOR',
      bio: 'Commands heavy continental rail divisions guarding the Asian side of Russia and ancient frost-era excavations.',
      quote: 'They drew a line down the Urals and down India. We will decide which side still stands.',
    },
    {
      id: 'nat-deccan',
      callsign: 'IRON FANG-04',
      name: 'Arjun Sen',
      role: 'East India Sector Commander',
      clearance: 'MID-INDIA PARTITION',
      bio: 'Born on the eastern bank of the Partition Meridian. Leads armored defense along the divided Indian subcontinent.',
      quote: 'One country sliced by two skies—every dawn here belongs to whoever holds the radar.',
    },
    {
      id: 'nat-coral',
      callsign: 'SOUTHERN WING',
      name: 'Maya Vance',
      role: 'Australis Arc Fleet Strategist',
      clearance: 'PACIFIC RIM',
      bio: 'Coordinates N.A.T.I.O.N naval-aerospace wings operating out of the Australian rim.',
      quote: 'From Tokyo to Sydney, our sky answers to the crimson crest.',
    },
  ],
  organization: [
    {
      id: 'org-spire',
      callsign: 'SPIRE PRIME',
      name: 'Victor Valen',
      role: 'Director of the Central Axis',
      clearance: 'CENTRAL COMMAND',
      bio: 'Chief architect of the European–Middle Eastern–African defense union and the Western Indian perimeter.',
      quote: 'A fractured planet survives only beneath one disciplined sky.',
    },
    {
      id: 'org-ural',
      callsign: 'BAT-WING SEVEN',
      name: 'Elena Volkov',
      role: 'European Russia Interceptor Lead',
      clearance: 'WESTERN URAL SHIELD',
      bio: 'Commands the western side of the divided Russian frontier, patrolling the storm ceiling above Moscow and the Urals.',
      quote: 'Cross the Ural ridge and the static swallows your signal whole.',
    },
    {
      id: 'org-westind',
      callsign: 'NEEDLE EYE',
      name: 'Tariq Al-Mansoor',
      role: 'Levant & West India Liaison',
      clearance: 'WEST INDIA FRONT',
      bio: 'Links O.R.G.A.N.I.Z.A.T.I.O.N’s Middle Eastern command directly to the fortified Western Indian frontline.',
      quote: 'Between Cairo, Tehran, and Mumbai runs a single unbroken shadow.',
    },
  ],
  united: [
    {
      id: 'uni-north',
      callsign: 'MERIDIAN SHIELD',
      name: 'Claire Mercer',
      role: 'Pan-American Defense Chancellor',
      clearance: 'AMERICAS CORE',
      bio: 'Governs the unified continental grid from Arctic stations in North America to Patagonian ports.',
      quote: 'Let the Old World burn its sky in half. The Americas will endure whole.',
    },
    {
      id: 'uni-andes',
      callsign: 'CONDOR-09',
      name: 'Mateo Silva',
      role: 'South American Orbital Observer',
      clearance: 'ANDES TELEMETRY',
      bio: 'Operates high-altitude telemetry arrays along the Andes tracking every maneuver across Africa and the Pacific.',
      quote: 'Neutrality is just watching the static closely enough to move first.',
    },
    {
      id: 'uni-pacific',
      callsign: 'HORIZON WATCH',
      name: 'Devon Brooks',
      role: 'Bi-Oceanic Recon Wing Commander',
      clearance: 'OCEANIC PATROL',
      bio: 'Patrols the oceanic divide separating U.N.I.T.E.D from both N.A.T.I.O.N and O.R.G.A.N.I.Z.A.T.I.O.N.',
      quote: 'Two oceans wide, one continent tall.',
    },
  ],
};

export function getFactionById(id) {
  return FACTIONS.find((f) => f.id === id) || FACTIONS[0];
}

export { CITIES, getCityById } from './cities-data.js';
export { SOLAR_PLANETS, SPACE_FLEETS, getPlanetById, getFleetById } from './solar-data.js';
export { TECH_ICONS, renderTechIcon } from './tech-icons.js';
export { TECH_TREES, getTechTreeForFaction } from './tech-tree-data.js';
export { ARSENAL_CATEGORIES, ARSENAL_DATA, getSpecialUnits, getSpecialConstructions } from './arsenal-data.js';
export { MISSIONS_DATA } from './missions-data.js';
