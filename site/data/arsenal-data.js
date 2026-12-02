import { NATION_ARSENAL } from './arsenal-nation.js';
import { ORGANIZATION_ARSENAL } from './arsenal-organization.js';
import { UNITED_ARSENAL } from './arsenal-united.js';

export const ARSENAL_CATEGORIES = [
  { id: 'infantry', label: 'Exo-Infantry' },
  { id: 'artillery', label: 'Artillery & Walkers' },
  { id: 'aircraft', label: 'Aircraft & Aerospace' },
  { id: 'naval', label: 'Naval Fleet' },
  { id: 'constructions', label: 'Constructions' },
];

export const ARSENAL_DATA = {
  nation: NATION_ARSENAL,
  organization: ORGANIZATION_ARSENAL,
  united: UNITED_ARSENAL,
};

export function getSpecialUnits(factionId) {
  return (ARSENAL_DATA[factionId] || []).filter((item) => item.isSpecial && item.category !== 'constructions');
}

export function getSpecialConstructions(factionId) {
  return (ARSENAL_DATA[factionId] || []).filter((item) => item.isSpecial && item.category === 'constructions');
}
