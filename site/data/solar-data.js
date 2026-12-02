const planetRecords = [
  ['mercury', 'Mercury', 15, 0.9, 0.52, 0.012, 0.03, false, ['#53443e', '#a38b7b', '#d4b39b'], 'organization', '18.5M', 83, 25,
    'Solar-Forge Dyson Foundries', 'Forges process mirror alloys during the long dayside shift.',
    'Terminator Freight Rails', 'Steady cargo runs between shielded stations', 'Sintered Heat Shields', 'Longer dayside service intervals', 'Inner system / first orbit'],
  ['venus', 'Venus', 22, 1.4, 0.39, -0.008, 177.4, false, ['#885937', '#bf8948', '#f0cc81'], 'nation', '42.0M', 72, 20,
    'Sulfuric Aerostat Bio-Domes', 'Aerostat towns grow polymers and exo-frame tissue above the acid haze.',
    'Cloud-Stable Mycelium', 'Higher polymer harvest per growing cycle', 'Acid-Resistant Weave', 'Longer life for aerostat skins', 'Inner system / second orbit'],
  ['earth', 'Earth', 30, 1.5, 0.31, 0.09, 23.4, false, ['#174b78', '#49825c', '#d8eef6'], 'contested', '11.4B', 84, 0,
    'Cradle of the Two Faces', 'Three blocs share a planet split between the Surface Theater and Upper Sky-Ring.',
    'Sky-Ring Relay Spine', 'Continuous planetary coverage', 'Equatorial Freight Grid', 'Faster transfers to orbital yards', 'Inner system / third orbit'],
  ['mars', 'Mars', 39, 1.05, 0.25, 0.087, 25.2, false, ['#6f3025', '#ba5939', '#dd9563'], 'united', '680.0M', 76, 30,
    'Red-Dust Kinetic Proving Grounds', 'Low gravity and broad calderas make the outer settlements a proving ground for railcraft.',
    'Basalt Fabrication Beds', 'Faster casting of launcher frames', 'Dust-Sealed Exo-Rigs', 'Lower maintenance after storms', 'Inner system / fourth orbit'],
  ['jupiter', 'Jupiter', 54, 4.1, 0.14, 0.22, 3.1, false, ['#5a3c37', '#be845c', '#eed3a3'], 'nation', '215.0M', 79, 45,
    'Magnetospheric Helium-3 Skimmers', 'Orbital settlements service skimmers that work the gas giant\'s magnetosphere.',
    'Belt Radiation Looms', 'Longer shield exposure windows', 'Io Flux Buoys', 'More reliable field measurements', 'Outer system / fifth orbit'],
  ['saturn', 'Saturn', 71, 3.5, 0.105, 0.21, 26.7, true, ['#77644f', '#c1a572', '#eee0ab'], 'organization', '140.0M', 87, 50,
    'Cassini Ice-Ring Shipyards', 'Ring ice feeds the shipyards that build mirror screens for deep-orbit fleets.',
    'Ice-Lens Refineries', 'Cleaner blanks for fleet optics', 'Ring-Shepherd Beacons', 'Safer freight routes through the rings', 'Outer system / sixth orbit'],
  ['uranus', 'Uranus', 87, 2.4, 0.073, -0.126, 97.8, true, ['#296c7c', '#70b8bc', '#bde2df'], 'united', '38.0M', 91, 35,
    'Tilted-Axis Quantum Listening Posts', 'Polar listening stations use long dark seasons to resolve distant signal traffic.',
    'Sealed Methane Platforms', 'Reduced service time in polar weather', 'Polar Quiet Windows', 'Longer deep-signal observation runs', 'Outer system / seventh orbit'],
  ['neptune', 'Neptune', 103, 2.3, 0.049, 0.135, 28.3, true, ['#163677', '#315cac', '#769be4'], 'contested', '24.5M', 88, 60,
    'Triton Dark-Matter Condensers', 'The three fleets contest extraction lanes around Triton\'s remote condenser fields.',
    'Triton Cold Locks', 'Lower cooling demand during transfers', 'Storm-Edge Telemetry', 'Clearer readings over the outer bands', 'Outer system / eighth orbit'],
];

