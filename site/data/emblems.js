// Razor-sharp geometric SVG emblems for the 3 far-future Earth factions

export const FACTION_EMBLEMS = {
  meridian: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="50,8 88,30 88,70 50,92 12,70 12,30" stroke="currentColor" stroke-width="3.5" fill="rgba(17,18,20,0.45)"/>
      <path d="M50 18 L50 82 M24 38 L50 56 L76 38 M30 68 L70 68" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>
      <circle cx="50" cy="36" r="5" fill="currentColor"/>
    </svg>
  `,
  aegis: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="50" r="38" stroke="currentColor" stroke-width="3.2" stroke-dasharray="10 5"/>
      <polygon points="50,12 80,68 50,55 20,68" stroke="currentColor" stroke-width="3.5" fill="rgba(17,18,20,0.45)" stroke-linejoin="miter"/>
      <line x1="12" y1="50" x2="88" y2="50" stroke="currentColor" stroke-width="2.2"/>
      <circle cx="50" cy="38" r="4.5" fill="currentColor"/>
    </svg>
  `,
  solaris: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="48" r="22" stroke="currentColor" stroke-width="3.5" fill="rgba(17,18,20,0.45)"/>
      <path d="M12 58 H88 M20 70 H80 M32 82 H68" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>
      <path d="M50 10 V20 M24 22 L31 29 M76 22 L69 29" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>
    </svg>
  `,
};

export function renderEmblem(factionId, className = '') {
  const svg = FACTION_EMBLEMS[factionId] || FACTION_EMBLEMS.aegis;
  if (!className) return svg;
  return svg.replace('<svg ', `<svg class="${className}" `);
}
