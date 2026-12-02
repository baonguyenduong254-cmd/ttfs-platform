// Canonical Preview Chapters — The Two Faces Sky by Dokutah W.S
// 100% English · Replace or append canonical manuscript chapters directly in this module.

export const CHAPTERS = [
  {
    id: 'prologue',
    number: 'PROLOGUE',
    title: 'The Sky With Two Faces',
    subtitle: 'By Dokutah W.S · Far-Future Earth Continuum',
    readingMinutes: 4,
    paragraphs: [
      'Millennia after the Great Frost chronicled in Through Frost and Myth, Earth no longer looked up at a single sky. Above the ash-gray clouds and analog static hung a second ceiling—an artificial frontier of orbital relays, jamming spires, and weathered atmospheric scars.',
      'Beneath those two faces, three global blocs carved the continents along razor-sharp meridians. N.A.T.I.O.N raised its crimson banners across Asia, Australia, eastern India, and Asian Russia beyond the Urals. Facing it across the central divide stood O.R.G.A.N.I.Z.A.T.I.O.N, commanding Europe, European Russia, the Middle East, western India, and all of Africa.',
      'Beyond two vast oceans, U.N.I.T.E.D fortified the entire Americas from Arctic ice to the southern horn—listening quietly through long-wave static as the Old World armed its borders.',
      'Along the 78.5°E Indian partition trench and the Ural ridge, three carrier signals pulsed through the cathode snow at the exact same hour. The battle to claim the true face of the sky had begun.'
    ],
  },
  {
    id: 'ch-01',
    number: 'CHAPTER 01',
    title: 'The Ural Divide & Partitioned India',
    subtitle: '60.0°E Ural Frontier // 78.5°E Indian Meridian',
    readingMinutes: 5,
    paragraphs: [
      'The cathode monitor inside Command Car Four hissed before the Siberian grid snapped into focus. Marshal Kaelen Morozov tapped the steel housing until the static settled over the eastern slope of the Urals, where N.A.T.I.O.N rail-batteries sat aimed toward the European plain.',
      'Thousands of kilometers south, the exact same tension ran down the spine of India. On the western bank of the 78.5°E partition line, O.R.G.A.N.I.Z.A.T.I.O.N’s needle spires hummed in royal violet telemetry; across the wire to the east, armored columns of N.A.T.I.O.N braced for dawn.',
      'One frontier, two incompatible skies. Whoever broke radio silence first would turn the entire Eastern Hemisphere into static and fire.'
    ],
  },
  {
    id: 'ch-02',
    number: 'CHAPTER 02',
    title: 'Eyes From the Western Horizon',
    subtitle: 'United Command Grid // Pan-American Watch',
    readingMinutes: 5,
    paragraphs: [
      'While the Old World locked shields along the Urals and central India, every atmospheric surge rippled across U.N.I.T.E.D’s bi-oceanic listening dishes.',
      'From Andean peaks to the North American interior, analysts logged each spire pulse emitted by O.R.G.A.N.I.Z.A.T.I.O.N alongside the thermal signatures rising out of N.A.T.I.O.N’s eastern reactors.',
      'Three superpowers held the crust of Earth, yet the sky above them had only two faces—and every trajectory was converging on the same meridian.'
    ],
  },
];

export function getChapterById(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}