export const SOLAR_PLANETS = planetRecords.map(([
  id, name, orbitRadius, planetRadius, orbitSpeed, rotationSpeed, tiltDeg, hasRings, palette,
  controller, population, publicOrder, vSourceYield, signature, summary,
  secondTrait, secondBonus, thirdTrait, thirdBonus, orbitLabel,
]) => ({
  id, name, orbitRadius, planetRadius, orbitSpeed, rotationSpeed, tiltDeg, hasRings, palette, controller,
  image: `./assets/solar/${id}.jpg`,
  population, publicOrder,
  publicOrderLabel: publicOrder >= 85 ? 'Stable' : publicOrder >= 75 ? 'Guarded' : 'Strained',
  vSourceYield,
  techTraits: [
    { label: signature, bonus: `+${vSourceYield} V-Source per cycle` },
    { label: secondTrait, bonus: secondBonus },
    { label: thirdTrait, bonus: thirdBonus },
  ],
  summary, orbitLabel,
}));

export const SPACE_FLEETS = [
  {
    id: 'fleet-nation',
    faction: 'nation',
    name: '1st Crimson Rail-Armada',
    flagship: 'CNS-VNS Long Bien',
    shipClass: 'Jade-Spine Rail Dreadnought',
    commander: 'Fleet Admiral Linh Tran',
    orbitRadius: 48,
    orbitSpeed: 0.16,
    orbitPhase: 0.55,
    orbitInclination: 12,
    image: './assets/solar/fleet-nation.jpg',
    strength: { capitals: 7, escorts: 24, strikeWings: 15 },
    doctrine: 'Boarding-Phalanx & Cryo-Rail Doctrine',
    armament: ['Cryo-rail lances', 'Sonic cannons', 'Biomechanical boarding exo-frames'],
    status: 'On patrol',
    summary: 'Cryo-rail escorts screen a boarding phalanx as the fleet watches the Jovian freight lanes.',
  },
  {
    id: 'fleet-organization',
    faction: 'organization',
    name: 'Spire-Valkyrie Zenith Fleet',
    flagship: 'ODS Eisen-Nadel',
    shipClass: 'Needle-Class Photonic Carrier',
    commander: 'Fleet Director Anika Weiss',
    orbitRadius: 64,
    orbitSpeed: 0.12,
    orbitPhase: 2.4,
    orbitInclination: 19,
    image: './assets/solar/fleet-organization.jpg',
    strength: { capitals: 6, escorts: 20, strikeWings: 18 },
    doctrine: 'Photonic Lance & Mirror-Screen Doctrine',
    armament: ['Photonic lances', 'Mirror-screen drones', 'Hard-light defense grids'],
    status: 'Screen deployed',
    summary: 'Mirror-screen escorts protect the carrier as its repair tenders cycle through the Cassini shipyards.',
  },
  {
    id: 'fleet-united',
    faction: 'united',
    name: 'Pan-American Horizon Armada',
    flagship: 'UNS Condor-Aegis',
    shipClass: 'Horizon-Class Fusion-Arc Supercarrier',
    commander: 'Fleet Admiral Camila Reyes',
    orbitRadius: 81,
    orbitSpeed: 0.09,
    orbitPhase: 4.25,
    orbitInclination: 8,
    image: './assets/solar/fleet-united.jpg',
    strength: { capitals: 8, escorts: 26, strikeWings: 21 },
    doctrine: 'Gravitic Swarm & Kinetic Slingshot Doctrine',
    armament: ['Gravitic drone swarms', 'Kinetic sabot rails', 'Plasma arc interceptors'],
    status: 'Holding transfer lane',
    summary: 'The armada covers a transfer lane to the outer listening posts while returning skiffs refuel.',
  },
];

export function getPlanetById(id) {
  return SOLAR_PLANETS.find((planet) => planet.id === id);
}

export function getFleetById(id) {
  return SPACE_FLEETS.find((fleet) => fleet.id === id);
}
