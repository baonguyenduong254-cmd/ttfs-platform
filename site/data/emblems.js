// Official & Provisional SVG Faction Emblems for The Two Faces Sky (Bầu Trời Hai Mặt)
// - N.A.T.I.O.N: Traced from official cover crest (spearhead + twin horns + swept wings + central eye + 3 fangs)
// - ORGANIZATION: Traced from official cover crest (continent globe pierced by needle-spire + twin 5-ribbed bat wings)
// - UNITED: Provisional geometric Pan-American meridian shield & twin-star chevron (awaiting official icon)

export const FACTION_EMBLEMS = {
  nation: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M50 6 L54.5 23 L60 15 L62 28 L76 23 L93 34 L82 47 L88 58 L71 57 L64 67 L66 86 L55 71 L50 93 L45 71 L34 86 L36 67 L29 57 L12 58 L18 47 L7 34 L24 23 L38 28 L40 15 L45.5 23 Z" fill="currentColor" stroke="rgba(17,18,20,0.65)" stroke-width="1.2" stroke-linejoin="miter"/>
      <path d="M40 34 A11 11 0 1 0 60 34 L55 34 A6 6 0 1 1 45 34 Z" fill="#111214"/>
      <circle cx="50" cy="40" r="3.4" fill="#111214"/>
      <circle cx="50" cy="40" r="1.4" fill="currentColor"/>
    </svg>
  `,
  organization: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <!-- Vertical piercing needle-spire -->
      <path d="M50 5 L53 26 L57 30 L52 34 L51.6 95 L50 97 L48.4 95 L48 34 L43 30 L47 26 Z" fill="currentColor"/>
      <!-- Left 5-ribbed skeletal wing -->
      <path d="M37 44 L8 29 L18 40 L9 44 L21 51 L13 57 L25 60 L20 68 L31 65 L37 59 Z" fill="currentColor"/>
      <path d="M36 46 L15 36 M36 50 L16 47 M36 54 L19 56 M36 57 L25 63" stroke="#111214" stroke-width="1.3"/>
      <!-- Right 5-ribbed skeletal wing -->
      <path d="M63 44 L92 29 L82 40 L91 44 L79 51 L87 57 L75 60 L80 68 L69 65 L63 59 Z" fill="currentColor"/>
      <path d="M64 46 L85 36 M64 50 L84 47 M64 54 L81 56 M64 57 L75 63" stroke="#111214" stroke-width="1.3"/>
      <!-- Central globe with landmass silhouette -->
      <circle cx="50" cy="54" r="14.5" fill="#111214" stroke="currentColor" stroke-width="2.4"/>
      <path d="M40 48 L45 45 L48 49 L45 55 L42 62 L39 56 Z M53 45 L61 48 L62 55 L57 60 L54 53 Z" fill="currentColor"/>
      <line x1="50" y1="36" x2="50" y2="74" stroke="currentColor" stroke-width="2"/>
    </svg>
  `,
  united: `
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <!-- Provisional UNITED Pan-American Meridian Shield -->
      <polygon points="50,8 84,24 78,66 50,92 22,66 16,24" stroke="currentColor" stroke-width="3.2" fill="rgba(17,18,20,0.5)"/>
      <path d="M26 36 L50 22 L74 36 M29 52 L50 38 L71 52" stroke="currentColor" stroke-width="3.2" stroke-linecap="square"/>
      <line x1="50" y1="14" x2="50" y2="84" stroke="currentColor" stroke-width="2.4"/>
      <polygon points="50,55 54,63 62,64 56,70 57,78 50,74 43,78 44,70 38,64 46,63" fill="currentColor"/>
    </svg>
  `,
};

export function renderEmblem(factionId, className = '') {
  const svg = FACTION_EMBLEMS[factionId] || FACTION_EMBLEMS.nation;
  if (!className) return svg;
  return svg.replace('<svg ', `<svg class="${className}" `);
}
