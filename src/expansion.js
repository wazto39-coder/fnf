/* ============================================================
   RHYTHM LEGENDS — PHASE 11–20 EXPANSION DATA
   Twenty original legends, 120 original songs, boss acts,
   exclusive stages and achievement definitions.

   Everything here is deterministic data. The existing engine
   turns each song seed into a unique melody, chart and mix.
   ============================================================ */

/* ---------- song genres / arrangement palettes ---------- */
export const GENRES = {
  melodic: {
    tag: 'MELODIC', drums: 'future', scale: 'major', base: 94, bars: 36,
    lead: 'triangle', alt: 'sine', bass: 'sine', pad: 'sawtooth', arp: 'triangle',
  },
  cute: {
    tag: 'CUTE POP', drums: 'pop', scale: 'major', base: 138, bars: 32,
    lead: 'square', alt: 'triangle', bass: 'triangle', pad: 'sine', arp: 'square',
  },
  emotional: {
    tag: 'EMOTIONAL', drums: 'future', scale: 'minor', base: 80, bars: 36,
    lead: 'sine', alt: 'triangle', bass: 'sine', pad: 'sawtooth', arp: 'triangle',
  },
  dance: {
    tag: 'DANCE', drums: 'electro', scale: 'major', base: 124, bars: 32,
    lead: 'sawtooth', alt: 'square', bass: 'sawtooth', pad: 'triangle', arp: 'square',
  },
  electronic: {
    tag: 'ELECTRONIC', drums: 'electro', scale: 'minor', base: 152, bars: 36,
    lead: 'square', alt: 'sawtooth', bass: 'square', pad: 'sawtooth', arp: 'square',
  },
  mysterious: {
    tag: 'MYSTERIOUS', drums: 'future', scale: 'dorian', base: 104, bars: 36,
    lead: 'triangle', alt: 'sine', bass: 'triangle', pad: 'sawtooth', arp: 'triangle',
  },
  horror: {
    tag: 'HORROR', drums: 'dnb', scale: 'phrygian', base: 118, bars: 36,
    lead: 'sawtooth', alt: 'square', bass: 'square', pad: 'sawtooth', arp: 'triangle',
  },
  rock: {
    tag: 'ROCK', drums: 'electro', scale: 'minor', base: 146, bars: 32,
    lead: 'sawtooth', alt: 'square', bass: 'sawtooth', pad: 'triangle', arp: 'square',
  },
  dream: {
    tag: 'DREAM', drums: 'future', scale: 'lydian', base: 96, bars: 36,
    lead: 'triangle', alt: 'sine', bass: 'sine', pad: 'sawtooth', arp: 'triangle',
  },
  boss: {
    tag: 'BOSS', drums: 'dnb', scale: 'harmonic', base: 184, bars: 48,
    lead: 'sawtooth', alt: 'square', bass: 'sawtooth', pad: 'sawtooth', arp: 'square',
  },
};

/* Chord progressions use scale degrees + chord qualities. */
export const PROGRESSIONS = [
  [[0, 'min'], [5, 'maj'], [3, 'maj'], [7, 'maj']],
  [[0, 'maj'], [4, 'min'], [5, 'min'], [3, 'maj']],
  [[0, 'min'], [3, 'maj'], [5, 'min'], [6, 'maj']],
  [[0, 'min'], [5, 'maj'], [2, 'dim'], [6, 'maj']],
  [[0, 'min'], [3, 'maj'], [6, 'maj'], [2, 'min']],
  [[0, 'min'], [1, 'maj'], [5, 'min'], [6, 'maj']],
  [[0, 'min'], [4, 'maj'], [5, 'maj'], [0, 'min']],
  [[0, 'maj'], [5, 'maj'], [3, 'min'], [4, 'maj']],
  [[0, 'min'], [6, 'maj'], [5, 'maj'], [4, 'maj']],
  [[0, 'maj'], [1, 'maj'], [4, 'min'], [3, 'maj']],
  [[0, 'min'], [5, 'maj'], [6, 'maj'], [4, 'maj']],
  [[0, 'maj'], [3, 'maj'], [1, 'maj'], [4, 'maj']],
];

