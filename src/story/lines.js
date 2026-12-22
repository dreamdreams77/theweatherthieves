/**
 * Story text for the deeper arc (all original): the chapter-end beats that build toward the chapter 4 reveal, Ophelia's motive,
 * Fen's quiet backstory (seeded as idle lines in every chapter), and the epilogue.
 *
 * The backstory, for reference:
 *  - Hushholm was a tiny island at the very edge of the sky. Its weather was kept by Keeper Maren (Granny Mossback's sister).
 *    Fen was her apprentice; Ophelia is her granddaughter, who could "hear snowflakes land".
 *  - The night Maren died, the Long Gale blew Hushholm's weather clean off the edge of the world. Only one small cloud was
 *    left — Drizzle — and she clung to Fen. Grieving and afraid of losing her too, Fen left and never went back.
 *  - Ophelia stayed. Nobody came. She promised no storm would ever take weather from anyone again, so she sewed a kite-cape
 *    from Hushholm's last kite and started "keeping weather safe" in jars. Misguided protection, not malice.
 *  - Fen's gloom is grief plus guilt, and the fear that anything he loves will be taken (he hates jars). It lifts in ch4.
 */

/** extra Fen idle lines, one gentle hint at a time (ch1 lines are appended to FEN_TALK, ch2-4 to the chapter's fenIdle) */
export const FEN_SEEDS = {
  1: ['Islands at the edge of the sky go quiet first. ...I read that somewhere. Probably.', 'I do not like jars. Nothing personal. I simply do not like them.', 'Drizzle has followed me for a very long time. Longer than anyone should have to.'],
  2: ['My old island had a weathervane too. It never pointed anywhere but home.', 'We had a rain festival once. I was in charge of the drizzle section. ...It went very well, actually.', 'If anyone ever tries to bottle Drizzle, they will have to bottle me first.'],
  3: ['I used to know a girl who could hear snowflakes land. She would be taller now.', 'Snow on a still forest. It reminds me of a winter I left somewhere I should not have.', 'Every flake is different, they say. So is every goodbye. Do not ask.'],
  4: ['Whoever built this place was very, very scared of losing something.', 'A whole factory of jars. I feel like a raincloud at a sponge convention.', 'Keeper Maren used to say: weather is not owned, it is borrowed. I wish I had listened harder.'],
};

/** villagers' rumours about the small caped stranger (appended the second time you chat with someone) */
export const RUMOURS = {
  2: {
    orla: 'A little someone in a patched cape bought string from my stall last spring. Miles of it. Kite string, I would wager.',
    granny: 'There was a girl who flew kites at the edge of the sky. Patched them herself. I have not seen her in six winters.',
    pib: 'Somebody left a thank-you note on my puddle the night the rain vanished. A THANK-YOU note. For a puddle! Very polite thief.',
  },
  3: {
    bramble: 'We saw a kite in the snow! It had a person under it! Or a very determined coat!',
    burr: 'Kite went over the trees, the night the snow stopped. It was crying, I think. ...Kites do not cry. Forget I said it.',
    flicker: 'My instruments picked up a very small, very sad pressure front. Moving against the wind. On purpose.',
  },
};

// ---------------------------------------------------------------- chapter-end beats (captions: [start, end, text, who?])
export const END_BEATS = {
  1: {
    title: 'Meanwhile, far across the sky…',
    caps: [
      [0.6, 4.0, 'Far across the sky, someone had watched the jar open.'],
      [4.4, 7.8, 'Someone small, riding a kite sewn from patches.'],
      [8.4, 11.2, '…Juno. Did you see that?', 'fen'],
      [11.4, 13.4, 'See what?', 'juno'],
      [13.6, 16.6, 'Nothing. Probably nothing. It is always nothing — until it is something.', 'fen'],
    ],
  },
  2: {
    title: 'A note in a jar',
    caps: [
      [0.6, 3.6, 'On the rim of the fountain sat a little jar that nobody remembered leaving.'],
      [4.0, 8.8, '“To whoever keeps opening my jars: please be careful with it. Weather is so easy to lose. — O.”', 'note'],
      [9.2, 12.4, 'Salt-rain on the paper. Only one island ever had salt-rain.', 'fen'],
      [12.8, 15.8, 'Fen? You have gone very quiet. Quieter than usual.', 'juno'],
    ],
  },
  3: {
    title: 'Footprints in the snow',
    caps: [
      [0.6, 3.8, 'Small footprints, leading away from the jar. Then a scrap of patched cloth, caught on a twig.'],
      [4.2, 7.6, 'This patch is the Hushholm wave. I sewed the first one myself. A long time ago.', 'fen'],
      [8.0, 10.6, 'Fen… who are you thinking of?', 'juno'],
      [11.0, 14.6, 'Someone very small. Who I promised to come back for. Thunder next — and then, I think, we will both find out.', 'fen'],
    ],
  },
};

