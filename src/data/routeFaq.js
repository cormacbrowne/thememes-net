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
  ['/gif-meme-maker']: [
    { q: 'How do I add text to a GIF online?', a: 'Upload, drop, or paste (Ctrl+V) an animated GIF into the GIF Meme Maker, type your top and bottom captions, and hit Download. Every frame stays animated right in your browser.' },
    { q: 'Does the GIF stay animated on iPhone and Android?', a: 'Yes. Captions are burned into every frame client-side in your browser, so the downloaded GIF plays smoothly on iPhone, Android, Discord, WhatsApp and desktop.' },
    { q: 'Is the GIF meme maker free and is there a file limit?', a: 'Yes, it is free with no account needed to make and download GIFs (downloads carry a small www.thememes.net watermark). GIFs posted to the community feed must be under 8 MB.' }
  ],
  ['/fake-teams-zoom-call-screen']: [
    { q: 'Can I download a fake call screenshot?', a: 'Yes. Tap Save Screenshot (PNG) in the call header bar to save a clean 1280×720 fake video call screenshot directly to your device.' },
    { q: 'How do I go fullscreen and exit the prank?', a: 'Press F11 or click Fullscreen, then Hide Bar for an edge-to-edge call screen. Press Esc or tap Coast is Clear anytime to return immediately.' },
    { q: 'Can I switch between Team Call and Video Meeting styles?', a: 'Yes. Use the style toggle button in the top call bar to switch between dark slate Team Call and navy Video Meeting layouts, or trigger an incoming Boss Call ringtone.' }
  ],
  ['/meme-soundboard']: [
    { q: 'Which meme sound effects are on the soundboard?', a: 'All 16 pads are built in: Vine Boom 808 Drop, Triple Airhorn, Clown Honk, Cartoon Spring Boing, Whoopee Cushion, Sad Trombone, Anime Impact, Coin Jackpot, Dank Police Siren, Rubber Duck Army, World’s Smallest Violin, Emotional Damage Gong, Falling Metal Pipe Clang, Cartoon Run Bongos, UFO Brain-Ray and Retro OS Crash.' },
    { q: 'Does the meme soundboard work on iPhone with silent mode on?', a: 'Yes. Every sound is synthesized live with Web Audio and unlocks cleanly on iOS Safari after your first tap, with zero slow MP3 downloads.' },
    { q: 'Is the soundboard free to use?', a: 'Yes. Tap any pad instantly in your browser on phone, tablet or desktop — no download, app or account required.' }
  ],
  ['/games/snowball-knockdown']: [
    { q: 'How do you play Snowball Knockdown 3D?', a: 'Drag or tap on the 3D structure to aim your snowball arc, hold slightly for extra power, and release to throw. Knock all blocks off or flat onto the pedestal using as few snowballs as possible.' },
    { q: 'What do the glowing Cryo Cores do?', a: 'Hitting a Cryo Core triggers a radial frost explosion that launches nearby blocks outward in a chain reaction — ideal for clearing stages in one shot.' },
    { q: 'Is there a Daily Challenge?', a: 'Yes. Switch to Daily 3-Stage mode to play the same three seeded structures as everyone else today and share your star rating.' }
  ],
  ['/games/neon-stack-drop']: [
    { q: 'How do you keep your tower wide in Neon Stack Drop?', a: 'Drop slabs right on top of the previous slab for a PERFECT drop with zero overhang slicing. Five Perfect drops in a row expand your slab slightly back up.' },
    { q: 'Does Neon Stack Drop work with one thumb on mobile?', a: 'Yes. Tap anywhere on the screen to drop the slab instantly, with zero lag and full portrait support.' }
  ],
  ['/games/guess-the-meme']: [
    { q: 'How does Guess the Meme Daily work?', a: 'Each daily puzzle gives you five classic pixelated meme formats. Pick from four choices while the image is still blurry for up to 100 points per round, or sharpen the image for extra clues.' },
    { q: 'Can I share my daily score and keep a streak?', a: 'Yes. Finishing all five memes saves your daily streak on your device and unlocks a spoiler-free emoji score grid to share with friends.' },
    { q: 'Is Guess the Meme free with no sign-up?', a: 'Yes. Everyone gets the same daily puzzle with zero cost, downloads or login required, plus endless practice rounds anytime.' }
  ],
  ['/memes/christmas']: CHRISTMAS_FAQ,
  ['/cards/christmas']: CARDS_FAQ
};