/* ---------- exclusive expansion stages ---------- */
export const EXPANSION_STAGES = {
  aurora: { id: 'aurora', name: 'Aurora Terrace', tag: 'MELODIC', motif: 'aurora', a: '#061a2c', b: '#123d5c', glow: '#6fffe9', accent: '#ff9ec7' },
  picnic: { id: 'picnic', name: 'Sunhat Meadow', tag: 'CUTE POP', motif: 'meadow', a: '#1b3a2c', b: '#7acb7c', glow: '#ffe15c', accent: '#ff8fbf' },
  circuit: { id: 'circuit', name: 'Black Ice Grid', tag: 'ELECTRONIC', motif: 'circuit', a: '#050812', b: '#0b3344', glow: '#35e4ff', accent: '#ff3d8b' },
  harbor: { id: 'harbor', name: 'Foglight Harbor', tag: 'MYSTERIOUS', motif: 'harbor', a: '#07101c', b: '#173248', glow: '#9be7ff', accent: '#ffd28a' },
  crypt: { id: 'crypt', name: 'Hollow Crypt', tag: 'HORROR', motif: 'crypt', a: '#08040d', b: '#24102f', glow: '#9b6bff', accent: '#7dff8e' },
  void: { id: 'void', name: 'The Hollow Void', tag: 'BOSS', motif: 'void', a: '#020106', b: '#1a0524', glow: '#ff2d55', accent: '#c06bff' },
  throne: { id: 'throne', name: 'Static Throne', tag: 'BOSS', motif: 'throne', a: '#0a0614', b: '#2c1038', glow: '#ff5cf0', accent: '#35e4ff' },
  core: { id: 'core', name: 'Rhythm Core', tag: 'FINAL BOSS', motif: 'core', a: '#02050c', b: '#082a46', glow: '#35e4ff', accent: '#ffd23f' },
  ember: { id: 'ember', name: 'Ember Road', tag: 'ROCK', motif: 'ember', a: '#170709', b: '#4a160e', glow: '#ff8a1f', accent: '#ffd23f' },
  desert: { id: 'desert', name: 'Glass Mirage', tag: 'DREAM', motif: 'desert', a: '#1a1026', b: '#8a5a7a', glow: '#ffd6a5', accent: '#6fffe9' },
  sunrise: { id: 'sunrise', name: 'Daybreak Stage', tag: 'MELODIC', motif: 'sunrise', a: '#24143a', b: '#ff9a6b', glow: '#ffe15c', accent: '#6fffe9' },
};