// ---------------------------------------------------------------- chapter 4: the reveal
export const REVEAL_CAPS = [
  [0.4, 3.6, 'Behind the Engine Door, the jars went on and on, humming softly in the dark.'],
  [4.0, 7.8, 'And beside the greatest jar of all, a small figure in a patched kite-cape was waiting.'],
];
export const REVEAL = [
  { who: 'narrator', text: 'The Great Engine door ground open. Inside, a small figure in a patched kite-cape stood very still beside an enormous jar.' },
  { who: 'ophelia', ex: 'worried', text: 'Please do not shout. The jars do not like shouting. ...I only borrowed them.' },
  { who: 'juno', ex: 'surprised', text: 'You are the thief? You took the weather — all of it?' },
  { who: 'ophelia', ex: 'sad', text: 'My name is Ophelia. I come from Hushholm, the little island at the very edge of the sky. My grandmother, Keeper Maren, looked after its weather.' },
  { who: 'ophelia', ex: 'sad', text: 'The night she died, the Long Gale came. It blew our rain and our sun and our snow right off the edge of the world. I held on to the weathervane all night. In the morning the sky was empty — and nobody came.' },
  { who: 'ophelia', ex: 'worried', text: 'So I promised that no storm would ever take weather from anyone again. In a jar, nothing can blow it away. I was keeping it safe. ...I was keeping it SAFE.' },
  { who: 'fen', ex: 'sad', anim: 'sigh', text: 'Ophelia. Little Ophelia. You used to hear snowflakes land.' },
  { who: 'ophelia', ex: 'surprised', text: '...Fen? You were her apprentice. You left. You took the last cloud of Hushholm with you and you never came back.' },
  { who: 'fen', ex: 'sad', text: 'I did. Drizzle was the only weather the gale did not take, and I was so afraid of losing her too that I ran, and kept her small and grey and close. I have been gloomy for a very long time, Ophelia. It was easier than being sorry.' },
  { who: 'fen', ex: 'sad', text: 'I am sorry. I should have come back for you.' },
  { who: 'juno', ex: 'happy', text: 'Weather in a jar cannot blow away — but it cannot rain on anyone either. Everybody out there has been looking up at nothing, just like you did.' },
  { who: 'ophelia', ex: 'worried', text: '...Like me. Oh. Oh, I made the whole sky into Hushholm. That is the opposite of what I wanted.' },
  { who: 'juno', ex: 'happy', text: 'Then let us fix it. Not by keeping weather — by looking after it. Together.' },
  { who: 'ophelia', ex: 'worried', text: 'The Great Jar only opens for sunshine and rain at once. I never learned how... because I never had anyone to hold the other half.' },
  { who: 'fen', ex: 'neutral', text: 'You do now. Look — Drizzle remembers you. She is raining on your boots.' },
];
export const FINALE4 = [
  { who: 'narrator', text: 'Sunshine and rain met above the Great Jar — and the whole sky exhaled.' },
  { who: 'ophelia', ex: 'excited', text: 'They are going home! Sun to the Sunken Sky, rain to the village, snow to the forest — all of them, all at once!' },
  { who: 'gus', ex: 'happy', text: 'THAT WAS THE BEST THUNDER I HAVE EVER HEARD! ...(Wipes eye.) Dust. Machines make dust.' },
  { who: 'ophelia', ex: 'sad', text: 'I am sorry. To the village, to the forest, to everyone who looked up and saw nothing. I am going to say it to every one of them myself.' },
  { who: 'fen', ex: 'happy', text: 'Drizzle is raining on me, the sun is on my back and there is snow in my moustache. ...I find I do not mind.' },
  { who: 'juno', ex: 'love', anim: 'cheer', text: 'Ophelia — will you look after the weather with us? Not in jars. Out in the sky, where everyone can see it. Every day, together?' },
  { who: 'ophelia', ex: 'love', text: 'Together. Yes. I would like that more than anything.' },
  { who: 'narrator', text: 'And on the very last page of Fen’s notebook, in careful handwriting: “Forecast: partly everything — and we are all in it.”' },
];

