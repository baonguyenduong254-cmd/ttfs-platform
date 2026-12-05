// site/data/faction-gallery.js

function buildGallery(faction, prefix, accentHex, slides) {
  return slides.map(([aspect, title, caption], index) => {
    const number = String(index + 1).padStart(2, '0');
    const id = `${prefix}-doctrine-${number}`;

    return {
      id,
      faction,
      category: index < 5 ? 'Culture' : 'Military Doctrine',
      aspect,
      title,
      image: `assets/factions/${faction}/${id}.jpg`,
      accentHex,
      caption,
    };
  });
}

export const FACTION_DOCTRINE_GALLERIES = {
  nation: buildGallery('nation', 'nation', '#e03a3e', [
    [
      'Architecture',
      'Citadel of the Lantern Bridges',
      'A Sino-Vietnamese supertall citadel rises on a bamboo core, with curved steel eaves and lantern-lit skybridges above the city.',
    ],
    [
      'Heavy Industry',
      'Foundry Beneath the Ice',
      'Below the Siberian ice, a forge hall carved into permafrost glows as its casting lines pour fresh rail ingots.',
    ],
    [
      'Civic Ritual',
      'Eastern Meridian Broadcast Plaza',
      'An exo-infantry honor guard takes its place in the Eastern Meridian broadcast plaza as the evening civic address begins.',
    ],
    [
      'Maritime Life',
      'Market at the Tidal Gates',
      'Cargo cranes swing over the Australis Arc tidal port market while hydroponic barges and trimaran cutters share the quay.',
    ],
    [
      'Border Discipline',
      'Relay at 60 E',
      'Snow gathers on the timber-and-steel relay outpost that marks the Ural frontier at 60 E.',
    ],
    [
      'Rail Artillery',
      'Continental Rail Battery',
      'An electromagnetic rail-battery fortress spans a mountain viaduct on the continental maglev line.',
    ],
    [
      'Mass Mobilization',
      'Floodplain Muster',
      'An exo-infantry phalanx deploys from terraced rail bunkers and crosses the flooded delta in formation.',
    ],
    [
      'Walker Armor',
      'Walkers on the Monsoon Ridge',
      'Heavy industrial siege walkers stride along monsoon ridges on four articulated legs, their armor slick with rain.',
    ],
    [
      'Eastern Air Denial',
      'Cliffside Scramble',
      'Forward-swept delta stealth interceptors scramble from hangars set into the eastern cliffs.',
    ],
    [
      'Oceanic Perimeter',
      'Australis Arc Fleet',
      'Angular trimaran railgun dreadnoughts of the Australis Arc fleet cut through Pacific swells.',
    ],
  ]),

  organization: buildGallery('organization', 'org', '#7366ff', [
    [
      'Architecture',
      'Cathedral of the Archive',
      'A superconducting spire rises over the domed archive cathedral, a neo-brutalist complex built from obsidian concrete.',
    ],
    [
      'Pan-African Synthesis',
      'Saharan Solar Oasis',
      'Basalt colonnades shade a Saharan oasis where plasma aqueducts connect the solar relay to the equatorial network.',
    ],
    [
      'Governance & Order',
      'Telemetry Conclave',
      'Holographic globes hang over a sunken circular conclave hall, where delegates gather around the latest telemetry.',
    ],
    [
      'Cultural Fusion',
      'Terraces of the Levant',
      'Violet-lit obsidian transit needles link limestone terraces built into the cliffs of the Levant.',
    ],
    [
      'Scientific Discipline',
      'Baltic Aurora Station',
      'Violet aurora curtains stretch above the Baltic ionospheric observatory as its instruments record the night sky.',
    ],
    [
      'Vertical Sky Control',
      'Stratospheric Spire',
      'A lightning-charged superconducting spire fortress discharges violet ion arcs across the stratosphere.',
    ],
    [
      'High-Altitude Interdiction',
      'Above the Anvils',
      'Razor-thin matte-black stealth flying-wing bombers pass above the flat tops of anvil clouds.',
    ],
    [
      'Enclosure Defense',
      'Sentinels of the Ural Wall',
      'Bipedal obsidian sentinel walkers guard the barrier wall along the snow-swept Ural mountains.',
    ],
    [
      'Atmospheric Shield',
      'Alpine Prism Ring',
      'An Alpine ring-prism citadel projects violet sky-defense beams that converge above the peaks.',
    ],
    [
      'Surgical Suppression',
      'Vanguard in the Arcades',
      'Precision exo-vanguard troopers move through rain-wet arcades beside hovering triangular shield drones.',
    ],
  ]),

  united: buildGallery('united', 'united', '#e5ad45', [
    [
      'Architecture',
      'Harbor of Solar Sails',
      'Warm amber solar-sail arches span the waterfront of a Pan-American metropolis lined with titanium towers.',
    ],
    [
      'Continental Unity',
      'Andean Aerospace Foundry',
      'An aerospace foundry is carved into sunlit Andean granite peaks above the cloud line.',
    ],
    [
      'Civic Heritage',
      'Coastal Wing Memorial',
      'Brushed-gold wing pylons catch the last light along a seaside memorial concourse.',
    ],
    [
      'Resource Stewardship',
      'Continental Hydro-Grid',
      'Inside a glass control atrium, operators monitor the continental hydro-grid linking the Great Lakes and Amazon basin.',
    ],
    [
      'Vigilant Watch',
      'Southern Ocean Listening Post',
      'Concrete-and-titanium acoustic listening domes face the Southern Ocean from the Patagonian coast.',
    ],
    [
      'Dual-Ocean Projection',
      'Atlantic Supercarrier',
      'A dual-hull titanium supercarrier powered by a fusion arc cuts through Atlantic storm swells.',
    ],
    [
      'Aerospace Dominance',
      'Formation Above the Storm',
      'Twin-tail stealth strike fighters and a stealth bomber bank together above sunlit storm clouds.',
    ],
    [
      'Hemispheric Defense',
      'Aegis Horizon Bastion',
      'Amber phased-array panels line the five faces of a pentagonal Aegis coastal bastion overlooking the ocean horizon.',
    ],
    [
      'Hemispheric Mobility',
      'Rangers in the Mountain Mist',
      'Armored VTOL tilt-jet dropships deploy Pan-American exo-rangers through the mist of a mountain pass.',
    ],
    [
      'Orbital Shield',
      'Shield Above the Americas',
      'A titanium-and-amber defense array and aerospace interceptors arc over the curve of the Americas in high orbit.',
    ],
  ]),
};

export function getFactionGallery(factionId) {
  return FACTION_DOCTRINE_GALLERIES[factionId] || FACTION_DOCTRINE_GALLERIES.nation;
}