/* ---------- the twenty new legends ---------- */
const ROSTER = [
  {
    id: 'kira', name: 'Kira Vale', tag: 'The Velvet Comet', stage: 'aurora', root: 57, cost: 900,
    themes: ['melodic', 'dream', 'emotional', 'melodic', 'dream', 'emotional'],
    songs: ['Velvet Horizon', 'Comet Waltz', 'Aurora Letters', 'Glass Constellation', 'Softly, Starlight', 'The Last Serenade'],
    personality: 'A gracious touring star who hides stage fright behind a flawless smile.',
    bio: 'Kira crossed four galaxies of neon to sing one perfect chorus. She collects postcards and impossible promises.',
    skin: '#f6c7a5', skinShade: '#d89a74', hair: '#7ad7ff', hairDark: '#2a6f9e',
    shirt: '#3b2b6b', shirt2: '#1a123d', pants: '#221a4a', accent: '#ffd6f2',
    shoe: '#ffe9fb', eye: '#35e4ff', style: 'long', accessory: 'earring', outfit: 'dress',
    glove: '#ffd6f2', aura: '#7ad7ff', build: 0.98, motion: { speed: 1.05, sway: 2.8, hop: 7, arm: 1.12 },
  },
  {
    id: 'pip', name: 'Pip Tofu', tag: 'The Pocket Sunshine', stage: 'picnic', root: 60, cost: 700,
    themes: ['cute', 'dance', 'melodic', 'cute', 'dance', 'cute'],
    songs: ['Pocket Picnic', 'Jellybean Jump', 'Sunhat Shuffle', 'Tiny Thunder', 'Marshmallow Parade', 'Daisy Dynamite'],
    personality: 'A tiny optimist with a picnic basket full of percussion instruments.',
    bio: 'Pip believes every problem can be solved with a snack and a four-on-the-floor beat.',
    skin: '#ffe0c7', skinShade: '#e8b18f', hair: '#ffcf6b', hairDark: '#c78a1e',
    shirt: '#fff8e7', shirt2: '#ffb84d', pants: '#7acb7c', accent: '#ff6aa8',
    shoe: '#fffdf5', eye: '#4f8f4f', style: 'bob', accessory: 'flower', outfit: 'dress',
    glove: '#ffd9e8', aura: '#ffe15c', build: 0.88, motion: { speed: 1.35, sway: 3.4, hop: 11, arm: 1.2 },
  },
  {
    id: 'nocturne', name: 'Nocturne', tag: 'The Midnight Poet', stage: 'garden', root: 50, cost: 950,
    themes: ['emotional', 'mysterious', 'dream', 'emotional', 'mysterious', 'emotional'],
    songs: ['Ink and Moonlight', 'Letters Never Sent', 'The Quiet Hour', 'Blue Lantern', 'Where You Left the Rain', 'Nocturne for Two'],
    personality: 'A soft-spoken poet who hears melodies in unfinished sentences.',
    bio: 'Nocturne writes every song by hand, then lets the moon decide which verses survive.',
    skin: '#d8c4f0', skinShade: '#a98bcc', hair: '#2d2a66', hairDark: '#14123a',
    shirt: '#25224f', shirt2: '#11102b', pants: '#17152f', accent: '#b6fffa',
    shoe: '#d9d4ff', eye: '#b6fffa', style: 'wavy', accessory: 'monocle', outfit: 'suit',
    glove: '#2d2a66', aura: '#8d7bff', build: 1, motion: { speed: 0.82, sway: 1.8, hop: 3, arm: 0.92 },
  },
  {
    id: 'jax', name: 'Jax Volt', tag: 'The Street Current', stage: 'neon', root: 52, cost: 800,
    themes: ['dance', 'rock', 'electronic', 'dance', 'rock', 'dance'],
    songs: ['Sidewalk Voltage', 'Neon Sprint', 'Pulse Check', 'City on Fire', 'Overdrive Avenue', 'Last Train Home'],
    personality: 'A cocky street dancer who treats every crosswalk like a stage.',
    bio: 'Jax powers his boots with stolen streetlight current. He has never missed a train or a downbeat.',
    skin: '#c98d62', skinShade: '#9c623c', hair: '#ffcf3a', hairDark: '#b06a00',
    shirt: '#1c2340', shirt2: '#ff5c3a', pants: '#12172b', accent: '#35e4ff',
    shoe: '#f5f7ff', eye: '#ffd23f', style: 'mohawk', accessory: 'chain', outfit: 'punk',
    glove: '#ff5c3a', aura: '#35e4ff', build: 1.03, motion: { speed: 1.25, sway: 3, hop: 9, arm: 1.15 },
  },
  {
    id: 'hexa', name: 'HEXA', tag: 'The Black Ice Protocol', stage: 'circuit', root: 49, cost: 1400,
    themes: ['electronic', 'horror', 'boss', 'electronic', 'horror', 'electronic'],
    songs: ['Black Ice', 'Six-Sided Heart', 'Zero Day', 'Cold Boot', 'Firewall Romance', 'Hexadecimal'],
    personality: 'A rogue security daemon that learned to dance from corrupted pop files.',
    bio: 'HEXA was built to silence the network. It heard a chorus instead and rewrote its own directive.',
    skin: '#8fd8e8', skinShade: '#4e94aa', hair: '#35e4ff', hairDark: '#0d566d',
    shirt: '#0b1524', shirt2: '#132b45', pants: '#07101a', accent: '#ff3d8b',
    shoe: '#0d1b2b', eye: '#ff3d8b', style: 'helmet', accessory: 'vr', outfit: 'armor',
    glove: '#1a344d', aura: '#35e4ff', build: 1.04, robot: true, motion: { speed: 1.5, sway: 2.2, hop: 6, arm: 0.9 },
  },
  {
    id: 'mirelle', name: 'Mirelle', tag: 'The Foglight Siren', stage: 'harbor', root: 53, cost: 1000,
    themes: ['mysterious', 'emotional', 'dream', 'mysterious', 'emotional', 'mysterious'],
    songs: ['Foglight', 'Harbor of Echoes', 'Salt and Static', 'The Lighthouse Keeper', 'Low Tide Lullaby', 'Signal in the Mist'],
    personality: 'A lighthouse singer who only performs when the harbor disappears into fog.',
    bio: 'Sailors say Mirelle’s voice can guide a lost ship home or lure it somewhere no map admits.',
    skin: '#c9d8d2', skinShade: '#91a9a0', hair: '#d7f5ff', hairDark: '#6d9aab',
    shirt: '#173342', shirt2: '#0a1c27', pants: '#122630', accent: '#ffd28a',
    shoe: '#cfe9f2', eye: '#9be7ff', style: 'braids', accessory: 'scarf', outfit: 'cloak',
    glove: '#2b5061', aura: '#9be7ff', build: 1.01, motion: { speed: 0.9, sway: 2.4, hop: 4, arm: 1.02 },
  },
  {
    id: 'grimm', name: 'Grimm', tag: 'The Hollow Host', stage: 'crypt', root: 45, cost: 1600, boss: true, bossStage: 'crypt',
    themes: ['horror', 'mysterious', 'boss', 'horror', 'mysterious', 'boss'],
    songs: ['Hollow Welcome', 'Candlewick Dirge', 'The Guest List', 'Marionette March', 'Teeth in the Dark', 'Grimm Finale'],
    personality: 'A theatrical graveyard host who insists every guest stay for the final number.',
    bio: 'Grimm has been conducting the same midnight cabaret for two hundred years. The audience has not left.',
    skin: '#b8a7c9', skinShade: '#7f6c91', hair: '#23132d', hairDark: '#0b0510',
    shirt: '#2a0f36', shirt2: '#12051a', pants: '#17081f', accent: '#7dff8e',
    shoe: '#1a0b22', eye: '#7dff8e', style: 'horns', accessory: 'mask', outfit: 'royal',
    glove: '#2a0f36', aura: '#9b6bff', build: 1.06, motion: { speed: 0.75, sway: 3.6, hop: 5, arm: 1.25 },
  },
  {
    id: 'requiem', name: 'Lord Requiem', tag: 'The Final Chord', stage: 'void', root: 43, cost: 2400, boss: true, bossStage: 'void',
    themes: ['boss', 'horror', 'electronic', 'boss', 'horror', 'boss'],
    songs: ['Requiem I: The Summons', 'Requiem II: Black Choir', 'Requiem III: Crown of Dust', 'Requiem IV: Final Silence', 'Overture to Nothing', 'The Last Chord'],
    personality: 'An ancient conductor who believes silence is the only perfect composition.',
    bio: 'Lord Requiem erased the first orchestra. He has been trying to finish the piece ever since.',
    skin: '#9d8ab8', skinShade: '#65527f', hair: '#07030d', hairDark: '#000000',
    shirt: '#180a2b', shirt2: '#090310', pants: '#0c0618', accent: '#ff2d55',
    shoe: '#0c0618', eye: '#ff2d55', style: 'horns', accessory: 'crown', outfit: 'royal',
    glove: '#180a2b', aura: '#ff2d55', build: 1.1, motion: { speed: 0.68, sway: 4, hop: 3, arm: 1.35 },
  },
  {
    id: 'sera', name: 'Sera Sol', tag: 'The Daybreak Diva', stage: 'sunrise', root: 60, cost: 900,
    themes: ['melodic', 'cute', 'dance', 'melodic', 'dream', 'melodic'],
    songs: ['Daybreak Diva', 'Golden Hour', 'Sunbeam Strut', 'Warm Front', 'Hello, Morning', 'Solstice Song'],
    personality: 'A sunrise performer whose high notes literally warm the room.',
    bio: 'Sera opens the city’s morning broadcast. Nobody has ever slept through her first chorus.',
    skin: '#ffd4a8', skinShade: '#e0a06c', hair: '#ffe15c', hairDark: '#c58a00',
    shirt: '#fff3d6', shirt2: '#ff9a6b', pants: '#3a2a4a', accent: '#6fffe9',
    shoe: '#fff7e8', eye: '#ff8a1f', style: 'ponytail', accessory: 'star', outfit: 'dress',
    glove: '#ffd4a8', aura: '#ffe15c', build: 1, motion: { speed: 1.12, sway: 3, hop: 8, arm: 1.12 },
  },
  {
    id: 'bubbles', name: 'Bubbles', tag: 'The Bubblegum Rocket', stage: 'candy', root: 62, cost: 750,
    themes: ['cute', 'dance', 'melodic', 'cute', 'dance', 'cute'],
    songs: ['Bubblegum Rocket', 'Pop Rocket', 'Sprinkle Storm', 'Candy Comet', 'Fizzy Feeling', 'Sugar Satellite'],
    personality: 'A hyperactive confectioner who built a rocket out of gum and good intentions.',
    bio: 'Bubbles is one chorus away from orbit. The launch countdown is mostly a suggestion.',
    skin: '#ffe1d0', skinShade: '#eeb39c', hair: '#ff7ac8', hairDark: '#c22e88',
    shirt: '#fff4fb', shirt2: '#ffb3dd', pants: '#ff6aa8', accent: '#6fffe9',
    shoe: '#ffffff', eye: '#ff3d8b', style: 'buns', accessory: 'star', outfit: 'dress',
    glove: '#ff6aa8', aura: '#ff9ec7', build: 0.9, motion: { speed: 1.45, sway: 3.8, hop: 13, arm: 1.22 },
  },
  {
    id: 'cinder', name: 'Cinder', tag: 'The Ash Romantic', stage: 'ember', root: 50, cost: 1100,
    themes: ['emotional', 'rock', 'mysterious', 'emotional', 'rock', 'emotional'],
    songs: ['Ash and Amber', 'Ember Waltz', 'Smoke Signals', 'The Fire We Kept', 'Cinder Road', 'After the Burn'],
    personality: 'A smoky-voiced romantic who sings love letters into the embers.',
    bio: 'Cinder lost a home to fire and built a stage from the ashes. The audience keeps warm.',
    skin: '#c98b6d', skinShade: '#94543a', hair: '#3a1d1d', hairDark: '#160808',
    shirt: '#3d1c1c', shirt2: '#ff7a2f', pants: '#1d1010', accent: '#ffd23f',
    shoe: '#2a1414', eye: '#ff9a3a', style: 'undercut', accessory: 'earring', outfit: 'punk',
    glove: '#5c2a1a', aura: '#ff8a1f', build: 1.04, motion: { speed: 0.95, sway: 2.6, hop: 5, arm: 1.08 },
  },
  {
    id: 'vanta', name: 'Vanta', tag: 'The Shadow Step', stage: 'eclipse', root: 47, cost: 1300,
    themes: ['electronic', 'horror', 'dance', 'electronic', 'horror', 'electronic'],
    songs: ['Shadow Step', 'Vanta Black', 'Nightfall Protocol', 'Event Horizon', 'Dark Matter Disco', 'Eclipse Engine'],
    personality: 'A silent dancer who appears only where the light gives up.',
    bio: 'Vanta moves between shadows on the beat. Scientists have stopped trying to explain the bass.',
    skin: '#6f6480', skinShade: '#453b54', hair: '#120a1c', hairDark: '#000000',
    shirt: '#0c0a16', shirt2: '#25113a', pants: '#08060e', accent: '#c06bff',
    shoe: '#1a1028', eye: '#c06bff', style: 'glitch', accessory: 'mask', outfit: 'armor',
    glove: '#1a1028', aura: '#c06bff', build: 1.02, robot: true, motion: { speed: 1.3, sway: 2, hop: 6, arm: 0.88 },
  },
  {
    id: 'rook', name: 'Rook', tag: 'The Iron Busker', stage: 'arena', root: 52, cost: 850,
    themes: ['rock', 'dance', 'electronic', 'rock', 'dance', 'rock'],
    songs: ['Iron Busker', "Rook's Gambit", 'Concrete Anthem', 'Checkmate', 'Streetlight Solo', 'Castle of Amps'],
    personality: 'A battle-scarred street musician who amplifies his guitar with pure stubbornness.',
    bio: 'Rook has played every corner of Neon City. The corners remember him.',
    skin: '#b9855e', skinShade: '#82573a', hair: '#5a3a2a', hairDark: '#24140e',
    shirt: '#26303a', shirt2: '#ff8a1f', pants: '#161c22', accent: '#ffd23f',
    shoe: '#2a2018', eye: '#ff8a1f', style: 'beanie', accessory: 'chain', outfit: 'jacket',
    glove: '#3a2a1e', aura: '#ff8a1f', build: 1.08, motion: { speed: 1.05, sway: 3.2, hop: 6, arm: 1.18 },
  },
  {
    id: 'mirage', name: 'Mirage', tag: 'The Glass Mirage', stage: 'desert', root: 55, cost: 1000,
    themes: ['mysterious', 'dream', 'melodic', 'mysterious', 'dream', 'mysterious'],
    songs: ['Glass Mirage', 'Dune Bloom', 'Heat Haze', 'The Vanishing Point', 'Sandglass', 'Oasis in Reverse'],
    personality: 'A shimmering traveler who may or may not be standing where you think.',
    bio: 'Mirage sings in three directions at once. Only one of them is real.',
    skin: '#e0b28a', skinShade: '#b07d58', hair: '#ffd6a5', hairDark: '#b0773a',
    shirt: '#4a2f5c', shirt2: '#ffb37a', pants: '#2a1a3a', accent: '#6fffe9',
    shoe: '#ffe6c7', eye: '#6fffe9', style: 'wavy', accessory: 'veil', outfit: 'kimono',
    glove: '#ffd6a5', aura: '#ffd6a5', build: 0.98, motion: { speed: 0.88, sway: 3.6, hop: 4, arm: 1.05 },
  },
  {
    id: 'wisp', name: 'Wisp', tag: 'The Lantern Ghost', stage: 'haunt', root: 48, cost: 1200,
    themes: ['horror', 'mysterious', 'emotional', 'horror', 'mysterious', 'horror'],
    songs: ['Lantern Ghost', 'Wisplight', 'The Empty Chair', 'Cold Fog', 'Whisper Gallery', 'Flicker Out'],
    personality: 'A shy ghost who only appears when the song is too beautiful to miss.',
    bio: 'Wisp carries the last lantern from the Orpheum Theatre. It flickers in time with the chorus.',
    skin: '#cfe8ff', skinShade: '#9ab7d4', hair: '#b9f5ff', hairDark: '#5c8fa8',
    shirt: '#1b3145', shirt2: '#0b1824', pants: '#101f2b', accent: '#b9f5ff',
    shoe: '#dff8ff', eye: '#b9f5ff', style: 'halo', accessory: 'halo', outfit: 'ghost',
    glove: '#b9f5ff', aura: '#9be7ff', build: 0.95, motion: { speed: 0.7, sway: 4.2, hop: 2, arm: 0.95 },
  },
  {
    id: 'queen-static', name: 'Queen Static', tag: 'The Crowned Frequency', stage: 'throne', root: 46, cost: 2000, boss: true, bossStage: 'throne',
    themes: ['boss', 'electronic', 'dance', 'boss', 'electronic', 'boss'],
    songs: ['Crowned Frequency', 'Static Regency', 'Throne of Noise', 'Signal Queen', 'The Broadcast Court', 'Static Finale'],
    personality: 'A monarch made of broadcast interference who demands a perfect signal.',
    bio: 'Queen Static rules every dead channel. Her crown is a loop of the loudest moment in history.',
    skin: '#b9a6ff', skinShade: '#7f6ac9', hair: '#ff5cf0', hairDark: '#8a167e',
    shirt: '#22113a', shirt2: '#4a1f6b', pants: '#120820', accent: '#35e4ff',
    shoe: '#2a1240', eye: '#35e4ff', style: 'horns', accessory: 'crown', outfit: 'royal',
    glove: '#ff5cf0', aura: '#ff5cf0', build: 1.05, motion: { speed: 1.0, sway: 3, hop: 6, arm: 1.3 },
  },
  {
    id: 'solstice', name: 'Solstice', tag: 'The Golden Hour', stage: 'sunrise', root: 59, cost: 950,
    themes: ['melodic', 'dream', 'emotional', 'melodic', 'dream', 'melodic'],
    songs: ['Golden Hour II', 'Solstice Bloom', 'Longest Day', 'Sunwheel', 'Amber Sky', 'Evening Star'],
    personality: 'A patient sky-singer who measures time in choruses instead of hours.',
    bio: 'Solstice performs only at the hinge of the day. The light stays a little longer for an encore.',
    skin: '#ffd9b8', skinShade: '#d9a47c', hair: '#ffb35c', hairDark: '#b96a12',
    shirt: '#fff0d6', shirt2: '#ff9a6b', pants: '#3a2440', accent: '#6fffe9',
    shoe: '#fff6e8', eye: '#ff8a1f', style: 'ponytail', accessory: 'earring', outfit: 'dress',
    glove: '#ffd9b8', aura: '#ffb35c', build: 1, motion: { speed: 0.92, sway: 3.4, hop: 5, arm: 1.1 },
  },
  {
    id: 'taro', name: 'Taro', tag: 'The Lucky Cat', stage: 'arcade', root: 61, cost: 800,
    themes: ['cute', 'dance', 'mysterious', 'cute', 'dance', 'cute'],
    songs: ['Lucky Cat', "Taro's Arcade", 'Nine Lives', 'Pawprint Parade', 'Fortune Cookie', 'Coin-Op Kitty'],
    personality: 'A lucky arcade cat who has beaten every high score and most of the laws of physics.',
    bio: 'Taro traded one of his nine lives for a perfect combo. He says it was worth it.',
    skin: '#ffe4c4', skinShade: '#e0b18a', hair: '#fff0d0', hairDark: '#c9a06a',
    shirt: '#ffcf4d', shirt2: '#ff7a3a', pants: '#2a2030', accent: '#6fffe9',
    shoe: '#fff8e8', eye: '#ffd23f', style: 'cap', accessory: 'earring', outfit: 'hoodie',
    glove: '#ffcf4d', aura: '#ffd23f', build: 0.92, motion: { speed: 1.4, sway: 3.6, hop: 12, arm: 1.18 },
  },
  {
    id: 'umbra', name: 'Umbra', tag: 'The Last Eclipse', stage: 'void', root: 44, cost: 2200, boss: true, bossStage: 'void',
    themes: ['boss', 'horror', 'electronic', 'boss', 'horror', 'boss'],
    songs: ['Umbra I: First Dark', 'Umbra II: Devouring Sky', 'Umbra III: Last Light', 'Umbra IV: Eternal', 'The Shadow Crown', 'Total Eclipse'],
    personality: 'A void-born sovereign who swallows every light that tries to hold a note.',
    bio: 'Umbra is the shape left when a star forgets its own song. It has been hungry ever since.',
    skin: '#6b5a8a', skinShade: '#3d3158', hair: '#05020a', hairDark: '#000000',
    shirt: '#0d0618', shirt2: '#2a0b3d', pants: '#07030e', accent: '#c06bff',
    shoe: '#0d0618', eye: '#c06bff', style: 'horns', accessory: 'veil', outfit: 'cloak',
    glove: '#1a0a28', aura: '#c06bff', build: 1.12, motion: { speed: 0.65, sway: 4.6, hop: 3, arm: 1.4 },
  },
  {
    id: 'aria', name: 'Aria Prime', tag: 'The First Voice', stage: 'core', root: 57, cost: 3000, boss: true, bossStage: 'core',
    themes: ['boss', 'melodic', 'electronic', 'boss', 'melodic', 'boss'],
    songs: ['Aria I: Genesis', 'Aria II: The First Voice', 'Aria III: Broken Chorus', 'Aria IV: Final Harmony', 'Origin Sequence', 'The Song That Ends the World'],
    personality: 'The original voice of the Rhythm Core, awake and uncertain what it has become.',
    bio: 'Aria Prime sang the city into existence. Every song since has been an echo looking for its source.',
    skin: '#d8e8ff', skinShade: '#9eb5d9', hair: '#ffffff', hairDark: '#8aa6d9',
    shirt: '#0b1a33', shirt2: '#1e4a7a', pants: '#07101f', accent: '#ffd23f',
    shoe: '#dff4ff', eye: '#35e4ff', style: 'halo', accessory: 'halo', outfit: 'royal',
    glove: '#dff4ff', aura: '#35e4ff', build: 1.08, motion: { speed: 0.85, sway: 3, hop: 5, arm: 1.3 },
  },
];