// ---------------------------------------------------------------- epilogue
export const EPI_CAPS = [
  [0.6, 4.2, 'And so, one jar at a time, the weather went home.'],
  [4.6, 8.4, 'Rain to the village. Snow to the forest. Thunder to its factory, grumbling happily.'],
  [8.8, 12.4, 'And sunshine — at last — to the Sunken Sky.'],
  [12.8, 15.6, 'Everyone came to see it.'],
];
/** what each friend says on the home island (first talk, then free-play lines on later talks) */
export const EPI_TALK = {
  pib: ['I have awarded the whole sky an A-plus. First one ever. I may frame it.', 'The Day of Dancing is now every day. Within reason. And on Tuesdays.'],
  orla: ['I brought umbrellas for everyone. Not for the rain — I just like to see them open.', 'Umbrellas are hugs with ribs. The sky deserves a hug today.'],
  tock: ['Forecast: sunny, with a chance of everything! ...I am finally right about something!', 'I am pointing at you. That is where the good weather is.'],
  granny: ['Ophelia is home with us, and Maren’s weather is in good hands. Slow and steady, dear — you did it.', 'Weather is borrowed, dear. So are good days. Spend them well.'],
  bramble: ['IT IS SNOWING AND SUNNY AT THE SAME TIME! That is cloud confetti with SPRINKLES!', 'Again! Do the whole adventure again!'],
  burr: ['...It is a good day. I have checked twice. Do not tell Bramble I checked.', 'I am wearing the whole scarf today. Bramble said I could. It is warm.'],
  flicker: ['My readings show a ninety-nine percent chance of joy. The other one percent is Gus.', 'Science is just panic with notes. Today the notes are all exclamation marks!'],
  gus: ['THE FACTORY MAKES WEATHER BOXES NOW. OPEN ONES. FOR WIND CHIMES!', 'A STORM’S JUST A SKY CLEARING ITS THROAT. TODAY IT IS SINGING.'],
  ophelia: ['I said sorry to everyone. Every single one. Pib gave me a medal for it. A tiny one. Made of puddle.', 'Do you ever feel the sky forgot you? ...I do not. Not anymore.'],
};
export const EPI_NAMES_ORDER = ['ophelia', 'granny', 'pib', 'orla', 'tock', 'bramble', 'burr', 'flicker', 'gus'];
export const EPI_FINAL = [
  { who: 'ophelia', ex: 'happy', text: 'I am going back to Hushholm tomorrow. It is still so quiet there. But quiet is just weather that has not arrived yet.' },
  { who: 'fen', ex: 'neutral', text: 'Then take this with you.' },
  { who: 'narrator', text: 'Drizzle shivered, and a tiny cloud — no bigger than a teacup — drifted down onto Ophelia’s hood.' },
  { who: 'ophelia', ex: 'love', text: 'A baby cloud. For Hushholm. Fen… are you sure?' },
  { who: 'fen', ex: 'happy', text: 'I kept Drizzle small and grey for years because I was afraid. Weather should not be kept. It should be shared. ...And I will visit. Often. Damply.' },
  { who: 'juno', ex: 'love', anim: 'cheer', text: 'Fen! You are smiling! Properly smiling!' },
  { who: 'fen', ex: 'happy', text: 'It is a trick of the light. ...No. It is not. I am happy, Juno. Write it down. Forecast: happy.' },
];
export const CREDITS_CAST = [
  ['juno', 'Juno', 'a girl who borrowed a cloud and fixed the sky'],
  ['fen', 'Fen', 'gloomy, damp, secretly very brave'],
  ['drizzle', 'Drizzle', 'the last little cloud of Hushholm'],
  ['ophelia', 'Ophelia', 'who kept the weather safe, then learned to share it'],
  ['sunny', 'Sunny', 'the sunshine, absolutely fine (mostly)'],
  ['pib', 'Mayor Pib Puddlesworth', 'grader of puddles'],
  ['orla', 'Madam Orla Umbra', 'keeper of umbrellas and hugs'],
  ['tock', 'Tock the Weathervane', 'occasionally right'],
  ['granny', 'Granny Mossback', 'slow, steady, and always right'],
  ['bramble', 'Bramble & Burr', 'one scarf, two opinions'],
  ['flicker', 'Professor Flicker', 'luminous with concern'],
  ['gus', 'Old Gus Grumblethunder', 'LOUD, and soft underneath'],
];
/** third-party assets (mirrors public/assets/CREDITS.md — all CC0 / public domain) */
export const CREDITS_ASSETS = [
  ['Trees, rocks, bushes, flowers, stumps, logs & lily pads', 'Quaternius — Ultimate Nature Pack (CC0 1.0)'],
  ['Fox, deer & stag', 'Quaternius — Ultimate Animated Animal Pack (CC0 1.0)'],
  ['Sunrise sky lighting (spruit_sunrise)', 'Greg Zaal — Poly Haven (CC0 1.0)'],
  ['Ice textures (Ice002)', 'ambientCG (CC0 1.0)'],
  ['Models via the CC0 mirror', 'trebeljahr / quaternius-showcase'],
];
