import { CHRISTMAS_FAQ } from './christmasGallery.js';
import { CARDS_FAQ } from './xmasCards.js';

// T-048: short FAQs for pages already ranking in Google's top 20 (GSC, Dec 2026).
// Shown in the prerendered page (marked up as FAQPage) and, after load, in the lazy
// SeoDiscoveryFooter chunk, so the text never sits in the main bundle. Answers must match what the page does.
export const SEO_ROUTE_FAQ = {
  ['/games/horse-racing']: [
    { q: 'Is Neon Derby real betting?', a: 'No. Neon Derby is an arcade game. You bet play-money MemeDollarz or use Free Practice, and there is no real money anywhere. MemeDollarz are play money: they can never be bought, transferred or cashed out.' },
    { q: 'How do the races work?', a: 'Eight joke horses race for about 22 seconds. Pick Win, Place, Show or an Exacta, or hit Lucky Dip for a random pick. Each result comes from a seeded draw made before the race starts, so cheering doesn’t change it.' },
    { q: 'Can I play horse racing on my phone?', a: 'Yes. It runs in the browser on iPhone, Android, iPad and desktop, with nothing to download and no account needed.' }
  ],
  ['/games/higher-or-lower']: [
    { q: 'How do you play Higher or Lower: Meme Edition?', a: 'You see two memes. The first shows its upvote score; guess whether the second has more or fewer upvotes. Each right guess adds to your streak, and one wrong guess ends the run.' },
    { q: 'Where do the meme scores come from?', a: 'They are real community upvotes from THE MEMES.net feed, so the game changes as people vote.' },
    { q: 'Do I need an account?', a: 'No. Your best streak is saved on your device, and you can share a streak card when a run ends.' }
  ],
  ['/games/blackjack']: [
    { q: 'Is this blackjack game for real money?', a: 'No. Neon 21 is played with play-money chips or in Free Practice, with no real money in or out. MemeDollarz are play money: they can never be bought, transferred or cashed out.' },
    { q: 'Which blackjack moves can I use?', a: 'Hit, Stand, Double Down and Split. Five cards without going bust pays a 5-Card Charlie bonus, and there is an optional Perfect Pair side bet.' },
    { q: 'Does it help me learn basic strategy?', a: 'Yes. The Cyber-Visor hint at the bottom of the table shows the basic-strategy move for your hand against the dealer’s card.' }
  ],
  ['/games/speed-swipe']: [
    { q: 'How does Meme Speed Swipe work?', a: 'Memes appear one at a time. Swipe right (or press →) to upvote, swipe up (↑) for a 2x Super vote, or swipe left (←) to skip. Fast streaks build an XP multiplier.' },
    { q: 'Do my swipes count for anything?', a: 'Yes. Upvotes and Super votes help push rising community memes up the Hot feed.' },
    { q: 'Can I make my own meme?', a: 'Yes. Open the meme generator, pick a template or upload a picture, and add your text.' }
  ],
  ['/prank-screens']: [
    { q: 'Are the prank screens safe?', a: 'Yes. They are web pages that only look like system screens. Nothing is installed, changed or deleted, and Escape or the close button ends the prank straight away.' },
    { q: 'How do I make a prank screen fullscreen?', a: 'Press F11 or the Fullscreen button on a computer, or tap Fullscreen on iPad and Android. On iPhone, add the page to your Home Screen for an edge-to-edge prank.' },
    { q: 'Which prank screens are there?', a: 'A stuck system update, a blue screen crash, a cracked phone screen, a hacker terminal, a fake video meeting, fake spreadsheets and more. Every one is linked on this page.' }
  ],
  ['/memes/relatable']: [
    { q: 'What counts as a relatable meme?', a: 'Everyday life that everyone recognises: alarms, sleep schedules, group chats, cancelled plans and work meetings that should have been an email.' },
    { q: 'Can I make my own relatable meme?', a: 'Yes. Open the meme generator, pick a template or upload your own picture, add your text and post it to the feed.' }
  ],
  ['/memes/programming']: [
    { q: 'What kind of programming memes are here?', a: 'Developer life: production deploys on a Friday, merge conflicts, CSS centring, dependency trees and too many open tabs.' },
    { q: 'Can I share programming memes to Slack or Teams?', a: 'Yes. Every meme has its own link, and downloads are PNGs you can paste into any chat.' }
  ],
  ['/memes/christmas']: CHRISTMAS_FAQ,
  ['/cards/christmas']: CARDS_FAQ
};