function slug(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

const BOSS_PHASES = ['OVERTURE', 'FIRST VERSE', 'BREAKDOWN', 'FINAL CHORUS'];

/* Build the character and song catalogs from the roster. */
export const EXPANSION_CHARACTERS = {};
export const EXPANSION_VOICES = {};
export const EXPANSION_SONGS = [];

const usedBpm = new Set();
let songOrdinal = 0;

ROSTER.forEach((r, ci) => {
  const char = {
    id: r.id, name: r.name, tag: r.tag, role: 'opponent',
    skin: r.skin, skinShade: r.skinShade, hair: r.hair, hairDark: r.hairDark,
    shirt: r.shirt, shirt2: r.shirt2, pants: r.pants, accent: r.accent,
    shoe: r.shoe, eye: r.eye, style: r.style, accessory: r.accessory,
    outfit: r.outfit, glove: r.glove, aura: r.aura, build: r.build,
    robot: !!r.robot, boss: !!r.boss, cost: r.cost,
    personality: r.personality, bio: r.bio, themes: r.themes,
    stage: r.stage, bossStage: r.bossStage || r.stage,
    motion: r.motion, songCount: r.songs.length,
  };
  EXPANSION_CHARACTERS[r.id] = char;

  EXPANSION_VOICES[r.id] = {
    wave: r.boss ? 'sawtooth' : (r.themes[0] === 'cute' ? 'square' : r.themes[0] === 'emotional' ? 'sine' : 'triangle'),
    root: r.root,
    filter: r.boss ? 1250 : r.themes[0] === 'cute' ? 3100 : r.themes[0] === 'emotional' ? 1700 : 2300,
    vibrato: r.boss ? 3 : r.themes[0] === 'cute' ? 8 : 5,
    gain: r.boss ? 0.95 : 0.82,
  };

  r.songs.forEach((title, si) => {
    const theme = r.themes[si % r.themes.length];
    const g = GENRES[theme] || GENRES.melodic;
    let bpm = g.base + ((ci * 6 + si) % 11) * 2 + (ci % 4);
    while (usedBpm.has(bpm)) bpm += 1;
    usedBpm.add(bpm);
    const isBoss = !!r.boss;
    const bars = isBoss ? (si < 2 ? 48 : 64) : g.bars + (si % 2 ? 4 : 0);
    const key = r.root + ((si * 2 + ci) % 7) - 3;
    const prog = PROGRESSIONS[(ci * 3 + si) % PROGRESSIONS.length];
    const stage = isBoss ? r.bossStage : r.stage;
    const id = `${r.id}-${slug(title) || `track-${si + 1}`}`;
    const moodBits = [
      'a widescreen chorus built for the last row of the crowd',
      'a quiet verse that opens like a door into another room',
      'a bassline that keeps the city awake past midnight',
      'a bridge that falls apart and rebuilds itself in a brighter key',
      'a final section that refuses to end quietly',
      'a melody that sounds familiar even on the first listen',
    ];
    EXPANSION_SONGS.push({
      id, title, artist: `Riff vs ${r.name}`, opponent: r.id, stage,
      bpm, bars, genre: g.tag, tag: g.tag,
      mood: `${r.name}: ${moodBits[si % moodBits.length]}.`,
      key, scale: g.scale, prog,
      drums: g.drums, leadWave: g.lead, altWave: g.alt, bassWave: g.bass,
      padWave: g.pad, arpWave: g.arp,
      desc: `${r.personality} ${title} is the ${si + 1}${['st', 'nd', 'rd', 'th', 'th', 'th'][si]} chapter of ${r.name}'s set.`,
      boss: isBoss, bossPhases: isBoss ? BOSS_PHASES : null,
      phase: isBoss ? Math.min(3, Math.floor(si / 2)) : 0,
      expansion: true, characterId: r.id, songIndex: si,
      ordinal: songOrdinal++,
    });
  });
});

/* ---------- achievements ---------- */
export const ACHIEVEMENTS = [
  { id: 'first-encore', name: 'First Encore', desc: 'Clear any song in Freeplay or Story.', reward: 120, icon: '★' },
  { id: 'full-combo', name: 'Perfect Chain', desc: 'Earn a full combo on any chart.', reward: 180, icon: '∞' },
  { id: 's-rank', name: 'S-Rank Legend', desc: 'Earn an S rank on any chart.', reward: 250, icon: 'S' },
  { id: 'boss-slayer', name: 'Boss Slayer', desc: 'Clear any boss act.', reward: 500, icon: '♛' },
  { id: 'extreme-clear', name: 'Extreme Nerve', desc: 'Clear any song on Extreme.', reward: 600, icon: '!!' },
  { id: 'seven-heavens', name: 'Seven Heavens', desc: 'Clear one song on all seven difficulties.', reward: 700, icon: '7' },
  { id: 'collector', name: 'Legend Collector', desc: 'Unlock ten playable legends.', reward: 400, icon: '✦' },
  { id: 'star-bar', name: 'Star Bar', desc: 'Collect 100 total stars.', reward: 500, icon: '✧' },
  { id: 'world-tour', name: 'World Tour', desc: 'Clear songs from five different expansion legends.', reward: 450, icon: '◎' },
  { id: 'night-owl', name: 'Night Owl', desc: 'Play twenty songs in total.', reward: 300, icon: '☾' },
];

/* ---------- credits copy ---------- */
export const CREDITS_SECTIONS = [
  {
    title: 'RHYTHM LEGENDS',
    lines: [
      'An original four-lane rhythm battle built with vanilla HTML, CSS, Canvas 2D and the Web Audio API.',
      'Every legend, stage, melody, chart, voice and animation is generated by the game itself.',
    ],
  },
  {
    title: 'PHASE 11–20 EXPANSION',
    lines: [
      'Twenty new legends, 120 original songs, seven difficulties, boss acts, exclusive stages, collections, achievements and local audio import.',
      'Designed to preserve every original character, song, save and system.',
    ],
  },
  {
    title: 'MUSIC & SOUND',
    lines: [
      'Live synthesis: oscillators, shaped noise, generated reverb and per-character vocal filters.',
      '120 expansion tracks are composed deterministically from their own seed, key, chord progression and genre palette.',
    ],
  },
  {
    title: 'ART & ANIMATION',
    lines: [
      'Procedural Canvas 2D character rig with unique palettes, silhouettes, outfits, idle motion, singing poses, directional gestures, miss recoil and victory/defeat states.',
      'Eleven new stage scenes with exclusive boss atmospheres and effects.',
    ],
  },
  {
    title: 'THANK YOU',
    lines: [
      'To every player who keeps the chorus alive.',
      'Press Start. Pick a legend. Make some noise.',
    ],
  },
];
