// ==========================================
// T-048 (6 Dec 2026): deeper content for the templates people search for most (GSC: positions 30–60).
// Each entry adds where the format comes from, when it works best, and more example captions.
// Origins name no real people and stay to well-known, dated facts. Example lines must match the
// template's caption boxes one-for-one (tests/unit/memeTemplates.unit.mjs checks this).
// ==========================================

export const TEMPLATE_DEEP_DIVES = {
  'trade-offer': {
    origin:
      'Trade Offer comes from a 2021 TikTok video in which a young man in a suit lays out a deal with total confidence. It spread across TikTok, Twitter and Reddit that summer and has been the shorthand for any lopsided deal ever since.',
    whenToUse:
      'Use it when one side of a deal is wildly better than the other, or when the “offer” is obviously a trick. The bigger the gap between the two columns, the funnier it is.',
    examples: [
      ['Trade offer', 'I receive: the last slice', 'You receive: my respect (temporary)'],
      ['Trade offer', 'I receive: your Netflix password', 'You receive: spoilers'],
      ['Trade offer', 'I receive: 8 hours of sleep', 'You receive: a functioning adult'],
      ['Trade offer', 'I receive: your Wi-Fi', 'You receive: nothing, it’s my Wi-Fi now'],
      ['Trade offer', 'I receive: one compliment', 'You receive: my loyalty for life']
    ]
  },
  'always-has-been': {
    origin:
      'The two-astronaut format took off in 2020, built on an older “Wait, it’s all …?” joke. One astronaut looks back at the Earth and makes a big discovery, while the one behind him has known all along.',
    whenToUse:
      'Use it for a “revelation” that was obvious the whole time: hidden patterns, things that were always secretly the same, or truths everyone else already knew.',
    examples: [
      ['Wait, every meeting could have been an email?', 'Always has been'],
      ['Wait, the cat was never ours?', 'Always has been'],
      ['Wait, every recipe is just garlic?', 'Always has been'],
      ['Wait, adults don’t know what they’re doing either?', 'Always has been'],
      ['Wait, it’s all just sequels?', 'Always has been']
    ]
  },
  'epic-handshake': {
    origin:
      'The handshake comes from a 1980s action film, where two very muscular arms clasp in mid-air. It became a labelling meme around 2018, when people started writing a different group on each arm and the thing they agree on in the middle.',
    whenToUse:
      'Use it when two groups that seem like opposites secretly share one habit, fear or love. The more different the two arms are, the better the joke.',
    examples: [
      ['Babies', 'Night-shift workers', 'Sleeping at 3 PM'],
      ['Gamers', 'Grandmas', 'Yelling at the screen'],
      ['Cats', 'Office printers', 'Ignoring you on purpose'],
      ['Students', 'Billionaires', 'Avoiding taxes on the lunch money'],
      ['Dogs', 'Toddlers', 'Eating things off the floor']
    ]
  },
  'bell-curve': {
    origin:
      'The IQ bell curve, also called the midwit meme, spread on Twitter and Reddit around 2020–2021. It borrows the normal distribution chart to joke that the simplest and the wisest people often end up giving the same answer.',
    whenToUse:
      'Use it when the obvious answer turns out to be right and the overthinker in the middle is tying himself in knots. Put the long, anxious text in the middle and the same short answer on both ends.',
    examples: [
      ['Coffee', 'Pour-over, 93 °C water, 1:16 ratio, single origin beans', 'Coffee'],
      ['Ask for help', 'Spend 6 hours reading forum posts from 2009', 'Ask for help'],
      ['Go to bed', 'One more video to wind down, then a podcast, then…', 'Go to bed'],
      ['Ctrl+Z', 'Rebuild the whole document from memory', 'Ctrl+Z'],
      ['Drink water', 'Buy 14 supplements and a smart bottle', 'Drink water']
    ]
  },
  'waiting-skeleton': {
    origin:
      'Skeletons waiting on a bench, at a desk or by the phone have been a “me waiting for …” joke since the early 2010s. The idea is simple: you waited so long that only your bones are left.',
    whenToUse:
      'Use it for anything that takes absurdly long: replies, deliveries, sequels, refunds, game updates, or a friend who said they were “five minutes away”.',
    examples: [
      ['Me waiting for the sequel', 'they announced in 2014'],
      ['Me waiting for my refund', 'to “process in 3–5 working days”'],
      ['Me waiting for the kettle', 'when I’m watching it'],
      ['Me waiting for a reply', 'to “we need to talk”'],
      ['Me waiting for the bus', 'that the app says is “due”']
    ]
  },
  'lonely-waiting': {
    origin:
      'A lone figure with lots of empty space around them has been a staple of reaction memes for years. The emptiness does the work, and the caption says what they are waiting for.',
    whenToUse:
      'Use it for small, quiet disappointments: nobody replying, nobody coming, nobody noticing. Keep it to one line, as if the picture is a thought bubble.',
    examples: [
      ['Me waiting for someone to laugh at my joke in the meeting'],
      ['Me after saying “let’s all hang out soon”'],
      ['The one friend who actually read the group chat'],
      ['Me at the party after my one friend went to the toilet'],
      ['Me waiting for my plant to grow back']
    ]
  },
  'clown-makeup': {
    origin:
      'The four-panel clown makeup format spread in 2019. In each panel the person puts on more face paint as their reasoning gets worse, until the last panel shows them fully dressed as a clown.',
    whenToUse:
      'Use it for a chain of decisions that each seemed reasonable at the time. Make every step sound a little more confident and a little more wrong.',
    examples: [
      ['I’ll start the diet Monday', 'Monday’s busy, Tuesday then', 'Might as well finish the biscuits', 'New year, new me'],
      ['I’ll just check one email', 'Better reply quickly', 'Might as well clear the inbox', 'It’s 6 PM and I did no work'],
      ['This game is free', 'One skin won’t hurt', 'The battle pass pays for itself', '£240 later'],
      ['I don’t need a list', 'I’ll remember', 'I got everything', 'Forgot the thing I went for'],
      ['I’ll fix it myself', 'How hard can it be?', 'The video made it look easy', 'Calling a plumber at midnight']
    ]
  },
  'yes-chad': {
    origin:
      'The calm “Yes.” reply grew out of a bearded-figure comic that spread around 2019: someone points out something embarrassing, and the calm, bearded figure simply agrees, with zero shame.',
    whenToUse:
      'Use it to own a habit people make fun of. The accusation should sound like a gotcha; the reply is always just “Yes.”',
    examples: [
      ['You eat cereal for dinner?', 'Yes.'],
      ['You reread the same book every year?', 'Yes.'],
      ['You still play games from 1998?', 'Yes.'],
      ['You name all your houseplants?', 'Yes.'],
      ['You clap when the plane lands?', 'Yes.']
    ]
  },
  'absolute-cinema': {
    origin:
      'Absolute Cinema went viral in 2024 as a reaction picture of a man holding up both hands, eyes closed, as if he has just watched a masterpiece. People use it to declare something ordinary a work of art. Our version is an original AI-generated picture made for THE MEMES.net.',
    whenToUse:
      'Use it when something small goes perfectly: a perfect throw, a perfect bit of timing, a perfect plot twist in real life. The more mundane the moment, the funnier the praise.',
    examples: [
      ['When the lift doors open exactly as you arrive', 'Absolute cinema'],
      ['When the cat knocks the cup off the table on the beat', 'Absolute cinema'],
      ['When the season finale ties up every plot thread', 'Absolute cinema'],
      ['When you parallel park first try with people watching', 'Absolute cinema'],
      ['When the microwave stops at 0:01 and you open it', 'Absolute cinema']
    ]
  },
  'two-buttons': {
    origin:
      'Two Buttons began as a 2014 webcomic called Daily Struggle, about a man sweating over two buttons he can’t choose between. It has been one of the most-used meme formats ever since.',
    whenToUse:
      'Use it for a choice where both options are equally tempting, contradictory or bad. Short button labels read best: two to five words each.',
    examples: [
      ['Be productive', 'Reorganise my desktop icons', 'Me on a Monday'],
      ['Eat healthy', 'Eat the snack I hid from myself', 'Me at 11 PM'],
      ['Say what I think', 'Keep the peace', 'Me in the group chat'],
      ['Finish the game', 'Start a new one', 'Gamers'],
      ['Fix the bug', 'Call it a feature', 'Developers']
    ]
  }
};
