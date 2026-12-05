export const STORY_WEEKS = [
  {
    id: 'week1', songId: 'neon-dawn', opponent: 'vex', title: 'Neon Dawn',
    chapter: 'Week 1', tagline: 'The rooftop challenge', stage: 'neon',
    unlock: 'echo', unlockName: 'Echo', accent: '#35e4ff',
    intro: [
      { who: 'narrator', text: 'Neon City has not heard a real melody in years. Tonight, a street singer named Riff plugs into the Rhythm Core.' },
      { who: 'vex', text: 'Well, well. The rooftop belongs to Vex. Turn that amp off before you embarrass yourself.' },
      { who: 'riff', text: 'Funny. I was just about to wake this city up.' },
      { who: 'vex', text: 'Then prove it. Four lanes. No autotune. Let us see who the crowd remembers.' },
    ],
    win: [
      { who: 'narrator', text: 'The rooftop erupts. Somewhere below, a thousand windows light up in time with the beat.' },
      { who: 'vex', text: 'Not bad, songbird. Maybe the city still has a pulse. Take this old loop pedal. You will need it.' },
      { who: 'echo', text: 'You made the rooftops sing again. I am coming with you. Somebody has to keep that amp from exploding.' },
    ],
  },
  {
    id: 'week2', songId: 'sugar-rush', opponent: 'mochi', title: 'Sugar Rush',
    chapter: 'Week 2', tagline: 'Carnival of chaos', stage: 'candy',
    unlock: 'mochi', unlockName: 'Mochi', accent: '#ff9ec7',
    intro: [
      { who: 'narrator', text: 'The trail leads to the Sugar Carnival, where the ferris wheel spins in 4/4 and the cotton candy is legally a percussion instrument.' },
      { who: 'mochi', text: 'Welcome to the Sugar Carnival! One rule: nobody out-sings Mochi.' },
      { who: 'riff', text: 'I am just here for the cotton candy.' },
      { who: 'mochi', text: 'Then you have to earn it, sweetheart. Hit every note or the sprinkles get sad.' },
    ],
    win: [
      { who: 'mochi', text: 'No fair! You made the ferris wheel spin on beat! Okay, okay. You are sweet enough. Mochi joins the band!' },
      { who: 'riff', text: 'Welcome aboard. Try not to turn the tour bus into a cake.' },
      { who: 'mochi', text: 'No promises!' },
    ],
  },
  {
    id: 'week3', songId: 'thunder-circuit', opponent: 'bolt', title: 'Thunder Circuit',
    chapter: 'Week 3', tagline: 'Voltage duel', stage: 'arena',
    unlock: 'bolt', unlockName: 'Bolt', accent: '#ff8a1f',
    intro: [
      { who: 'narrator', text: 'Beneath the city, the Thunder Circuit hums with ten thousand amps. A machine waits at the center of the grid.' },
      { who: 'bolt', text: 'UNIT 808 ONLINE. DETECTING: one human with excessive confidence.' },
      { who: 'riff', text: 'You are a robot with a subwoofer for a heart. We are going to get along.' },
      { who: 'bolt', text: 'CHALLENGE ACCEPTED. VOLTAGE: MAXIMUM. LOSER: REBOOTED.' },
    ],
    win: [
      { who: 'bolt', text: 'SYSTEM... OVERHEATED. ERROR: RESPECT. Your rhythm exceeds factory specifications.' },
      { who: 'riff', text: 'So, want to join the band? We have snacks.' },
      { who: 'bolt', text: 'SNACKS DETECTED. Bolt will accompany you. Please do not unplug me during the chorus.' },
    ],
  },
  {
    id: 'week4', songId: 'midnight-bloom', opponent: 'luna', title: 'Midnight Bloom',
    chapter: 'Week 4', tagline: 'The moonlit garden', stage: 'garden',
    unlock: 'luna', unlockName: 'Luna', accent: '#b6fffa',
    intro: [
      { who: 'narrator', text: 'Beyond the last neon street, a garden glows under a moon that never sets. The flowers lean in to listen.' },
      { who: 'luna', text: 'The garden only blooms for those who listen. You play loudly, city boy.' },
      { who: 'riff', text: 'Loud is how I say hello. But I can listen too.' },
      { who: 'luna', text: 'Then follow the fireflies. If you miss a note, the moon will remember.' },
    ],
    win: [
      { who: 'luna', text: 'The flowers opened for you. I have not seen that in a hundred seasons. I will bring the moonlight.' },
      { who: 'riff', text: 'And I will bring the amp. Together we might actually wake this city up.' },
      { who: 'luna', text: 'Then let us hurry. The eclipse is already rising.' },
    ],
  },
  {
    id: 'week5', songId: 'final-eclipse', opponent: 'nyx', title: 'Final Eclipse',
    chapter: 'Finale', tagline: 'Silence versus song', stage: 'eclipse',
    unlock: 'nyx', unlockName: 'Nyx', accent: '#ff3d5e',
    intro: [
      { who: 'narrator', text: 'The Eclipse Spire rises above Neon City. The Rhythm Core flickers. The sky begins to go dark.' },
      { who: 'nyx', text: 'I built the silence. No missed notes. No heartbreak. No noise. Why would you bring it back?' },
      { who: 'riff', text: 'Because a song is not perfect. It is alive. And alive is louder than silence.' },
      { who: 'nyx', text: 'Then let the eclipse decide. If you falter, the Rhythm Core goes dark forever.' },
    ],
    win: [
      { who: 'narrator', text: 'The eclipse cracks. Light pours through the spire, and every rooftop, garden, and arcade in Neon City sings at once.' },
      { who: 'nyx', text: 'You did not beat me. You reminded me. Keep the stage, songbird. I will be watching.' },
      { who: 'riff', text: 'Come on, legends. One more chorus.' },
      { who: 'narrator', text: 'RHYTHM LEGENDS — the city has its beat back. Freeplay, all difficulties and the bonus signal are yours. Keep the chorus alive.' },
    ],
  },
];

export const WEEK_BY_SONG = Object.fromEntries(STORY_WEEKS.map((w, i) => [w.songId, { ...w, index: i }]));

export const STORY_INTRO = [
  { who: 'narrator', text: 'Neon City, 2088. The Rhythm Core is fading, and the city is forgetting how to sing.' },
  { who: 'riff', text: 'Then I guess it is up to one street singer with a broken amp and too much nerve.' },
];

export function weekIndexForSong(songId) {
  return STORY_WEEKS.findIndex(w => w.songId === songId);
}
