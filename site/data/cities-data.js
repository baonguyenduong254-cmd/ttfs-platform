import { projectLonLat } from './world-map-paths.js';

const cityRecords = {
  nation: [
    ['hanoi', 'Hanoi', 'Vietnam', 21.0, 105.8, 25, '48.5M', 88, 310, 91, 'Red River Mycelial Bastion',
      'Living levees regenerate around the capital\'s freight canals.', 'Bamboo-core arcologies', 'Crimson river patrols', 'prologue'],
    ['beijing', 'Beijing', 'China', 39.9, 116.4, 35, '72.0M', 94, 485, 96, 'Celestial Jade Aegis',
      'Interlocking jade emitters shelter the capital and its orbital freight terminals.', 'Jade lattice foundries', 'Capital shield districts', 'ch-01'],
    ['vladivostok', 'Vladivostok', 'Eastern Russia', 43.1, 131.9, 0, '19.2M', 81, 245, 88, 'Permafrost Rail-Sluice',
      'Ice-lined drydocks transfer heavy rail cargo to the Pacific Arc Fleet.', 'Ice-lock drydocks', 'Pacific rail pickets', 'ch-02'],
    ['novosibirsk', 'Novosibirsk', 'Eastern Russia', 55.0, 82.9, 30, '24.8M', 86, 290, 90, 'Siberian Gene-Forge Vaults',
      'Buried vaults grow cold-adapted exo-frame tissue beside the Siberian freight spine.', 'Sub-glacial foundries', 'Eastern Ural rail command', 'ch-01'],
    ['kolkata', 'Kolkata', 'Eastern India', 22.6, 88.4, 0, '64.0M', 76, 330, 85, 'Monsoon Ion-Harvester Grid',
      'Storm towers keep the eastern railhead powered through the monsoon and the border blackout.', 'Foreshore ion collectors', 'Partition railhead command', 'prologue'],
    ['sydney', 'Sydney', 'Australia', -33.9, 151.2, 0, '28.4M', 89, 365, 87, 'Southern Cross Gravity Well',
      'The harbor\'s gravity well guides fleet tenders through the crowded Coral Sea approaches.', 'Coral Arc shipyards', 'Southern ocean watch', 'ch-02'],
  ],
  organization: [
    ['berlin', 'Berlin', 'Germany', 52.5, 13.4, 35, '36.5M', 92, 470, 95, 'Chronos-Phase Citadel',
      'The central citadel coordinates phase shields across the European command network.', 'Phase engineering campus', 'Central Axis command', 'ch-01'],
    ['paris', 'Paris', 'France', 48.9, 2.35, 0, '34.0M', 84, 440, 89, 'Lumiere Hard-Light Labyrinth',
      'Hard-light corridors reconfigure around the civic terraces as convoys pass.', 'Photonic glassworks', 'Seine shield patrols', 'prologue'],
    ['moscow', 'Moscow', 'Western Russia', 55.75, 37.6, 30, '41.2M', 79, 380, 93, 'Zero-Kelvin Void Reactors',
      'Buried void reactors keep the western Ural relays active through severe interference.', 'Void-cooled power halls', 'Western Ural interceptor command', 'ch-01'],
    ['cairo', 'Cairo', 'Egypt', 30.0, 31.2, 0, '53.0M', 74, 315, 86, 'Heliopolis Solar-Lance Array',
      'The Nile\'s tall collector fields power relays along the Levant and African axis.', 'Desert mirror terraces', 'Nile air corridor', 'prologue'],
    ['mumbai', 'Mumbai', 'Western India', 19.1, 72.9, 0, '68.5M', 77, 410, 90, 'Monolith Nano-Tide Seawall',
      'Programmable seawalls shift with storm surges to keep western freight lanes open.', 'Adaptive harbor caissons', 'Western Deccan logistics', 'ch-02'],
    ['johannesburg', 'Johannesburg', 'South Africa', -26.2, 28.0, 25, '31.8M', 80, 355, 88, 'Witwatersrand Sub-Mantle Tesla Core',
      'The deepest geothermal chambers drive the southern axis through days of atmospheric interference.', 'Deep-crust transfer hoists', 'Southern spire reserve', 'ch-02'],
  ],
  united: [
    ['washington-dc', 'Washington DC', 'United States', 38.9, -77.0, 35, '29.0M', 90, 460, 96, 'Aegis Panopticon Sky-Dome',
      'The federal dome fuses tracks from Atlantic and Pacific observation stations.', 'Pan-American command exchanges', 'Dual-ocean interceptor grid', 'ch-01'],
    ['los-angeles', 'Los Angeles', 'United States', 34.0, -118.2, 0, '55.4M', 78, 495, 88, 'San Andreas Acoustic Resonator',
      'Resonators damp fault tremors beneath the busiest Pacific flight decks.', 'Flying-wing fabrication belts', 'Pacific aperture watch', 'ch-02'],
    ['anchorage', 'Anchorage', 'United States', 61.2, -149.9, 30, '14.6M', 91, 275, 92, 'Boreal Magnetosphere Spire',
      'Arctic instruments track orbital signals across the aurora and the Greenland arc.', 'Auroral calibration fields', 'Polar signal command', 'ch-01'],
    ['mexico-city', 'Mexico City', 'Mexico', 19.4, -99.1, 0, '61.0M', 75, 370, 87, 'Tenochtitlan Floating Arcology',
      'Suspended districts trade water and freight with the old basin beneath them.', 'Lake basin exchange ports', 'Central American relay watch', 'prologue'],
    ['sao-paulo', 'Sao Paulo', 'Brazil', -23.5, -46.6, 25, '59.2M', 82, 425, 86, 'Amazonia Bio-Canopy Overgrowth',
      'A managed canopy shelters the coastal grid and keeps inland freight corridors cool.', 'Canopy-grown composite mills', 'South Atlantic shield reserve', 'ch-02'],
    ['buenos-aires', 'Buenos Aires', 'Argentina', -34.6, -58.4, 0, '33.7M', 85, 350, 89, 'Rio de la Plata Kinetic Catapults',
      'Estuary launch decks send survey drones and relay payloads to the southern orbital track.', 'Plate estuary launch yards', 'Patagonian convoy service', 'ch-02'],
  ],
};

function coordinateLabel(value, positive, negative) {
  return `${Math.abs(value).toFixed(2)} ${value < 0 ? negative : positive}`;
}

export const CITIES = Object.entries(cityRecords).flatMap(([faction, cities]) =>
  cities.map(([
    id, name, countryRegion, lat, lon, vSourceYield, population, publicOrder, gdpIndex, defenseRating,
    signature, brief, industry, security, linkedChapterId,
  ]) => {
    const { xPct, yPct } = projectLonLat(lon, lat);

    return {
      id, name, countryRegion, faction, lon, lat, x: xPct, y: yPct,
      coords: `${coordinateLabel(lat, 'N', 'S')} / ${coordinateLabel(lon, 'E', 'W')}`,
      image: `./assets/cities/${id}.jpg`,
      population, publicOrder,
      publicOrderLabel: publicOrder >= 90 ? 'Stable' : publicOrder >= 80 ? 'Guarded' : 'Strained',
      gdpIndex, defenseRating, vSourceYield,
      traits: [
        { label: 'Signature Installation', value: signature, category: 'technology' },
        { label: 'Industry', value: industry, category: 'economy' },
        { label: 'Security Network', value: security, category: 'defense' },
      ],
      brief, linkedChapterId,
    };
  }),
);

export function getCityById(id) {
  return CITIES.find((city) => city.id === id);
}
