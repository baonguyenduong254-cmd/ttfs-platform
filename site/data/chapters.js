// V0.1 Preview Novel Chapters for The Two Faces Sky
// Editable single source of truth — replace or append canonical chapters here.

export const CHAPTERS = [
  {
    id: 'prologue',
    number: 'PROLOGUE',
    title: 'The Sky With Two Faces',
    subtitle: 'Terran Standard Year 3184 · Stratospheric Border',
    readingMinutes: 4,
    paragraphs: [
      'If you stood on the crust of Earth three thousand years after the Great Frost, you learned never to trust a clear horizon. Above the soot and low gray clouds hung a second sky—a silver-slate arc of orbital steel, mirror shutters, and tether spines spanning the equator like a welded halo.',
      'Between those two faces lived a planet made of television snow. Old-band receivers hummed with static bounced off the Ring’s underside; every broadcast carried a ghost echo half a second behind itself, as though Earth were still arguing with the century that froze it.',
      'Far beneath the northern permafrost, Meridian drills bit through masonry older than any orbital treaty—obsidian-dark vaults marked with tarnished brass compasses from an age historians called Through Frost and Myth. Even then, men had looked upward and argued over who owned the light.',
      'Now three signals pulsed on the same equilateral meridian: the deep furnace-hum of Meridian below the ice, the cold telemetry carrier of Aegis along the Ring, and the fractured twilight wave of Solaris drifting across the Pacific.',
      'Tonight, one of those frequencies would break the silence between the two faces of the sky.'
    ],
  },
  {
    id: 'ch-01',
    number: 'CHAPTER 01',
    title: 'Static Over the Old Continents',
    subtitle: 'Boreal Forge // Equatorial Anchor Alpha',
    readingMinutes: 5,
    paragraphs: [
      'The cathode monitor inside Railcar Four hissed before the picture snapped into focus. Warden Ilya Vane tapped the side of the housing with a gloved knuckle until the gray snow settled into a coastline he knew by heart: the jagged eastern trench of Boreal Forge, smoking against a dead overcast.',
      '“Ring shutter four is closing three minutes early,” his signal officer muttered, eyes fixed on the tabular clock. “Aegis is darkening the northern corridor.”',
      'Vane leaned forward, letting the pale phosphor glow trace the scar across his jaw. Above them, eighty kilometers up, Wing-Leader Lyra Solis-Chen was watching the exact same strip of Earth through a crystal-sharp orbital lens—yet seeing none of the frost, none of the iron, none of the people breathing radiator steam beneath the cloud deck.',
      'Two faces of one sky. Whichever side calibrated the next thirty seconds would decide whether the northern rail line fired blind into the storm or tore a window straight through the ceiling.'
    ],
  },
  {
    id: 'ch-02',
    number: 'CHAPTER 02',
    title: 'Three Signals on the Meridian',
    subtitle: 'Pacific Twilight Spires // Antarctic Array',
    readingMinutes: 5,
    paragraphs: [
      'At sea level in the Pacific, twilight never truly ended; it merely changed its angle behind the Aegis Ring. Admiral Kaelen Rivera stood on the wet catwalk of Mirror-Barge Alba while twelve square kilometers of angled reflectors tilted toward the equator.',
      'Half a world south, inside the Antarctic Listening Array, Hana Takahashi adjusted her headset as a clean harmonic cut straight through the analog static. Not Meridian. Not Aegis.',
      '“Every faction thinks this war is vertical—orbit against crust,” Hana whispered into her log recorder. “They forgot the planet still turns underneath both.”',
      'On her tactical plate, three vertices lit up in quiet succession: crimson in the north, cold cyan on the equator, amber across the dusk ocean. The triangle was closing.'
    ],
  },
];

export function getChapterById(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}
