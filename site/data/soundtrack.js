export const SOUNDTRACK_TRACKS = [
  {
    id: 'bewitched',
    channel: 'CH-01',
    title: 'BEWITCHED',
    shortTitle: 'BEWITCHED',
    artist: 'World Beyond (feat. Maritza & Nicholas Standing)',
    album: 'Blindsight',
    sourceMode: 'youtube',
    youtubeId: 'WaG-3w3ZkrU',
    youtubeUrl: 'https://www.youtube.com/watch?v=WaG-3w3ZkrU',
    localSrc: '',
  },
  {
    id: 'ra3-uprising',
    channel: 'CH-02',
    title: 'RED ALERT 3: UPRISING THEME',
    shortTitle: 'RA3: UPRISING',
    artist: 'James Hannigan (Soviet March)',
    album: 'C&C: Red Alert 3 OST',
    sourceMode: 'youtube',
    youtubeId: 'l_rbFhbcbT8',
    youtubeUrl: 'https://www.youtube.com/watch?v=l_rbFhbcbT8',
    localSrc: '',
  },
];

export function getTrackById(id) {
  return SOUNDTRACK_TRACKS.find((t) => t.id === id) || SOUNDTRACK_TRACKS[0];
}
