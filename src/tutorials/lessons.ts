import type { Lesson } from '../types';

// ---------------------------------------------------------------------------
// Tutorial content for the Learn view.
//
// Conventions used by the interactive blocks below:
//  - The default pattern in every template is 1 bar = 16 steps, so every
//    setSteps pattern is exactly 16 characters (spaces / pipes are ignored).
//  - Beat 1 = step 0, beat 2 = step 4, beat 3 = step 8, beat 4 = step 12.
//  - Bass notes are MIDI numbers: F1 = 29, G1 = 31, A1 = 33, C2 = 36, F2 = 41.
//  - The built-in break is 2 bars cut into 16 slices (one slice per 8th note),
//    so slices 0-7 are bar 1 and 8-15 are bar 2.
// ---------------------------------------------------------------------------

/** Join paragraphs with a blank line between them. */
const p = (...paras: string[]): string => paras.join('\n\n');

export const LESSONS: Lesson[] = [
  // -------------------------------------------------------------------------
  // 1. Welcome
  // -------------------------------------------------------------------------
  {
    id: 'welcome',
    title: 'Welcome to drum & bass',
    level: 'beginner',
    minutes: 5,
    summary:
      'What drum & bass is, a quick tour of the seven views, and the one rule that keeps every tune on track.',
    blocks: [
      {
        type: 'text',
        md: p(
          'Welcome. DAWnBass is a small studio built for one thing: **drum & bass and jungle**. By the end of these lessons you will have programmed a two-step beat, chopped a break, written a sub and a Reese bass line, and arranged a tune a DJ could mix.',
          'You do not need any music theory to start. Everything here is learned by ear, and every lesson can change the DAW so you hear what it is talking about.',
        ),
      },
      {
        type: 'theory',
        title: 'Where drum & bass comes from',
        md: p(
          'Drum & bass was born in the UK in the early 1990s. It grew out of the hardcore and breakbeat rave scene, and out of **jungle**, where producers took funk drum breaks, sped them up and chopped them into new rhythms over huge sub bass.',
          'The tempo settled between **160 and 180 BPM**. Today most tunes sit around **170 to 175 BPM**, and 174 has become the unofficial standard.',
          'The trick that makes it work: the drums run fast, but the **bass moves at half speed**. One bass note often lasts a whole bar while the drums skip across it. That is why a 174 BPM tune can still feel heavy and slow in your chest. Producers call this the half-time feel.',
        ),
      },
      {
        type: 'text',
        md: p(
          'DAWnBass has seven views. You switch between them with the tabs at the top.',
          '- **Beat** is the step sequencer. Sixteen steps per bar, one row per drum. This is where most of your time goes.',
          '- **Chop** is the break chopper. It cuts a drum loop into slices and lets you place them on the grid.',
          '- **Bass** is the bass synth and its note lane. Sub, Reese, wobble and hoover sounds live here.',
          '- **Mix** is the mixer: level, pan, filter and effect sends for every track, plus the master.',
          '- **Song** is the arrangement. Chain patterns together into a full tune.',
          '- **Samples** is where you import your own loops and breaks.',
          '- **Learn** is where you are now.',
        ),
      },
      {
        type: 'text',
        md: p(
          'Every project has the same set of tracks so the lessons can talk about them by name: `Kick`, `Snare`, `Hats`, `Open Hat`, `Ride`, `Crash` for drums, `Break` for the chopped loop, and `Sub` and `Reese` for bass.',
          'The transport sits at the top. Press **play** (or the space bar) to start the loop, and press it again to stop. The BPM box next to it sets the tempo for the whole project.',
        ),
      },
      {
        type: 'tip',
        md: 'Keep the loop running while you work. Drum & bass is programmed by ear, and a change you cannot hear is a change you cannot judge.',
      },
      {
        type: 'text',
        md: p(
          'There is one rule to carry through every lesson: **tempo first, drums second, bass third**.',
          'Set the BPM before you write anything, because a beat programmed at 150 feels completely different at 174. Then lock in the kick and snare, because they are the skeleton everything else hangs on. Only then write bass, because the bass has to answer the drums, not the other way around.',
        ),
      },
      {
        type: 'quiz',
        question: 'What gives drum & bass its heavy, half-time feel even at 174 BPM?',
        choices: [
          'The drums are played twice as fast as the tempo suggests',
          'The bass moves at roughly half the speed of the drums',
          'The snare is tuned down an octave',
          'The track is slowed down after it is finished',
        ],
        answer: 1,
        explain:
          'The drums run at full speed while the bass changes slowly, often one note per bar. That contrast is what makes a fast tune feel heavy and slow in the body.',
      },
      {
        type: 'goto',
        view: 'beat',
        label: 'Open the Beat view',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 2. Two-step
  // -------------------------------------------------------------------------
  {
    id: 'two-step',
    title: 'The two-step beat',
    level: 'beginner',
    minutes: 7,
    summary:
      'Program the classic kick and snare pattern that sits under most drum & bass, and learn why one off-grid kick makes it lean forward.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'twoStep',
        label: 'Load the two-step kit',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          'The **two-step** is the foundation of drum & bass. Two snares per bar, two kicks per bar, and a lot of space in between. Almost every subgenre starts here and decorates it.',
          'The grid has 16 steps per bar. Count them out loud as **1 e and a, 2 e and a, 3 e and a, 4 e and a**. Beat 1 is step 1, beat 2 is step 5, beat 3 is step 9 and beat 4 is step 13 on the grid.',
          'You are about to rebuild the kit from an empty kick and snare lane, one row at a time. Press play first so you hear each piece land.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Kick on beat 1 and the "a" of beat 3',
        trackName: 'Kick',
        pattern: 'x... .... ..x. ....',
      },
      {
        type: 'text',
        md: p(
          'The first kick is obvious: it lands on beat 1 and tells everyone where the bar starts.',
          'The second kick is the whole secret. It is **not** on beat 3. It sits on the **"a" of beat 3**, the last 16th before beat 4 (step 11 on the grid). Because it arrives slightly before where the ear expects a downbeat, the bar seems to tip forward into the snare that follows. That forward lean is the drum & bass bounce.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Snare on beats 2 and 4',
        trackName: 'Snare',
        pattern: '.... x... .... x...',
      },
      {
        type: 'text',
        md: p(
          'The snares go on **beats 2 and 4**, exactly where a backbeat would be in rock or funk. Now listen to the whole loop: kick, snare, kick-a, snare. That skip between the late kick and the fourth-beat snare is the two-step.',
          'In drum & bass the snare is usually the loudest, sharpest sound in the track, so it should already feel like the anchor.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Closed hats on every 8th note',
        trackName: 'Hats',
        pattern: 'x.x. x.x. x.x. x.x.',
      },
      {
        type: 'text',
        md: p(
          'Hats on every 8th note fill the gaps and show the tempo. Suddenly the kick and snare sound like they are moving twice as fast, even though you did not change them.',
          'That is a rule you will use constantly: **the hats set the perceived speed**, the kick and snare set the weight.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Variation: add a pickup kick before the snare',
        trackName: 'Kick',
        pattern: 'x... .... ..x. .x..',
      },
      {
        type: 'text',
        md: p(
          'Variations keep a two-step alive over a long drop. A common one is a quick pickup kick on the 16th after beat 4 (step 14), which pushes into the next bar. Another is a soft double kick right at the start.',
          'Try toggling steps yourself. Keep the kick on beat 1 and the snares on 2 and 4, and move only the second kick around. Notice how step 11 (the "a" of 3) leans forward, step 9 (straight on beat 3) sounds square and housey, and step 10 (the "and") feels like a shuffle.',
        ),
      },
      {
        type: 'tip',
        md: 'When a beat feels stiff, do not add more hits. Take one away or move the second kick. Space is what makes two-step roll.',
      },
      {
        type: 'quiz',
        question: 'In a classic two-step, where does the second kick land?',
        choices: [
          'Straight on beat 3',
          'On the "a" of beat 3, one 16th before beat 4',
          'On beat 4, together with the snare',
          'On the "e" of beat 1',
        ],
        answer: 1,
        explain:
          'The second kick arrives on the last 16th before beat 4. Because it is early relative to the expected downbeat, it makes the bar lean forward into the snare.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 3. Ghosts and swing
  // -------------------------------------------------------------------------
  {
    id: 'ghosts-and-swing',
    title: 'Ghost notes, hats and swing',
    level: 'beginner',
    minutes: 8,
    summary:
      'Make a programmed beat breathe like a drummer with ghost snares, 16th-note hats, open hat accents and a touch of swing.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'twoStep',
        label: 'Load the two-step kit',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          'A two-step with only four hits sounds like a machine. Real drummers never hit every note at the same volume, and funk drummers in particular fill the space between the backbeats with quiet taps on the snare. Those taps are called **ghost notes**.',
          'Drum & bass is built on funk drumming. The breaks that jungle producers sampled came from soul and funk records of the late 1960s and 1970s, and the ghost notes in those breaks are a big part of why they groove. When you program ghosts, you are borrowing that feel.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Snare with ghost notes',
        trackName: 'Snare',
        pattern: '.... x..g .... x..g',
      },
      {
        type: 'text',
        md: p(
          'In the step editor a `g` is a ghost: the same sound at low velocity. Here the ghosts land on the "a" after each main snare, so each backbeat gets a soft echo that leads into the next kick.',
          'Listen to how the loop suddenly has a swagger it did not have before, even though the loud hits are in the same place. Ghosts should be felt more than heard. If you notice them as separate hits, they are too loud.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Hats on every 16th, accented',
        trackName: 'Hats',
        pattern: 'xgxg xgxg xgxg xgxg',
      },
      {
        type: 'text',
        md: p(
          'Hats on every 16th double the energy. The problem is that sixteen equal hats sound like a sewing machine, so alternate loud and ghost: loud on the 8ths, soft on the 16ths in between. The accent pattern is what makes it sound played rather than typed.',
          'Try the opposite accent too, loud on the off-16ths, for a more skipping feel.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Open hat on the off-beats',
        trackName: 'Open Hat',
        pattern: '..x. ..x. ..x. ..x.',
      },
      {
        type: 'text',
        md: p(
          'An open hat on the "and" of each beat is the classic rave accent. It sits in the gap between kick and snare and gives the beat a lift. Use it sparingly: one or two per bar is usually enough, and a lot of tunes save it for the "and" of beat 2 and 4 only.',
        ),
      },
      {
        type: 'text',
        md: p(
          '**Swing** pushes every second 16th a little late. The project has a swing control next to the tempo. At zero the grid is perfectly even. Around 10 to 20 percent the hats start to shuffle like a drummer who leans back on the off-beats. Past about 30 percent the beat turns into something closer to a shuffle and stops sounding like drum & bass.',
          'Swing affects the whole project, so set it once and program around it rather than fighting it.',
        ),
      },
      {
        type: 'setBpm',
        bpm: 150,
        label: 'Slow it down to 150 BPM',
      },
      {
        type: 'text',
        md: p(
          'At 150 BPM the same pattern feels like heavy hip-hop or a slow breakbeat. The ghosts and 16th hats have space to breathe and every hit is clearly separate. Nothing about the pattern changed; only the tempo did.',
        ),
      },
      {
        type: 'setBpm',
        bpm: 174,
        label: 'Back up to 174 BPM',
      },
      {
        type: 'text',
        md: p(
          'At 174 the 16th hats blur into a single rolling texture and the ghosts become part of the snare rather than separate events. This is why **tempo comes first**. Density that is perfect at 150 is often too busy at 174, and a pattern that feels empty at 150 can feel exactly right at full speed.',
        ),
      },
      {
        type: 'tip',
        md: 'When you hear a drum & bass beat that sounds alive, listen for what is quiet, not what is loud. The ghosts are doing the work.',
      },
      {
        type: 'quiz',
        question: 'What does a ghost note (`g`) do in the step editor?',
        choices: [
          'Plays the hit backwards',
          'Plays the hit at a low velocity so it is felt more than heard',
          'Mutes the step on every other loop',
          'Delays the hit by one 16th',
        ],
        answer: 1,
        explain:
          'A ghost is the same drum at a soft velocity. Funk drummers fill the gaps between backbeats with them, and programming them is the quickest way to make a beat groove.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 4. Amen break
  // -------------------------------------------------------------------------
  {
    id: 'amen-break',
    title: 'The Amen break',
    level: 'intermediate',
    minutes: 10,
    summary:
      'Learn where the most sampled drum break in history came from, then chop it, rearrange it and layer it the way jungle producers did.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'amenJungle',
        label: 'Load the Amen jungle template',
        view: 'chop',
      },
      {
        type: 'theory',
        title: 'Amen, Brother',
        md: p(
          'In 1969 a Washington D.C. soul group called **The Winstons** released the single "Color Him Father". On the B-side was an instrumental called **"Amen, Brother"**. Partway through, the band drops out and drummer **Gregory C. Coleman** plays alone for about four bars, roughly six seconds, at around 136 BPM.',
          'That short solo became the most sampled drum break ever recorded. Hip-hop producers found it in the mid 1980s through the **Ultimate Breaks and Beats** compilations, which started in 1986 and collected classic drum breaks onto records for DJs and samplers.',
          'In the early 1990s UK jungle producers sped it up and pitched it up past 160 BPM, cut it into pieces, and rearranged those pieces into rhythms no drummer ever played. The sound of a chopped, pitched-up Amen is the sound of jungle.',
          'Neither Coleman nor the band was paid for the samples. Coleman died in 2006, and the story of the break has become a well known example of how sampling culture outran the law.',
        ),
      },
      {
        type: 'text',
        md: p(
          'The break in this DAW is **not** a recording of The Winstons. It is a synthesized homage: a drum pattern in the spirit of the Amen, generated by the built-in drum synth so the app ships without copyrighted audio. It has the same shape, a crash on the one, a snare-heavy second bar and the famous stuttered ending, but it is our own sound.',
          'If you own a clean copy of a break, or you have recorded your own, you can import it in the **Samples** view and chop it exactly the same way.',
        ),
      },
      {
        type: 'text',
        md: p(
          'The `Break` track is a two-bar loop cut into **16 slices**. Each slice is one 8th note long, so slices `0` to `7` are bar 1 and slices `8` to `f` (hex for 15) are bar 2. Slice 0 is the crash and kick that opens the break, the snares sit on the even-numbered slices after it.',
          'In the chop lane you type a slice index on a step to play that slice there. A `.` is silence. Because each slice is an 8th note long, placing them on every other 16th step replays the break at its natural pace.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Straight replay of bar 1',
        trackName: 'Break',
        pattern: '0.1. 2.3. 4.5. 6.7.',
      },
      {
        type: 'text',
        md: p(
          'This is bar 1 of the break played straight: slice 0 on beat 1, slice 2 on beat 2, and so on. It should sound like a drummer playing a funky backbeat at 174, which is already the classic early-jungle sound.',
          'Now the fun part. The slices are just sounds on a grid, so you can put them anywhere.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Rearranged chop',
        trackName: 'Break',
        pattern: '0.1. 4.1. 2.5. 6.7.',
      },
      {
        type: 'text',
        md: p(
          'Here slice 4 (a snare) has been moved onto beat 2 and slice 1 repeated after it, then slice 2 pushed late. The break now has a double snare that never existed in the original. Re-ordering slices like this is how jungle gets its tumbling, rolling rhythm: the sounds are all from one drummer, so it still feels human, but the pattern is yours.',
          'A few habits that work: keep slice 0 on beat 1 most of the time so the loop has an anchor, put snare slices on beat 2 and 4 or just before them, and repeat a single slice two or three times for a stutter.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Add a reversed hit',
        trackName: 'Break',
        pattern: '0.1. 4.r. 2.5. 6.7.',
      },
      {
        type: 'text',
        md: p(
          'An `r` plays the first slice **backwards**. A reversed hit swells up into the next step instead of snapping, so it works like a tiny riser inside the beat. Place one right before a snare and the snare lands harder.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Layer a straight kick under it',
        trackName: 'Kick',
        pattern: 'x... .... ..x. ....',
      },
      {
        type: 'setSteps',
        label: 'Layer a straight snare on 2 and 4',
        trackName: 'Snare',
        pattern: '.... x... .... x...',
      },
      {
        type: 'text',
        md: p(
          'Chopped breaks have energy but rarely enough low-end weight for a club system, so producers layer a clean, programmed **kick and snare** under them. The two-step from lesson 2 is perfect: the break supplies the swing and the texture, the synthesized drums supply the punch.',
          'Nudge the `Break` track down a little in the mixer so the layered snare stays on top, and you have the classic jungle drum setup.',
        ),
      },
      {
        type: 'tip',
        md: 'Chop with the kick and snare muted first so you can hear exactly what the break is doing, then unmute them to judge the weight.',
      },
      {
        type: 'quiz',
        question: 'Which record does the Amen break come from?',
        choices: [
          '"Funky Drummer" by James Brown',
          '"Amen, Brother" by The Winstons, the B-side of "Color Him Father"',
          '"Apache" by the Incredible Bongo Band',
          '"Think (About It)" by Lyn Collins',
        ],
        answer: 1,
        explain:
          'The Amen break is Gregory C. Coleman\'s drum solo from "Amen, Brother", released in 1969 by The Winstons as the B-side of "Color Him Father".',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 5. Sub and Reese
  // -------------------------------------------------------------------------
  {
    id: 'sub-and-reese',
    title: 'Sub bass and the Reese',
    level: 'intermediate',
    minutes: 9,
    summary:
      'Write a clean sine sub that moves at half speed, then stack a detuned Reese on top for the growl drum & bass is known for.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'rollers',
        label: 'Load the rollers template',
        view: 'bass',
      },
      {
        type: 'text',
        md: p(
          'Drum & bass usually has **two bass layers** doing two different jobs. The **sub** is the weight you feel in your chest. The **mid bass**, very often a Reese, is the character you hear on small speakers. Keep them separate in your head and they will stay separate in the mix.',
        ),
      },
      {
        type: 'theory',
        title: 'The sub',
        md: p(
          'A sub is a **pure sine wave** between roughly **30 and 60 Hz**. Nothing else in the track should live down there.',
          '- Keep it **mono**. Stereo information below 100 Hz turns to mush on a club system and can cancel out entirely on a mono rig.',
          '- Play **root notes**. The sub is not the melody, it is the foundation the melody sits on.',
          '- Move slowly. **One note per bar, or two**, is normal. The drums are already fast.',
          '- Do not distort it, filter it or put reverb on it. A sine is already as simple as sound gets; anything you add is just mud.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Sub: one F1 per bar',
        trackName: 'Sub',
        pattern: 'x... .... .... ....',
        note: 29,
      },
      {
        type: 'text',
        md: p(
          'One note, on beat 1, held for the bar. MIDI note 29 is **F1**, about 43.7 Hz, which is right in the sweet spot where club subwoofers are loudest. Listen to how the drums skip over the top of it. That is the half-time feel from lesson 1 in action: drums at full speed, bass at half or quarter speed.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Sub: root then a note up',
        trackName: 'Sub',
        pattern: 'x... .... x... ....',
        notes: [29, 31],
      },
      {
        type: 'text',
        md: p(
          'Now two notes per bar: F1 on beat 1 and G1 (MIDI 31) on beat 3. A simple two-note movement is often all a sub needs for an entire drop. The movement gives the bar a question and an answer without ever competing with the drums.',
        ),
      },
      {
        type: 'theory',
        title: 'The Reese',
        md: p(
          'The **Reese** bass is named after Kevin Saunderson, the Detroit techno producer, who released the 1988 track **"Just Want Another Chance"** under the name Reese. Its bass line was two detuned sawtooth waves grinding against each other, and jungle and drum & bass producers sampled and copied that sound until it became a genre staple.',
          'The recipe is simple: **two (or more) saw waves**, slightly **detuned** from each other so they beat in and out of phase, run through a **low-pass filter**. The detune sets the speed of the growl; the filter sets how dark it is.',
          'Producers often **resample** a Reese, that is, record it to audio and then filter, distort, pitch and chop the recording, because the beating movement is baked into the audio and survives any further processing.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Reese: an octave above the sub',
        trackName: 'Reese',
        pattern: 'x... .... x... ....',
        notes: [41, 43],
      },
      {
        type: 'text',
        md: p(
          'The Reese plays the same two notes **an octave up**: F2 (MIDI 41) and G2 (MIDI 43). Playing the mid bass an octave above the sub is the standard layering: the sub owns the fundamental, the Reese owns the harmonics, and together they sound like one giant instrument.',
          'Open the Reese synth controls in this view. Raise the detune and the growl gets faster and angrier. Lower the cutoff and it gets darker. Add drive for the neurofunk snarl.',
        ),
      },
      {
        type: 'text',
        md: p(
          'Both bass tracks move at **half speed or slower** compared to the drums. Resist the urge to write a bass line with a note on every 8th. In drum & bass the bass is the slow, heavy thing the fast drums dance around. If you want more movement, change the Reese filter over time rather than adding notes.',
        ),
      },
      {
        type: 'tip',
        md: 'High-pass the Reese so it stops around 80 to 100 Hz. Then it cannot fight the sub, and the two layers lock together instead of smearing.',
      },
      {
        type: 'quiz',
        question: 'What is a Reese bass, in its simplest form?',
        choices: [
          'A pure sine wave below 60 Hz',
          'Two or more detuned saw waves beating against each other, through a low-pass filter',
          'A sampled 808 kick pitched down',
          'A square wave with a fast LFO on the filter',
        ],
        answer: 1,
        explain:
          'The Reese, named after Kevin Saunderson\'s 1988 release as Reese, is detuned sawtooth waves drifting in and out of phase, usually filtered and often resampled.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 6. Theory
  // -------------------------------------------------------------------------
  {
    id: 'theory',
    title: 'Just enough theory',
    level: 'intermediate',
    minutes: 12,
    summary:
      'Tempo, subdivision, phrase lengths, minor keys and the handful of intervals that drum & bass bass lines actually use.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'liquid',
        label: 'Load the liquid template',
        view: 'bass',
      },
      {
        type: 'text',
        md: p(
          'You can make great drum & bass knowing almost no theory. But a few ideas save a lot of guessing, and every one of them is something you can hear right away. This lesson collects them in one place.',
        ),
      },
      {
        type: 'theory',
        title: 'Tempo and subdivision',
        md: p(
          'At **174 BPM** a quarter note (one beat) lasts about 345 milliseconds. A 16th step is a quarter of that, about **86 ms**. That is fast enough that two 16ths in a row blur into a single flam, which is exactly why 16th-note hats sound like a texture and why double kicks sound like one fat kick.',
          'One bar at 174 is about 1.38 seconds. A 16-bar phrase is about 22 seconds. Keep those numbers in mind when you plan an intro or a breakdown.',
        ),
      },
      {
        type: 'theory',
        title: 'Bars and phrases',
        md: p(
          'Dance music is built in **powers of two**: 4 bars make a phrase, 8 bars make a section, 16 and 32 bars make the big blocks a DJ mixes with. Changes land at the start of these blocks. A new drum variation every 4 bars, a fill at the end of every 8, a new element every 16.',
          'The ear counts these without being told to. If you drop at bar 30 instead of bar 33, everyone in the room feels that something is off even if they cannot say what.',
        ),
      },
      {
        type: 'theory',
        title: 'The half-time trick',
        md: p(
          'Count 174 BPM as **87 BPM** and everything about the bass becomes obvious. At 87, one bar of drum & bass is half a bar of a slow hip-hop beat. A bass note that lasts a whole 174 bar is just a normal two-beat note at 87.',
          'This is why a sub that moves once or twice per bar feels right: against the half-speed count it is simply moving once or twice per two beats, the way any bass line would.',
        ),
      },
      {
        type: 'theory',
        title: 'Minor keys',
        md: p(
          'Nearly all drum & bass is in a **minor key**. Three scales cover most of it:',
          '- **Natural minor** is the default. Dark but not aggressive. Most liquid and rollers live here.',
          '- **Phrygian** is natural minor with a flattened second note, one semitone above the root. That flat second is the sound of neurofunk and techstep: tense, menacing, unresolved.',
          '- **Minor pentatonic** is natural minor with the second and sixth removed, leaving five notes that can never clash. Liquid producers lean on it for melodies and pads because everything sounds smooth.',
          'You rarely need the whole scale. A bass line often uses three or four notes from it.',
        ),
      },
      {
        type: 'theory',
        title: 'Choosing a root',
        md: p(
          'Club subwoofers are usually loudest and cleanest between about 40 and 55 Hz. Sub notes from **F1 to A1** (MIDI 29 to 33, about 44 to 55 Hz) sit right in that range, which is why so many tunes are in F, F#, G or A minor. Go much lower, to C1 or D1, and a lot of systems will struggle; go much higher, to C2 and above, and the sub stops feeling like a sub.',
          'Pick a root in that range first, then build everything else around it.',
        ),
      },
      {
        type: 'theory',
        title: 'Intervals bass lines use',
        md: p(
          'Measured from the root, the intervals that keep coming back are:',
          '- **Root** (0 semitones). Home. Most of the bar.',
          '- **Fifth** (7 semitones). The strongest consonant move. Root to fifth and back is half of all bass lines ever written.',
          '- **Octave** (12 semitones). Same note, higher. Adds energy without changing the harmony. Watch the sub: an octave up may leave the sub range.',
          '- **Minor third** (3 semitones). The note that makes the key minor. Great for the second half of a phrase.',
          '- **Flat second** (1 semitone). The Phrygian note. A quick stab onto it and back to the root is the neuro cliche for a reason.',
        ),
      },
      {
        type: 'setSteps',
        label: 'Sub: root, fifth, octave, fifth',
        trackName: 'Sub',
        pattern: 'x... x... x... x...',
        notes: [29, 36, 41, 36],
      },
      {
        type: 'text',
        md: p(
          'Listen to the sub walking through **F1, C2, F2, C2**: root, fifth, octave, fifth, one note per beat. This is more movement than most subs need, but it lets you hear each interval clearly. The fifth (C2, MIDI 36) sounds solid and open. The octave (F2, MIDI 41) sounds like a lift. Nothing clashes because all three notes are in F minor and in F major and in F Phrygian; the root, fifth and octave are neutral.',
          'Now try editing the lane yourself. Replace the octave with the minor third (G#1, MIDI 32) and hear the bar turn sad. Replace it with the flat second (F#1, MIDI 30) and hear it turn sinister.',
        ),
      },
      {
        type: 'theory',
        title: 'Call and response',
        md: p(
          'The drums and the bass should take turns. When the drums are busy (a fill, a roll of hats), keep the bass still. When the bass moves (a new note, a filter sweep), let the drums simplify to kick and snare. Think of the snare as asking a question and the bass note after it as answering.',
          'A good test: mute the drums and the bass line should feel too empty; mute the bass and the drums should feel like they are waiting for something. Neither should be complete alone.',
        ),
      },
      {
        type: 'tip',
        md: 'Write the sub before the Reese or any melody. If the sub line works with just the kick and snare, the rest of the tune will fall into place around it.',
      },
      {
        type: 'quiz',
        question: 'Which interval above the root gives neurofunk its tense, menacing Phrygian flavour?',
        choices: [
          'The fifth (7 semitones)',
          'The octave (12 semitones)',
          'The flat second (1 semitone)',
          'The major third (4 semitones)',
        ],
        answer: 2,
        explain:
          'Phrygian is natural minor with a flattened second. That note, one semitone above the root, is the unresolved stab that neuro and techstep bass lines lean on.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 7. Arrangement
  // -------------------------------------------------------------------------
  {
    id: 'arrangement',
    title: 'DJ-friendly arrangement',
    level: 'intermediate',
    minutes: 8,
    summary:
      'Turn a loop into a tune: intro, build, drop, breakdown, second drop and outro, all in the multiples of 8 and 16 that DJs rely on.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'rollers',
        label: 'Load the rollers template',
        view: 'song',
      },
      {
        type: 'text',
        md: p(
          'A loop is not a tune. Drum & bass is DJ music, and a DJ needs to be able to mix your track in, let it do its thing, and mix it out again without surprises. That means the structure is more predictable than in most genres, and that predictability is a feature.',
        ),
      },
      {
        type: 'theory',
        title: 'The standard shape',
        md: p(
          '- **Intro, 16 or 32 bars.** Drums, atmosphere, maybe a hint of the bass. Clean and mixable. The DJ is blending this over the end of the last tune, so keep the low end light or absent.',
          '- **Build, the last 8 or 16 bars of the intro.** Risers, snare rolls, a filter opening up, a vocal stab. Tension that promises something.',
          '- **The drop, at bar 33 or bar 65.** Full drums and full bass arrive together. This is the moment the room reacts to.',
          '- **First drop, 32 bars.** Keep it moving with drum variations every 8 bars and a fill at the end of each 16.',
          '- **Breakdown, 16 or 32 bars.** Strip back to atmosphere and drums, then build again.',
          '- **Second drop, 32 bars.** Often a variation of the first: a new bass pattern, a switch to a different break, or a key change.',
          '- **Outro, 16 or 32 bars.** Drums and little else, so the next tune can be mixed in over it.',
        ),
      },
      {
        type: 'text',
        md: p(
          'Everything is in **multiples of 8 and 16 bars** because that is how DJs count. A DJ cues the next track and counts phrases; if your drop lands on bar 33 they can line up their drop with yours. If your intro is 20 bars long the two tracks will clash on every phrase after that.',
          'It also means the dancefloor can predict you. The build-up works because everyone knows the drop is coming at the top of the phrase.',
        ),
      },
      {
        type: 'text',
        md: p(
          'In DAWnBass the **Song** view is where you do this. The project holds a list of patterns, and the arrangement is simply those patterns chained in order.',
          '- Make a pattern **A**: your main drop beat with the full bass line.',
          '- Make a pattern **B**: a variation. Move the second kick, change the hat accents, or swap one bass note.',
          '- Make a **fill**: one bar with a snare roll or a chopped break stutter, used at the end of a phrase.',
          'Then chain them, for example `A A A B A A A fill`, and repeat that 8-bar block four times for a 32-bar drop. Switch the transport out of pattern mode to hear the arrangement play through instead of looping the current pattern.',
        ),
      },
      {
        type: 'goto',
        view: 'song',
        label: 'Open the Song view',
      },
      {
        type: 'tip',
        md: 'Make a stripped intro pattern by copying your drop pattern and deleting the Sub and Reese steps. Same drums, no bass, instantly mixable.',
      },
      {
        type: 'text',
        md: p(
          'The **FX** track is for transitions. Its sounds are synthesized live so their length follows your tempo:',
          '- **Riser**: a noise sweep that builds for 1, 2, 4 or 8 bars. Place it so it ends exactly on the downbeat of the drop.',
          '- **Impact** and **Sub drop**: put one of them on step 1 of the drop pattern to announce it.',
          '- **Downlifter** and **Reverse crash**: the tension-release pair for the bars right after a drop or before a breakdown.',
          'A classic build: an 8-bar riser, a snare roll using the **Roll** edit mode in the last bar (tap a snare step to make it fire 2, 3 or 4 times), then an impact on the first beat of the drop.',
        ),
      },
      {
        type: 'text',
        md: p(
          'Two more habits from working producers. First, write the drop before the intro: once you know what you are building towards, the intro writes itself. Second, listen to the whole arrangement at least once without touching anything. Where you get bored is exactly where the tune needs a change.',
        ),
      },
      {
        type: 'quiz',
        question: 'Why do drum & bass tunes keep every section in multiples of 8 or 16 bars?',
        choices: [
          'Because the step sequencer only supports those lengths',
          'So DJs can count phrases and line up two tracks when mixing',
          'Because the bass needs 16 bars to decay',
          'It is a legal requirement for club releases',
        ],
        answer: 1,
        explain:
          'DJs mix by counting phrases. When drops and breakdowns land at the top of 16- or 32-bar blocks, two tunes can be lined up so their changes hit together.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 8. Subgenres
  // -------------------------------------------------------------------------
  {
    id: 'subgenres',
    title: 'A tour of the subgenres',
    level: 'intermediate',
    minutes: 9,
    summary:
      'Jungle, liquid, neurofunk, jump-up, techstep, half-time and rollers: what makes each one tick, with a template to hear it.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'amenJungle',
        label: 'Load the Amen jungle template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          'Drum & bass has split into a lot of styles over thirty years, but they all share the two-step skeleton and the half-time bass. What changes is the drums on top, the character of the bass, and the mood. Here is the family tree, with a template for each style the DAW ships with.',
        ),
      },
      {
        type: 'text',
        md: p(
          '**Jungle (roughly 1993 to 1995, and still alive).** The original form. Chopped and re-ordered funk breaks, the Amen above all, pitched up to 160 BPM and beyond, with deep sine subs, ragga and dancehall vocal samples, and a rough, sampled energy. The template you just loaded is this: a chopped break doing the work, a kick and snare layered under it for weight.',
        ),
      },
      {
        type: 'loadTemplate',
        template: 'liquid',
        label: 'Load the liquid template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          '**Liquid.** Soulful and melodic. Jazzy chords, vocals, warm pads, and smooth, rolling drums with lots of ghost notes and shuffling hats. The bass is usually a clean sub with a softer mid layer rather than a growling Reese. Minor pentatonic melodies and extended chords give it the jazz flavour. It took shape in the early 2000s and remains one of the most popular styles.',
        ),
      },
      {
        type: 'loadTemplate',
        template: 'neuro',
        label: 'Load the neurofunk template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          '**Neurofunk.** Dark, technical and Reese-driven. It grew out of techstep in the late 1990s, with Ed Rush & Optical among the producers who defined the sound. Expect tight, precise drums, heavily processed and resampled Reese basses that morph through the bar, Phrygian flat seconds, and a clinical, sci-fi atmosphere. Sound design matters as much as the beat.',
          '**Techstep** is its direct ancestor from the mid to late 1990s: harder, colder and more minimal than jungle, with distorted two-step drums and industrial bass, and less of the funk and ragga influence.',
        ),
      },
      {
        type: 'loadTemplate',
        template: 'jumpUp',
        label: 'Load the jump-up template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          '**Jump-up.** Big, hooky, mid-range bass sounds that act like a lead instrument, often talking or wobbling, over a simple, heavy two-step. It is built for the dancefloor and does not pretend otherwise. The drums are usually straightforward so the bass hook has all the room; the bass pattern is the riff you remember.',
        ),
      },
      {
        type: 'loadTemplate',
        template: 'halftime',
        label: 'Load the half-time template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          '**Half-time.** The tempo is still around 170 to 174, but the drums are written as if the track were at **85 to 87 BPM**: one kick and one snare per bar, sparse and heavy like slow hip-hop. The hats and bass keep the drum & bass energy, so it still mixes with the rest of a set. Listen to how much space there is compared to the neuro template.',
        ),
      },
      {
        type: 'loadTemplate',
        template: 'rollers',
        label: 'Load the rollers template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          '**Rollers.** Steady, hypnotic and stripped back. A two-step that barely changes for 32 bars, a bass line that rolls along with it, small variations instead of big switches. Rollers are what DJs reach for to keep a floor locked in, and they are the best place to learn restraint.',
        ),
      },
      {
        type: 'tip',
        md: 'Switch between the templates and listen only to the snare. Each style has its own snare: fat and sampled in jungle, soft in liquid, tight and clicky in neuro, big and bright in jump-up.',
      },
      {
        type: 'quiz',
        question: 'Which description fits neurofunk?',
        choices: [
          'Soulful chords, vocals and smooth rolling drums',
          'Dark, technical, Reese-driven, grown out of late-1990s techstep',
          'Drums written at an 85 to 87 BPM feel over a 174 BPM grid',
          'Chopped Amen breaks with ragga vocal samples',
        ],
        answer: 1,
        explain:
          'Neurofunk is the dark, technical, Reese-heavy style that developed from techstep in the late 1990s. Liquid is the soulful one, half-time is the sparse one, and jungle is the chopped-break one.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 9. Mixing
  // -------------------------------------------------------------------------
  {
    id: 'mixing',
    title: 'Mixing drum & bass',
    level: 'advanced',
    minutes: 10,
    summary:
      'Headroom, a mono sub that owns the low end, a kick that gets out of its way, a snare on top, and a limiter only at the very end.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'neuro',
        label: 'Load the neurofunk template',
        view: 'mix',
      },
      {
        type: 'text',
        md: p(
          'Drum & bass is a crowded genre. A huge sub, a heavy snare, 16th-note hats and a growling mid bass all want the same few seconds. Mixing is mostly about deciding who owns which part of the spectrum and making everyone else move out.',
        ),
      },
      {
        type: 'theory',
        title: 'Headroom',
        md: p(
          'Start with the master gain well below full and every track quiet enough that the master meter never touches the top. Loudness comes at the end, not the start. If you mix into a clipping master you cannot hear what the low end is doing, and the low end is the whole point.',
        ),
      },
      {
        type: 'theory',
        title: 'The sub owns the bottom',
        md: p(
          'Below roughly **100 Hz** only the sub should exist, and it should be **mono**. Low-pass or high-pass everything else so that nothing shares that range. When two sounds overlap down there they do not add up; they smear, and the system has to work twice as hard for half the impact.',
          'Check the sub on its own: solo the `Sub` track and listen for a clean, steady tone. If it pulses or wobbles in level, something is phasing against it.',
        ),
      },
      {
        type: 'theory',
        title: 'Kick versus sub',
        md: p(
          'The kick and the sub both want the low end. Two solutions, used together or separately:',
          '- Make the kick **short**. Turn its decay down until it is a punch, not a boom. A short kick pokes through the sub and then gets out of the way.',
          '- **Sidechain** the sub to the kick: duck the sub for a few milliseconds whenever the kick hits so the two never sound at the same instant. DAWnBass does this with the **Sidechain** control in a track\'s settings (tap the track name in the Beat view): the Sub is already ducked by the Kick in every template. Turn Amount to zero and back while the loop plays to hear what it does, then try a longer Release for a pumping feel.',
        ),
      },
      {
        type: 'tip',
        md: 'Sidechain is not only for the sub. Ducking a pad or a Reese by the snare, lightly, makes drums feel louder without touching a fader.',
      },
      {
        type: 'theory',
        title: 'The snare on top',
        md: p(
          'In drum & bass the **snare is the loudest transient** in the track. Louder than the kick. It should be the first thing you hear when you turn the tune on and the thing that cuts through on a club rig. Set the snare level first, then bring everything else up to meet it, never the other way around.',
        ),
      },
      {
        type: 'theory',
        title: 'High-pass everything that is not bass',
        md: p(
          'Hats, rides, crashes, breaks, pads, vocals: none of them need anything below about 150 Hz, and a lot of them are carrying rumble you never notice until it is gone. Use each track\'s filter to roll the lows off. The mix will suddenly sound bigger because the sub finally has the room to itself.',
        ),
      },
      {
        type: 'theory',
        title: 'Space and effects',
        md: p(
          '**Reverb** goes on snares, breaks and atmosphere, never on the sub. Reverb on bass turns into mud you cannot remove. Use the reverb send on the `Snare` and `Break` tracks and keep the `Sub` send at zero.',
          'Delay works well on a single hat or a vocal stab, synced to the tempo, low in the mix.',
        ),
      },
      {
        type: 'theory',
        title: 'The limiter, last',
        md: p(
          'The **limiter on the master** is for loudness at the very end, after the balance is right. Switch it off while you mix. Switch it on when you are done and listen to whether anything changed; if the sub or the snare collapses when the limiter engages, the balance was wrong, not the limiter.',
        ),
      },
      {
        type: 'text',
        md: p(
          'Finally, **reference tracks**. Keep a tune you love at hand and flip between it and yours at the same loudness. Your ears drift after twenty minutes of mixing, and a reference is the only thing that resets them. You are checking three things: is my sub as deep, is my snare as loud, and is my mix as clean in the mids.',
        ),
      },
      {
        type: 'goto',
        view: 'mix',
        label: 'Open the Mix view',
      },
      {
        type: 'tip',
        md: 'Mix quietly. A mix that works at a low volume works everywhere; a mix that only sounds good loud is hiding problems that the club will expose.',
      },
      {
        type: 'quiz',
        question: 'Which element should be the loudest transient in a drum & bass mix?',
        choices: ['The kick', 'The snare', 'The Reese', 'The crash'],
        answer: 1,
        explain:
          'In drum & bass the snare sits on top of the mix, louder than the kick. Set its level first and balance everything else around it.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // 10. Sampling
  // -------------------------------------------------------------------------
  {
    id: 'sampling',
    title: 'Sampling and your own breaks',
    level: 'advanced',
    minutes: 9,
    summary:
      'The legendary breaks to know, what the law says about using them, and how to import, record and resample your own.',
    blocks: [
      {
        type: 'loadTemplate',
        template: 'amenJungle',
        label: 'Load the Amen jungle template',
        view: 'beat',
      },
      {
        type: 'text',
        md: p(
          'Jungle and drum & bass were built on sampled drum breaks, and the handful of records those breaks came from are worth knowing by name. Not so you can copy them, but so you understand the vocabulary every producer in the genre shares.',
        ),
      },
      {
        type: 'theory',
        title: 'Breaks every producer knows',
        md: p(
          '- **Amen** from "Amen, Brother" by The Winstons (1969). The jungle break. See the Amen lesson.',
          '- **Think** from "Think (About It)" by Lyn Collins (1972), produced by James Brown. Tight, snappy snares and the famous "yeah, woo" vocal stabs that rave culture lifted along with the drums.',
          '- **Apache** from "Apache" by the Incredible Bongo Band (1973). Bongos and a loose, rolling kit; a hip-hop foundation stone that also runs through early jungle.',
          '- **Funky Drummer** from "Funky Drummer" by James Brown (1970), played by Clyde Stubblefield. Perhaps the most sampled break in hip-hop, all ghost notes and open hats.',
          '- **Hot Pants** from the James Brown camp in 1971, a lean, driving funk break that shows up across early hardcore and jungle.',
          'Listen to the originals at their natural tempo, then imagine them pitched up to 170. That mental shift is the whole history of jungle in one move.',
        ),
      },
      {
        type: 'theory',
        title: 'The legal side',
        md: p(
          'All of those are **copyrighted recordings**. Using them in a release without permission infringes the owner\'s rights, however short the sample or however much you chop it. The early scene got away with it; today labels, distributors and streaming services are far stricter.',
          'Your options for a release:',
          '- **Clear the sample**: get a license from the owners of the recording and the composition. Possible, but slow and often expensive.',
          '- Use **royalty-free** breaks from sample packs whose license allows commercial use.',
          '- **Record your own** break, or program one, as this DAW does with its built-in Amen homage. Nobody can take that away from you.',
          'For bedroom practice none of this matters; sample whatever teaches you the most. It matters the moment money or distribution is involved.',
        ),
      },
      {
        type: 'text',
        md: p(
          'To bring your own loop into DAWnBass, open the **Samples** view. You can pick a file with the file picker or **drag and drop** an audio file onto the view. The sample is stored in your browser, so it is still there next time you open the project.',
          'Once it is loaded, **set the loop\'s BPM**. The chopper divides the sample into equal slices, so it needs to know how long a bar is. If the original break is 2 bars at 96 BPM, enter 96 and the 16 slices will fall on the 8th notes. Get the BPM wrong and every slice will start in the wrong place.',
          'Then set the `Break` track to use your new sample and chop it exactly as in the Amen lesson.',
        ),
      },
      {
        type: 'tip',
        md: 'Trim the loop so it starts exactly on the first kick before you import it. A few milliseconds of silence at the start shifts every slice late.',
      },
      {
        type: 'theory',
        title: 'Recording your own break',
        md: p(
          'You do not need a studio. A single room microphone a few metres from a drum kit, or even a phone, will give you a break with character.',
          '- Play **2 or 4 bars** of a simple funk groove at a slow tempo, 90 to 110 BPM, with a crash on the first beat and plenty of ghost notes.',
          '- Record a few takes and keep the one with the most swing, not the most accurate one.',
          '- No drum kit? Record hits on a table, a box and a biscuit tin, program them into a loop, and bounce that loop as your break. Jungle was never about pristine sources.',
        ),
      },
      {
        type: 'theory',
        title: 'Resampling and pitching down',
        md: p(
          '**Resampling** means bouncing something you made back to audio and treating it as a new sample. Chop a break, layer a kick under it, add drive and a filter, then record the result and chop that. Each generation bakes the processing in and adds grit.',
          'The classic jungle trick is pitching: speed a 95 BPM break up to 170 and it rises several semitones, which is where the tinny, frantic jungle drum sound comes from. Then pitch the whole thing **down** a little, or play the slices lower on the `pitch` control, and you get that dusty, crunchy low-resolution texture. Old samplers did this by accident with low sample rates; you can do it on purpose.',
        ),
      },
      {
        type: 'goto',
        view: 'samples',
        label: 'Open the Samples view',
      },
      {
        type: 'quiz',
        question: 'Why does the Samples view ask for the BPM of an imported loop?',
        choices: [
          'To change the project tempo to match the loop',
          'So the chopper knows how long a bar is and cuts slices that line up with the beats',
          'To normalise the loop\'s volume',
          'For display only; it has no effect on playback',
        ],
        answer: 1,
        explain:
          'The chopper divides the loop into equal slices based on its tempo. With the right BPM, each slice lands on an 8th note of the original break.',
      },
    ],
  },
];
