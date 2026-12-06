// ==========================================
// SEO ROUTE BODY COPY (plan 1.3)
// The long intro paragraphs for every SEO route, split out of seoRoutes.js so the app's
// main JavaScript bundle doesn't carry ~47 KB of text it never shows. Only the build-time
// prerender (scripts/prerender-seo.mjs) and tests read this file.
// ==========================================

import { SEO_ROUTES, ARCADE_GAME_COUNT } from './seoRoutes.js';
import { MEME_TEMPLATES } from './memeTemplates.js';
import { CHRISTMAS_INTRO, CHRISTMAS_FAQ } from './christmasGallery.js';

export const SEO_ROUTE_INTRO_PARAGRAPHS = {
  ['/']: [
    'THE MEMES.net is a fast, simple meme maker, GIF caption tool, and community feed built for instant laughs on desktop, tablet, and phone. Start scrolling right away through curated dank memes, software engineering jokes, gaming moments, and relatable 3AM thoughts—or switch to fullscreen vertical Reels on mobile to double-tap, upvote, and share any post in seconds.',
    'Want to make your own meme without downloading an app or creating an account? Upload, drop, or paste any photo or animated GIF right on the homepage or inside the Meme & GIF Maker, type classic white Impact Top Text and Bottom Text, and hit Download or Share to get a crisp PNG or animated GIF stamped cleanly with the www.thememes.net watermark.',
    'Between uploads, explore the 16-pad meme soundboard (featuring Vine Boom, Triple Airhorn, Clown Honk, and iOS silent-switch audio unlock), tune into live procedural synthwave radio, or unwind in retro arcade games like Meme Invaders, Neon Serpent, 5-table Pinball, Neon Meme Match, Guess The Meme, and the MEMEDAQ 86 Stock Market Simulator.',
  ],
  ['/meme-generator']: [
    `Make a meme in seconds with the Meme & GIF Generator on THE MEMES.net. Start from one of our ${MEME_TEMPLATES.length} high-quality AI-generated meme templates, like Two Buttons, Expanding Brain, IQ Bell Curve or Trade Offer, or drop in your own image, animated GIF or short video, paste from your clipboard with Ctrl+V, and start captioning straight away with no account needed.`,
    'Type your text into the caption boxes, tap Random Text for instant inspiration, or let the AI Caption Writer suggest three ready-made jokes from a one-line idea (3 times a month without an account, or 25 times a month when you sign in). Switch between classic Impact and clean styles, toggle ALL CAPS, resize text, or add emoji stickers and retro filters when you want them.',
    'Animated GIFs stay animated: your captions and a small www.thememes.net watermark are burned into every frame right in your browser, and still images download as crisp PNGs. Share straight to WhatsApp, iMessage, Discord or Reddit, or post to the community feed with its own shareable link. Works on iPhone, Android, iPad and desktop.'
  ],
  ['/gif-meme-maker']: [
    'Add text to any GIF in seconds with the GIF Meme Maker on THE MEMES.net. Drop in an animated GIF, paste one with Ctrl+V, or pick one from your phone, then type your top and bottom captions. No account and no app needed.',
    'Your captions and a small www.thememes.net watermark are burned into every frame right in your browser, so the GIF keeps moving exactly as it did before. Switch between classic Impact and clean text styles, toggle ALL CAPS, resize text, or let the AI Caption Writer suggest three jokes from a one-line idea.',
    'Download the finished GIF, share it straight to WhatsApp, iMessage, Discord or Reddit, or post it to the community feed with its own link. Reaction GIFs, pet clips and game moments all work well, and short clear captions read best while the picture moves. Want a still meme instead? Use the Meme Generator or start from one of our meme templates. Works on iPhone, Android, iPad and desktop.'
  ],
  ['/meme-soundboard']: [
    'Mash the 16-pad meme soundboard right in your browser with instant zero-latency Web Audio synthesis. Trigger classics like the Vine Boom 808 Drop, Triple Airhorn, Clown Honk, Cartoon Spring Boing, Whoopee Cushion, Sad Trombone, Anime Impact, Coin Jackpot, Dank Police Siren, Rubber Duck Army, World’s Smallest Violin, Emotional Damage Gong, Falling Metal Pipe Clang, Cartoon Run Bongos, UFO Brain-Ray, and Retro OS Crash.',
    'Unlike heavy MP3 soundboards that stall on slow connections, every sound on THE MEMES.net is procedurally synthesized live on your device—meaning instant response, zero broken audio links, and four switchable comedy sound packs (Goofy Cartoon, Vine & Brainrot, Triple Airhorn, and Cyber-Arcade) that restyle sound effects across the entire site.',
    'Designed specifically for mobile as well as desktop, our custom iOS Safari playback unlocker routes sound cleanly even when an iPhone physical mute switch is enabled. Pair the soundboard with screen reality filters, silly stampedes, or THE MEMES FM procedural synthwave radio for maximum Discord calls and IRL comedy timing.'
  ],
  ['/reels']: [
    'Meme Reels turns the THE MEMES.net feed into a fullscreen vertical stream: one meme at a time, sized for your screen, with your controls beside it. Swipe up for the next one on a phone, or use the Up and Down arrow keys (or J and K) on a computer. A small counter at the top shows how far through the stream you are.',
    'Double-tap a meme to upvote it, open the comments without losing your place, or save it for later. Tap Share to send it to a friend with its own link. If a meme gives you a better idea, caption your own version in the Meme & GIF Maker.',
    'Memes come from the community and from our own house accounts, and our AI-generated pictures are labelled. To report a meme or comment, tap its flag. Reels needs no account to watch and works in the browser on iPhone, Android, iPad and desktop. Prefer to see many memes at once? Switch back to the grid feed, or browse by category: dank, programming, gaming, relatable and wholesome.'
  ],
  ['/games']: [
    `Step inside the Cyber-Arcade Lobby on THE MEMES.net—home to ${ARCADE_GAME_COUNT} browser games: retro skill cabinets, daily meme games and a market sim, with zero downloads, accounts or real money. Filter across Skill, Meme Games and Market Sim, pin your favourite cabinets, and pick up where you left off from your Continue Playing shelf.`,
    "Jump into skill hits like Meme Invaders, Neon Serpent, Brick Blaster, Sunset Sprint, Vector Void, Grid Riders, 5-table Neon Pinball and Neon Meme Match, or play the classic 1000 card game against the computer or friends. Want quick daily rounds? Try pixelated Guess The Meme, endless Higher or Lower upvote streaks, Hyper Swipe, or the 1v1 Meme Arena.",
    'Nothing costs money. Games that use MemeDollarz (M$) run on play-money earned by making and voting on memes; it can never be bought, transferred or cashed out. A separate Retro Casino section (just for fun, no real money) sits at the very end of the lobby. Every cabinet works on desktop, iPad and phones, with procedural synthwave radio.',
  ],
  ['/games/coin-pusher']: [
    "Play Neon Coin Dozer '86 online directly in your browser—no downloads, no real money, and smooth 60fps physics on desktop, iPad, and iPhone. Click or tap across the drop chute to release gleaming quarters and silver score medals onto the reciprocating chrome pusher shelf and watch coins teeter dramatically on the front cliffhanger lip before cascading into your collection tray.",
    'Time your coin drops to pass through the moving Skill Gate basket and charge the 3-reel backbox mini-slot! Hitting Skill Gate spins awards coin avalanches, twin neon diamonds, mega pusher super-strokes, and temporary Laser Side-Walls that block gutter losses. Five collectible retro prizes—Diamond, Mystery Box, Gold Joystick, Trophy, and Cyber Crown—stack permanent session score multipliers up to 2.25x.',
    'Need an extra push? Fire a 3-Coin Barrage, toggle Auto-Drop stream mode, or tap Cabinet Nudge to shake loose cliffhanger stacks (watching out for the 3-strike TILT sensor). Switch anytime between unlimited Free Play practice coins and MemeDollarz mode using MemeDollarz earned from uploading and upvoting memes.'
  ],
  ['/games/meme-invaders']: [
    "Defend the neon synthwave grid in Meme Invaders '86, a 60fps retro Space Invaders arcade shooter built right into your browser—no downloads, no sign-in walls, and zero MemeDollarz required to play. Blast through 40 descending emoji and meme-face invaders arranged across five scoring tiers while weaving behind four destructible pixel-block shields that visibly crumble pixel by pixel under enemy and player laser fire.",
    'Play seamlessly across desktop, tablet, and phone using Arrow or A/D keys and Spacebar, smooth touch-drag steering plus tactile arcade thumb pads on mobile, or any plugged-in USB or Bluetooth gamepad controller. Keep your eyes peeled for the glowing Mystery Bonus Saucer crossing overhead—tagging it awards up to 300 bonus points and unleashes temporary Rapid Laser overdrive.',
    "Every fifth wave summons a towering Giant Meme Boss constructed directly from today's top-ranked approved community meme thumbnail from the live feed, firing tri-beam plasma spreads that test your shield timing and dodge reflexes. Switching browser tabs pauses your run automatically, and finishing a wave climb lets you stamp your 3-letter initials onto the global Meme Invaders '86 arcade leaderboard."
  ],
  ['/games/neon-serpent']: [
    'Slither through the cyber-grid in Neon Serpent, a 60fps synthwave reaction-snake arcade cabinet playable directly in your browser with zero downloads, zero cost, and instant leaderboard competition. Steer your glowing serpent across a 20x20 neon matrix while snatching meme reaction emojis that transform the pace and strategy of every single run.',
    'Unlike ordinary classic snake clones, every emoji flavor packs a distinct tactical power-up: grab laughing bites for crisp score growth, chase viral crowns for mega bonus points, hit fire emojis to ignite double-point speed overdrive, tap stoic moai heads to activate calming slow-motion control around cramped walls, or devour skulls to shed three tail segments and escape tight corners.',
    'Built mobile-first with continuous swipe detection across the touch-protected canvas and tactile D-pad buttons underneath, Neon Serpent plays effortlessly with one thumb on phones, Arrow or WASD keys on desktop keyboards, or any connected USB and Bluetooth gamepad controller. Switching browser tabs pauses your run automatically, and every high score invites you to stamp your 3-letter arcade initials onto the global cabinet board.'
  ],
  ['/games/brick-blaster']: [
    'Smash through retro pixel-art formations in Brick Blaster, a 60fps arcade brick-breaker game running directly in your browser with zero downloads, zero cost, and full global leaderboard support. Each stage arranges colorful neon, armored, and mystery bricks into unmistakable word art and pixel faces—starting with glowing LOL blocks before advancing into Smiley Face, MEME word art, and Cyber Frog levels.',
    'Steer your energy paddle cleanly by dragging anywhere across the screen on phones and tablets, tapping the on-screen control buttons, holding Left or Right Arrow and A/D keys on desktop keyboards, or connecting a USB or Bluetooth gamepad controller. Aim bank shots off the curved paddle edges to slice behind multi-hit titanium rows and crack glowing star bricks.',
    'Every cracked mystery block releases falling power-up orbs that transform the arena: catch ⚡ Multi-Ball to split shots up to four simultaneous balls, grab 🔫 Twin Laser to arm deck-mounted plasma cannons that vaporize stubborn bricks, or trigger ↔️ Wide Paddle for extra defense against high-speed rebounds. Switching tabs auto-pauses your match, and finishing a run lets you lock your 3-letter initials onto the leaderboard.'
  ],
  ['/games/sunset-sprint']: [
    'Hit the endless neon highway in Sunset Sprint, a pseudo-3D synthwave highway racer built directly into your browser with zero downloads, zero cost, and global cabinet leaderboard competition. Choose any of our four original 1980s garage rides—the Warp-81 coupe, Razor saloon, Whale-Tail turbo hatch or Flat-Six roadster—and blast toward the glowing retro horizon.',
    'Weave around oncoming highway traffic across winding perspective bends using smooth finger dragging on touchscreens, tactile steer and nitro buttons on mobile, Arrow or A/D keys on desktop keyboards, or any connected gamepad controller. Every stage challenges you to cross illuminated highway Checkpoints before the countdown clock hits zero, awarding eighteen bonus seconds and ascending stage multipliers.',
    'Keep your eyes open for glowing cassette tapes spinning along the asphalt: snagging a tape scores 250 bonus points, fires dual exhaust nitro flames past 155 MPH, and automatically switches your THE MEMES FM radio station to a fresh synthwave or chiptune track. Switching tabs pauses your run automatically, and every finish saves to the Sunset Sprint leaderboard.'
  ],
  ['/games/vector-void']: [
    'Pilot a glowing phosphor vector craft in Vector Void, a 60fps twin-stick asteroid space shooter built right into your browser with zero downloads, zero cost, and full global leaderboard rankings. Blast apart geometric rock clusters orbiting a deep synthwave sector where your ship, laser bolts, and drifting debris wrap seamlessly across every edge of the screen.',
    'Take total command across any screen with authentic twin-stick controls: on phones and tablets, slide your left thumb on the thruster pad to dodge in 360 degrees while aiming and auto-firing simultaneously with your right thumb stick. On desktop computers, steer with W-A-S-D keys, aim and fire independently with Arrow keys or your mouse cursor, or plug in a dual-stick USB or Bluetooth gamepad.',
    'Every jagged large vector rock shatters into twin fast-spinning medium fragments before splitting again into erratic mini-shards, escalating tension with each cleared sector wave. Tab switching automatically pauses your flight, and every high score invites you to engrave your 3-letter arcade initials onto the Vector Void cabinet board.'
  ],
  ['/games/grid-riders']: [
    'Race razor-sharp neon lightcycles inside a glowing synthwave containment grid in Grid Riders—an arcade arena dueler featuring both single-player AI escalations and instant 2-player same-device battles with zero cost or sign-up. Carve solid plasma trails across the 44x44 circuit, scoop up Hyper-Cell energy pickups for bonus points, and box rivals into fatal barriers before they cut off your lane.',
    'In 1P vs AI mode, challenge an adaptive pathfinding opponent that evaluates open grid space, intercepts open corridors, and raises round tempo alongside symmetrical laser pylons starting on Round 2. Climb the real global Grid Riders cabinet leaderboard by surviving longer circuits, grabbing pickups, and derezzing the AI across consecutive rounds.',
    'Ready for couch competition? Flip the cabinet toggle to 2P Local Duel to battle a friend on one keyboard (WASD versus Arrow keys) or place your phone between two players with a rotated face-to-face top touch pad for authentic tabletop arcade duels.'
  ],
  ['/games/neon-wreckers']: [
    "Neon Wreckers '86 is a retro 3D car-combat game that runs right in your browser with no download and no sign-up. Pick one of four pixel-art drivers, from punk speed demon Razor Rae to tank-tough Granny Gigabyte, and drive a wedge-shaped neon battle car round a synthwave arena of glowing pyramids, towers and jump pads.",
    'Blast your rival with twin blasters, lob bouncing grenades that knock cars into the air, and ram at full speed for bonus damage. Grab pickups for extra grenades, repairs, turbo boosts and triple-shot spreads. The first driver to five knockouts wins the match.',
    'Play solo against a CPU driver that gets meaner every stage, or challenge a friend in 2-player split-screen on one keyboard or two gamepads. On phones the car accelerates for you, so you only steer, fire and throw grenades. Every driver brings a perk and a mouthful of cheesy 1980s one-liners, from Chrome-O 3000\'s rapid-fire blaster to Big Cheese\'s bottomless pockets of grenades, so pick a favourite and wreck your way to the top score.'
  ],
  ['/games/pinball']: [
    "Step up to five completely distinct 1980s neon pinball tables running at 60fps right in your browser: Vegas Strip '85, Neon Turbo Highway with boost pads and a patrolling synthwave coupe, Invader Cyber-Grid with alien targets and wormhole portals, Palm Lagoon with dual spinners, and Cosmic Reactor Boss featuring a central gravity well and moving energy shield.",
    'Pull back the spring-loaded plunger with Space or touch hold, and defend the center drain using responsive left and right flippers (Arrow keys, A/D, or dedicated touch zones on phones and tablets). Light up L-U-C-K top rollover lanes for up to 5x table multipliers, complete the M-E-M-E drop-target bank, and sink the center Bonus hole.',
    'Collect live playfield power-up orbs as you play to unleash 3-Ball Multiball Madness, deploy a temporary Plasma Drain Shield, activate Mega Magnetic Flippers, trigger 2x Vegas Fever Overdrive, or detonate a Bumper Nuker. Practice freely or enter Coin-Op Bonus Runs to climb the Arcade Leaderboard.'
  ],
  ['/games/slots']: [
    'Pull the gleaming 3D chrome lever on Neon Slots \'86, a play-money retro arcade cabinet with zero real-money wagering or cashouts. Watch three curved ivory mechanical drums spin smoothly with classic vector Flaming 777s, Neon Diamonds, Triple Gold BARs, Golden Liberty Bells, Watermelons, Lemons, and Twin Cherries.',
    'Reels stop one at a time with classic arcade sound and chasing marquee bulbs. Use HOLD toggles to keep a reel between spins, or NUDGE controls to move a symbol onto the crimson laser payline. The cabinet runs right in your browser on phone, tablet or desktop with nothing to install. Every result is just for fun: there are no prizes, no deposits and nothing of real value to win, and a reminder appears if you have been spinning for 20 minutes.',
    'Play in unlimited Free Practice mode whenever you want pure retro sound effects and coin-hopper fountains, or play with MemeDollarz earned from creating and voting on community memes (play-money only: it can never be bought or cashed out).',
  ],
  ['/games/blackjack']: [
    "Take a seat at Neon 21's Cyber-Blackjack against Dealer Bot '86—a crisp, fast-paced 21 card game you can play right in your browser with no account and zero real-money betting. Place your chip stack using quick arcade denominations or tap Free Practice to deal unlimited hands while learning or warming up.",
    'Every core blackjack decision is built in cleanly: Hit, Stand, Double Down on strong starting totals, and Split matching pairs into two independent active hands with clear active-hand indicators. Landing five cards without busting triggers an automatic 5-Card Charlie 3x bonus payout, and optional Perfect Pair side bets reward matching pocket cards.',
    'Not sure whether to hit or stand against a dealer 10 or Ace? Keep an eye on the built-in Cyber-Visor basic strategy pill at the bottom of the felt for real-time math guidance on both desktop and mobile screens—keeping the dealer cards completely visible and unobstructed on iPhone and Android.'
  ],
  ['/games/horse-racing']: [
    "Place your play-money arcade bets at the glowing starting gate in Neon Derby '86, a retro synthwave meme horse racing cabinet built for desktop and mobile browsers with zero real-money wagering. Watch eight gloriously daft contenders—Good Boy Dasher, Bull Run Stallion, Rainbow Neighbour, Soggy Swamp Pony, Big Jaw Galloper, Karaoke Canterer, Big Sigh Sprinter, and Big Softie Hooves—line up in bright neon jockey silks.",
    'Check the live form guide and shifting track conditions across Neon Dry, Acid Rain, and Glitch Track before locking in Win, Place, Show, or Exacta tickets, or roll the Lucky Dip button for an instant random pick. Fractional and decimal odds update cleanly with a transparent 115% overround, while a pre-race seeded draw guarantees fair results untouched by crowd cheers.',
    'Enjoy 22-second parallax races with galloping trails, live ticker commentary, optional spoken play-by-play voiceover, dramatic slow-motion photo finishes, and confetti podium celebrations. Race right away or catch scheduled posts every two minutes, plus daily 8 PM local Derby Cup events for bonus rewards or unlimited Free Practice runs.'
  ],
  ['/games/guess-the-meme']: [
    'Test your internet lore every day in Guess the Meme Daily, a visual meme trivia challenge on THE MEMES.net with zero cost, downloads, or login required. Each daily puzzle presents five classic meme formats—spanning reaction panels, galaxy brain tiers, and internet icons—that start heavily pixelated in crunchy retro blocks and sharpen step by step.',
    'Study the silhouette and color layout at Step 1 and pick the matching format name from four choices, or tap Enhance Clarity up to five levels to reveal sharper details. Earlier guesses earn higher point bonuses up to 100 points per round, while everyone around the world plays the exact same date-seeded daily lineup.',
    'Finish all five memes to unlock your emoji score grid, keep your daily solve streak alive in local storage across devices and visits, and copy your shareable results card with a direct link to challenge friends, plus unlock unlimited endless practice sets anytime you want extra rounds.'
  ],
  ['/games/magic-8-ball']: [
    'Consult the glowing 1980s Neon Oracle Ball on THE MEMES.net—a hyper-stylized retro fortune predictor built with deep obsidian liquid shading, synthwave laser reflections, CRT scanlines, and custom Web Audio FM synthesizer pads right in your browser on desktop, iPad, and iPhone.',
    'Type any burning life, work, dating, or meme question—or tap one-click 80s preset prompts like Will my meme go viral or Will my code compile today—then grab, tap, or hit Shake the Oracle Ball to watch the mystic liquid churn before a glowing equilateral icosahedron die floats up through the indigo depths to unveil your destiny.',
    'Enjoy unlimited Oracle readings that sprinkle bonus MemeCentz into your MemeDollarz wallet on every single shake, track your recent prophecy history across rounds, copy formatted fortunes directly to friends in one tap, or turn on the optional play-money Fate Stake, with zero downloads, accounts, or real-money deposits required. Every answer is pure comedy, so please never use it for real decisions.'
  ],
  ['/games/higher-or-lower']: [
    "Put your meme taste to the test in Higher or Lower: Meme Edition, an endless prediction game built right on top of the live THE MEMES.net meme catalog. Two posts appear side by side with the first meme's verified community upvote score revealed, and your job is simply to call whether the next meme has higher or lower upvotes.",
    'Pulling dynamically from real community uploads alongside classic memes across dank, tech, gaming, and relatable categories, every round tests how well you know what makes the internet laugh. Streak along effortlessly on desktop or mobile portrait screens with large one-tap Higher and Lower buttons and zero cost or login walls required.',
    'Beat your personal high score saved in local storage, generate a shareable streak card when a run ends, and click any meme title right inside the matchup to open its theater view, upvote it, or make your own meme in the meme generator.'
  ],
  ['/games/poker']: [
    "Pull up a chair at Neon Hold'em '86, our fast-paced No-Limit Texas Hold'em poker table right inside THE MEMES.net Cyber-Arcade. Stack play-money MemeDollarz into glowing neon casino chips, rotate the Dealer button automatically against two distinct AI card sharks, and compete across full Pre-Flop, Flop, Turn, River, and Showdown streets without downloads, deposits, or sign-ups.",
    'Built with a crisp 52-card deck shuffler and complete 7-card best-five hand evaluator spanning High Card through Royal Flush, every hand gives you instant best-hand hints alongside authentic Check, Call, Bet, Raise, Fold, and ALL IN controls. Choose stacked chip buy-ins starting at M$2.50, track live pot sizes visually in stacked casino chips, and hear crisp felt knocks and chip clinks.',
    "Leave the table and return your play-money chips to your Wallet at any break between hands, or flip effortlessly into risk-free Free Practice mode whenever you want unlimited demo chips to sharpen your Texas Hold'em bluffing, pot-odds sizing, and aggressive showdown strategy on iPhone, iPad, or desktop screens."
  ],
  ['/games/1000-card-game']: [
    "1000 (Tysiąc in Polish, Тысяча in Russian) is the family card game played with a 24-card deck of nines up to aces. Players bid for how many points they can win, the winner takes the musik and has to make their bid, and King-Queen marriages score bonus points and set the trump suit. First to a thousand wins.",
    'Play solo against one, two or three computer opponents — relaxed or sharp — or tap Play Friends to send a link and play together in real time with up to four people, filling empty seats with computer players if you like.',
    'Not sure of the rules? The built-in rules page explains card values (Ace 11, Ten 10, King 4, Queen 3, Jack 2, Nine 0), marriages, bidding, the musik, scoring and the barrel at 800, and the Hint button suggests a move and explains why — a great way to brush up before the next family game night.'
  ],
  ['/games/roulette']: [
    "Spin the high-contrast 480px European single-zero roulette wheel in Neon Strike Roulette '86—play-money arcade entertainment, just for fun, with zero real-money deposits, accounts, or cashouts. Before every spin locks in, high-voltage lightning bolts strike randomly selected straight-up numbers on the felt, marking them as Strike numbers with their own play-money multipliers, shown in the game rules.",
    'Lay arcade chips across an intuitive neon betting table supporting full Straight Up single-number picks, Dozens, Columns, Red/Black, Even/Odd, and 1–18 / 19–36 outside spreads, or use one-tap Quick Presets like Voisins, Lucky 7s, and Red Split to cover your favorite wheel sectors in seconds on desktop, iPad, or mobile touchscreens.',
    'Watch the ivory ball orbit and drop smoothly into the winning pocket with crisp synthesized wheel clicks, live glowing winning sector highlights, recent spin history beads, and instant Practice vs MemeDollarz mode switching so you can enjoy retro Vegas excitement just for fun, with nothing real at stake.'
  ],
  ['/games/meme-crush']: [
    'Swap, cascade, and detonate glossy 3D meme candies across 10 handcrafted neon puzzle levels in Neon Meme Match—playable right in your browser with zero installs. Match Neon Frog, Spicy Fire, Diamond, Rubber Duck, Skull, and Pizza jellies to shatter Frosted Crystal Jelly, crack Double Frost tiles, unlock Cyber-Ice Laser Locks, and drop 80s Mixtape Cassettes to the exit row.',
    'Every smart match spawns explosive special candies: line up 4 for a Striped Row/Column Laser Bomb, match 2x2 squares to launch a Seeking Meme Rocket that hunts remaining Crystal Jelly, form L or T shapes for a 3x3 Wrapped Packet Bomb, or connect 5 in a row to forge a Rainbow Supernova Color Bomb capable of screen-clearing combo storms.',
    'Fill the Meme Fever meter for bonus UFO drops, use Hammer or Shuffle boosters out of tight spots, and celebrate level clears with the Meme Match Finale move-conversion fireworks in either Free Practice or Bonus Run mode.'
  ],
  ['/games/meme-stock-market']: [
    "Step onto the glowing 1986 trading floor in MEMEDAQ '86, a fast-paced fictional meme stock market simulator powered by live price ticks and real-time breaking meme news. Buy and sell shares across ten satirical meme corporations—$BORK, $CHAD, $FROG, $CATS, $WIFI, $PIZA, $AI, $STONK, $HONK and $MOON—with crisp CRT candlestick and trend charts showing your exact average cost basis and live spread.",
    'Prices update every 1.85 seconds based on momentum waves, sector volatility, and sudden breaking news ticker alerts—including live headlines wired directly to top community memes in the feed. Dial up the Gordon Gecko-Frog Insider Rumor Hotline for cheeky trading hints before deciding whether to take profits, rebalance, or buy the dip.',
    'Your virtual portfolio saves automatically in local browser storage, tracking unrealized profit and loss, open holdings, and all-time Peak Net Worth against other traders without risking a single penny of real money. Switch effortlessly between the full desktop trading desk and compact mobile candlestick views anytime.'
  ],
  ['/prank-screens']: [
    'Pick a prank screen, tap it, go fullscreen and hand over the computer or phone. THE MEMES.net has a whole collection of harmless fake screens that look real enough to fool friends, family and coworkers for a few seconds: a fake system update stuck at 69%, a fake blue screen crash, a cracked phone or tablet screen with sparks, a scrolling hacker terminal, a fake video meeting with an incoming call, an AI workspace and a very serious boss spreadsheet.',
    'Every prank runs in your browser with nothing to install and no sign-up. On a computer press F11 (or use the Fullscreen button) to hide the tabs and address bar; on iPad, Android and desktop the pages go fullscreen with one tap, and on iPhone add the page to your Home Screen for an edge-to-edge prank. Tap anywhere to make the progress move so it looks alive.',
    'The pranks are completely harmless: nothing is installed, deleted or changed on any device, and Escape or the close button ends the joke instantly. They are our own designs, not real system screens, and are not affiliated with any operating system or app maker. Please only prank people who will laugh about it afterwards.'
  ],
  ['/fake-windows-update-screen']: [
    'Launch a realistic interactive Fake Windows Update Screen right in your browser—complete with the unmistakable blue backdrop, spinning hourglass icon, "Working on updates 69% complete" status text, and "Don’t turn off your PC. This will take a while." prompt. Perfect for harmless office pranks, pretending your laptop is locked in an IT patch, or taking an emergency coffee break.',
    'For the most convincing illusion, press F11 on Windows/Linux (or Control+Command+F on macOS), or tap the built-in Fullscreen and Hide Toolbar buttons to remove every browser tab and overlay control from view. Clicking or tapping anywhere on the update screen quietly advances the progress percentage from 12% up to 99%.',
    'Whenever the joke is over—or the coast is clear—press Escape or click Coast is Clear to return instantly to the meme feed, or tap keys 1–6 to switch immediately into a fake Blue Screen of Death, Excel forecast spreadsheet, DevOps Linux terminal, Zoom meeting, or Enterprise AI workspace.'
  ],
  ['/fake-blue-screen-prank']: [
    'Pull off the classic PC crash prank in one second with our interactive Fake Blue Screen of Death (BSOD) simulator. Modeled cleanly after the iconic modern Windows stop-code screen, it displays the oversized ":(" frown face, "Your device ran into a problem and needs to restart" notice, live advancing percentage readout, QR IT ticket support block, and CRITICAL_SYNERGY_OVERFLOW_EXCEPTION error details.',
    'Click the F11 Fullscreen button (or press F11 on desktop keyboards) and toggle Hide Toolbar to fill your entire monitor edge-to-edge with zero browser tabs or address bar visible. Tapping or clicking anywhere on the blue screen steps the error-dump recovery percentage from 0% toward 100% while keeping the illusion completely believable for coworkers or friends.',
    'Ready to reveal the prank? Press Escape anytime (or exit fullscreen) to jump straight back to THE MEMES.net, or press number keys 1–6 to flip seamlessly between BSOD, Windows Update, Excel forecast spreadsheet, DevOps Kubernetes terminal, Zoom standup call, and Enterprise AI workspace screens.'
  ],
  ['/fake-cracked-iphone-screen']: [
    'Make anyone think you just dropped your phone. This fake cracked screen fills the display with shattered glass radiating from a corner impact, a black ink bleed, dead pink and green pixel lines and a glitching band, all over a normal-looking lock screen with the real time.',
    'Sparks spit out of the cracks and a blue electric arc crackles now and then, as if the screen is shorting out. Every tap adds a fresh impact right where you touched, with a crunch and a buzz.',
    'For a true full screen on iPhone, add THE MEMES.net to your Home Screen first, then open it from there: the address bar disappears and the broken glass runs edge to edge. On Android and on computers, tapping Start switches the browser into full screen by itself.',
    'Best ways to use it: leave the phone face up on the table and wait for someone to notice, hand it over mid-story with a sorry face, or put it on a friend’s phone while they are not looking. Nothing is installed, nothing is changed on the device, and nothing is sent anywhere. To get out, triple-tap the top-left corner (a hidden button opens the prank controls) or press Esc on a keyboard. There is an iPad version too, plus a fake blue screen and a fake system update in the same prank collection.'
  ],
  ['/fake-cracked-ipad-screen']: [
    'The big-screen version of the cracked phone prank. A spider-web of broken glass spreads across the tablet from an off-centre impact, with leaking ink, dead pixel columns and a glitching band over a calm lock screen clock.',
    'Live sparks spit from the cracks and electric arcs jump across the glass. Tap anywhere and another impact crunches in where your finger landed.',
    'Tap Start to go full screen, then leave it on the sofa and wait. On iPad the browser can switch to true full screen, so the cracked glass covers everything from edge to edge; on a laptop or desktop it works the same way and fills the whole monitor.',
    'It works best on a tablet that someone else is about to pick up: a kid, a partner, a flatmate mid-film. Every crack is drawn live, so no two smashes look exactly the same, and the lock screen clock shows the real time to sell the illusion. Nothing is installed or changed on the device. Triple-tap the top-left corner to open the hidden prank controls, switch to the iPhone version, share the link, or press Esc to get back out.'
  ],
  ['/fake-secret-santa-prank']: [
    'The Office Secret Santa Prank simulates a playful NorthPoleHR holiday gift-exchange draw right inside your browser, revealing to everyone nearby that you have dramatically been assigned your own boss with a strict fifteen-pound budget and mandatory receipt audit. It looks just like an awkward corporate intranet pop-up built for harmless festive office comedy.',
    'Launch it in full screen during December desk banter, leave it open when someone glances over your shoulder, or trigger it quickly from the Panic Boss Key hotkey. Tap Request HR Redraw to spin through escalating corporate excuses like conflict-of-interest checks and locked holiday algorithms that assign you the boss every single time while mining stealth XP.',
    'You can also peek at the boss’s parody wishlist or flip smoothly between nine instant browser disguises from the toolbar or number keys 1 through 9. Nothing is downloaded or saved onto anyone’s laptop, zero real HR systems are touched, and a single Esc press or exit click puts memes back on screen immediately.'
  ],
  ['/fake-excel-boss-screen']: [
    'Look unmistakably productive in half a second with our interactive Fake Excel Boss Screen: Q4_Enterprise_Cloud_Synergy_Forecast_2026.xlsx. Far more convincing than a static screenshot, the spreadsheet lets you click around individual cells, update the formula bar readout (fx =SUM(C2:C7)*VLOOKUP...), and run an interactive "Monte Carlo Audit" macro that recalculates live EBITDA and variance numbers.',
    'Click ⛶ Fullscreen (or press F11) and hide the disguise switcher bar whenever you want a clean edge-to-edge spreadsheet window that passes a quick glance over the shoulder. You can also press keys 1–6 at any moment to flip between Excel, a scrolling Linux Kubernetes terminal, a 4-person Zoom standup call with a Freeze Video button, SynergyGPT Enterprise AI, Windows Update, and BSOD.',
    'Press Escape or click Coast is Clear whenever you are ready to return right back to your meme feed or arcade game—plus every spreadsheet recalculation and disguise interaction secretly banks bonus Arcade XP while you pretend to be deep in quarterly financial forecasting.'
  ],
  ['/memes/dank']: [
    'Dive into the #DANK feed on THE MEMES.net—home to absurdist reaction memes, chaotic late-night memes, line-goes-up energy, cyber-arcade humor, and fresh community uploads. Every meme loads instantaneously offline or online with lightweight WebP art, and fresh community uploads rise to the top as people vote.',
    'Double-tap any meme card to fire an instant upvote combo, drop 🔥 💀 😂 🗿 emoji reactions, save your favorites, tap Share to send a meme straight to a group chat, or open the meme generator to put your own punchline, bold Impact captions, and custom stickers on any classic template. New uploads join the feed after a quick safety check.',
    `Explore the top #DANK memes right below with full captions and alt descriptions, switch effortlessly between Latest and Top leaderboards, copy direct Theater share links for Discord and WhatsApp, or jump straight into Programming, Gaming, and Relatable meme categories and ${ARCADE_GAME_COUNT} retro arcade games.`
  ],
  ['/memes/programming']: [
    'Take a well-earned break from production incidents, pull requests, and endless code reviews with our curated #TECH and programming meme feed. From Friday 4:59 PM production deploys and git blame plot twists to CSS centering struggles, 63 open StackOverflow tabs, light-mode IDE flashbangs, and npm install dependency trees, every post captures real software engineering life.',
    'Double-tap to upvote your favorite developer jokes, save the ones that hit too close to home, or open the meme generator to drop your engineering team’s latest inside joke onto classic Expanding Brain, Calm in the Chaos, IQ Bell Curve, and Double Clone Pointing formats with zero file uploads needed.',
    'Browse the top programming and developer memes right below, download crisp PNGs stamped with www.thememes.net, or share direct Theater links straight into your engineering Slack, Microsoft Teams, and Discord channels with one quick tap on desktop or phone. Fresh developer memes from the community land here as soon as they pass a quick safety check.'
  ],
  ['/memes/gaming']: [
    'Level up your scroll break with the #GAMING meme feed on THE MEMES.net. Celebrate every universal gamer habit—ignoring the main quest for 80 hours of side quests, immediately testing fall damage in every new RPG, reloading after firing a single bullet, leaning 45 degrees closer during a clutch round, and hearing boss-fight Latin choir music right after an autosave icon appears.',
    'Vote head-to-head in the 1v1 King of the Hill Meme Battle Arena, double-tap meme cards to stack 5x overdrive combos on your favorite squad jokes, or open the meme generator to caption a classic template for your clan Discord server in under 20 seconds.',
    'Check out the top gaming and esports memes below, share direct permalinks with your friends and party teammates, and jump straight into 5-table Retro Pinball, Neon Coin Dozer 86, or Neon Meme Match whenever you want to play. New gaming memes from players join this page as soon as they pass a quick safety check.'
  ],
  ['/memes/relatable']: [
    'Scroll the #RELATABLE meme feed for instant "why is this literally me?" comedy—covering 3:47 AM sleep-schedule math, six consecutive morning alarms, checking the fridge for the sixth time hoping new snacks spawned, turning down the car radio to see street signs better, quick 5-minute work meetings that last an hour, and the pure bliss of cancelled weekend plans.',
    'Every card lets you double-tap to upvote, react with emojis, bookmark posts to your personal Saved favorites collection, or tap Share for a direct Theater permalink you can drop straight into group chats on WhatsApp, iMessage, and Discord. Spot a format you want to personalize? Open the meme generator and add your own top and bottom text.',
    'Browse the top relatable memes below, switch cleanly between desktop masonry grid and mobile fullscreen vertical Reels views, explore trending daily caption bounties, or upload your own slice-of-life joke in seconds with zero sign-up hurdles.'
  ],
  ['/memes/wholesome']: [
    'Browse wholesome memes, feel-good internet humor, supportive pet reactions, and uplifting everyday wins on THE MEMES.net. Not every punchline needs cynicism—our Wholesome category celebrates kind friendships, proud moments, goofy golden retrievers, gentle comfort jokes, and celebratory milestones you can safely share in any family group chat or coworker channel.',
    'Every upload passes automated safety checks before reaching the community feed, keeping the Wholesome stream friendly, funny, and easy to enjoy on phone or desktop. Every meme competes purely on real user votes with zero padded counters, so you can double-tap your favourites, drop positive emoji reactions, save classics to your bookmarks, or share instant links with friends.',
    'Want to make your own wholesome meme in seconds? Open the Meme & GIF Maker right from any card or the Create button, pick a template or drop in a photo of your pet, add classic white captions with the small thememes.net badge, and download crisp PNGs or animated GIFs with no account required. You can also post directly to the feed or join Today’s Caption Battle.'
  ],
  ['/memes/christmas']: CHRISTMAS_INTRO,
  ['/games/neon-bingo']: [
    "Step inside the neon-soaked 1986 Electric Bingo Hall with Neon Bingo '86—play directly in your browser on desktop, iPad, and iPhone with zero downloads or deposits. Watch the animated rotary air-blower cage spin and fire glowing balls while DJ Flashman calls out every classic British and 80s comedy bingo rhyme from 1 to 90, including Two Little Ducks Quack Quack 22, Legs Eleven, Heinz Varieties 57, Clickety Click 66, and Two Fat Ladies 88.",
    'Pick your favorite UV ink Neon Dabber pen in Laser Pink, Electric Cyan, Acid Lime, Solar Gold, or UV Violet and stamp numbers across 1, 2, or 4 authentic retro 90-Ball tickets or 75-Ball Vegas 5x5 cards. Stamping manually earns bonus MemeCentz skill rewards, or switch seamlessly to a Page 888 teletext view and preview all 90 funny sound callouts.',
    'Race hilarious hall rivals like Nanna Turbo and Cassette Clive to complete 4 Corners, 1 Line, 2 Lines, or Full House, then smash the pulsing SHOUT BINGO button for stadium cheers and bonus MemeDollarz—just watch out for false calls or the whole crowd boos and pelts your screen with tomatoes.'
  ],
  ['/games/speed-swipe']: [
    'Rate the funniest internet humor at lightning speed with Meme Speed Swipe on THE MEMES.net. Instead of endlessly scrolling passive feeds, step into the neon judge booth where community uploads and curated cult classics flip onto the stage one card at a time for instant rapid-fire verdicts right on phone, tablet, or desktop.',
    'Swipe left to roast Cringe or swipe right to certify pure Dank gold—or use lightning keyboard arrows to chain rapid streak combos that charge your Overdrive Arcade XP multiplier and climb the community ranks. Spot a meme template crying out for a better joke? Launch any card straight into Meme Forge 3.0 to rewrite the top and bottom captions in seconds.',
    'Every swipe also helps surface rising community creators to the top of the Hot feed leaderboard without logins, downloads, or clutter. Open Theater inspection anytime, share direct permalinks straight to your group chats, or switch between Speed Swipe and 14 other Cyber-Arcade games in one tap.'
  ],
  ['/games/meme-battle-arena']: [
    'Enter the neon colosseum in the 1v1 Meme Battle Arena on THE MEMES.net, where two viral challengers square off side-by-side in a ruthless King of the Hill championship. Only one joke survives each round based on live player taste, building an unbeatable title reign while hungry new challengers try to dethrone the reigning champion.',
    'Compare reaction memes, developer jokes, gaming moments, and community uploads head-to-head in clean full-contrast arena cards. Vote for your winner with a single click or keystroke to see instant crowd agreement percentages, rack up undefeated judging streaks, earn Arcade XP toward cosmetic rewards, and trigger arena fanfare sound effects.',
    'Curious who created a champion meme or want to challenge it yourself? Tap any fighter inside the arena to open it in Theater View and see who posted it, grab a direct shareable link for WhatsApp or Discord debates, or make your own challenger in the meme generator.'
  ],
  ['/fake-teams-zoom-call-screen']: [
    'Look completely locked into a high-stakes corporate video meeting in one split second with our realistic fake Teams- and Zoom-style call screen. Designed to pass an immediate over-the-shoulder glance or pull off hilarious office pranks, the simulator displays a crisp multi-participant standup call grid complete with live speaker borders, muted icons, shared screen badges, and rolling closed-caption buzzwords.',
    'Toggle seamlessly between Teams-style and Zoom-style meeting layouts, trigger a hyper-realistic Incoming Boss Call video ringtone alert from the VP of Synergy complete with Decline or busy auto-reply options, or click Fake Tunnel Lag to switch your tile into a convincing Low Bandwidth Reconnecting state while mining secret Stealth XP.',
    'Hit F11 Fullscreen and Hide Bar for a completely edge-to-edge enterprise video call window, or share this exact URL directly with friends and coworkers. Tap keys 1 through 6 anytime to swap into Excel spreadsheets, DevOps Kubernetes terminals, Enterprise AI, Windows Update, or Blue Screen pranks.'
  ],
  ['/fake-hacker-terminal-screen']: [
    'Channel instant elite sysadmin and hacker energy with the Fake Hacker Terminal & Linux DevOps Compiler Screen on THE MEMES.net. Crafted with glowing phosphor green telemetry on deep Ubuntu server dark gray, it streams live Kubernetes pod rebalancing notices, Terraform apply confirmations, Rust release optimization logs, zero-trust cluster checks, and SOC2 handshake diagnostics.',
    'Want to sell the illusion in front of coworkers or friends during a surprise desk check? Every single key you press—or tap on mobile—types realistic new production microservice compilation lines with live CPU and memory bar readouts, turning casual keyboard mashing into high-intensity DevOps release theater while secretly banking Stealth Arcade XP.',
    'Use F11 Fullscreen alongside the Hide Bar toggle for an unmistakable full-monitor SSH terminal display, share this direct URL link with teammates for harmless office pranks, or press number keys 1 to 6 anytime to pivot instantly into Excel-style Q4 sheets, fake video calls, Blue Screen crashes, or Windows Update screens.'
  ],
  ['/fake-ai-workspace-boss-screen']: [
    'Blend effortlessly into the modern corporate workday with our Fake Enterprise AI Copilot Workspace (SynergyGPT v5.4). Featuring a crisp light-mode internal dashboard connected to mock Jira tickets, Confluence wikis, and Executive OKR graphs, it displays confidential Q4 architecture alignment summaries, latency reports, and ROI projections that look right at home on any office laptop.',
    'Click Generate Q4 Executive Deliverable anytime someone walks by your monitor to stream fresh corporate memos—from Kubernetes EBITDA guardrail briefings to polite sprint-delay emails packed with holistic scope calibration and stakeholder synergy phrases—while quietly collecting bonus Stealth Arcade XP in the background.',
    'Switch cleanly to fullscreen with Hide Bar enabled for a completely distraction-free enterprise AI tab on any laptop or desktop screen, share this direct screen link with friends and colleagues for instant office humor, or press number keys 1 through 6 to flip immediately into fake spreadsheets, fake video calls, DevOps Linux terminals, Windows Updates, or Blue Screen crashes.'
  ],
  ['/rules']: [
    'Welcome to the THE MEMES.net House Rules page, written to keep the feed funny, lawful, and welcoming for everyone visiting the arcade. Original jokes, wholesome roasts, relatable work humor, coding memes, gaming clips converted into short GIFs under eight megabytes and ten seconds, and friendly caption battles are always encouraged here.',
    'To protect visitors and comply with online safety laws, certain uploads are removed on sight. Zero tolerance applies to anything exploiting or sexualising minors, which results in immediate removal and permanent account suspension. Nudity, sexually explicit imagery, gore, graphic violence, self-harm encouragement, hate speech, personal phone numbers, home addresses, private photos shared without consent, spam links, and impersonation of staff are also strictly banned.',
    'Automated image and text screening checks every upload and comment before it goes live, and community reports hide borderline posts rapidly for human review. First violations bring a warning and removal, a second strike pauses posting for seven days, and a third strike permanently suspends the account. Please read these rules carefully before publishing.'
  ],
  ['/terms']: [
    'These Terms of Use explain the basic rules for visiting THE MEMES.net, creating and posting memes, posting comments, and playing the retro browser arcade cabinets. By using the site, you confirm that you meet the minimum age required in your region and agree to follow the community House Rules across every upload, caption, username, and comment.',
    'Every arcade cabinet and mini-game on THE MEMES.net runs strictly on pretend currency called MemeDollarz (M$) and MemeCentz (¢). MemeDollarz are purely for fun, cannot be bought with real money, cannot be sold or transferred between users, and can never be cashed out for anything of monetary value under any circumstances.',
    'You stay responsible for the memes and captions you choose to upload and must only post content you created yourself or have clear permission to share. Uploading grants THE MEMES.net permission to re-encode, strip metadata, host, display, and promote it with the thememes.net logo, and posts cannot be edited once published, while moderators may remove posts or suspend accounts when needed for safety or copyright compliance.'
  ],
  ['/privacy']: [
    'This Privacy Policy describes what limited information THE MEMES.net collects when you browse memes, upload images or GIFs, sign in, or play retro games. If you create an account using Magic Link email or supported OAuth sign-in, Supabase Auth stores your account identifier and chosen handle, while first-time interactions may create an anonymous session ID to track votes and prevent abuse.',
    'On your own browser, localStorage remembers sound volume, CRT shader toggles, muted categories, saved bookmarks, and pretend MemeDollarz balances without tracking you across unrelated websites. Uploaded images and GIFs are re-encoded on our server to strip EXIF camera location tags before public storage, while temporary rate-limit checks store one-way hashed IP values briefly to block automated spam.',
    'We use lightweight aggregate page analytics through Vercel Analytics alongside Cloudflare Turnstile bot protection when signing uploads or comments, and we never sell personal data to third parties. Signed-in users can permanently remove their account, memes, comments, and uploaded files anytime via the Delete my account and memes button inside Settings or through the takedown page.'
  ],
  ['/takedown']: [
    'Use the THE MEMES.net Takedown Request page whenever you need an upload removed promptly for copyright infringement, unauthorized reuse of original artwork, doxxing, private contact information exposure, or because an image shows a photo of you shared without permission. Every submission creates a high-priority report directly in our server moderation database.',
    'To help moderators locate and act on the right post immediately, please paste the direct meme link or unique post identifier along with whether the notice involves copyright ownership, a personal photo of yourself, or privacy exposure, plus a brief explanation and an optional contact email if you want confirmation once the review is finished.',
    'Valid notices referencing an existing meme post automatically create an escalated report entry and log the request inside the moderation audit trail so reviewers see it at the top of the queue alongside severe safety flags. For urgent follow-up inquiries or general legal correspondence, you can also check our Contact page.'
  ],
  ['/contact']: [
    'Welcome to the THE MEMES.net Contact and Safety Desk page, which directs visitors to the fastest channel for content removals, privacy questions, bug reports, and site maintenance feedback. Because THE MEMES.net is built as a lightweight community meme platform and browser arcade, automated triage keeps response times fast without unnecessary forms.',
    'If your message is about removing an image, GIF, or comment for copyright reasons, harassment, personal contact details, or a photo of you posted without permission, please submit it directly on our Takedown page as takedown notices write straight into the high-priority moderator queue with tracking IDs.',
    'For owner review, press inquiries, partnership questions, accessibility feedback, or reproducible software bug reports affecting mobile Safari or desktop browsers, please use the same Takedown form (choose "Other") and include a link to the page route or shared meme identifier where the problem appeared. For anything that is not a removal request, you can also email the site owner at contact@thememes.net.'
  ],
  ['/hall-of-fame']: [
    'Every day at 00:00 UTC, TheMemes.net launches a fresh Daily Caption Battle built around a featured template and prompt. Players submit original one-line captions directly from the feed or the Caption Battle arena, and the community votes on the sharpest punchlines throughout the 24-hour window.',
    'Once the daily timer turns over, the highest-voted entry claims the crown and is permanently enshrined in the Hall of Fame archive. Every winning caption, total vote count, battle date, and winning creator handle is stored in Postgres so historic victories remain verifiable and browsable anytime.',
    'Reigning daily champions also receive the glowing 24-hour Caption King card frame across their memes and creator profile modal for the full following UTC day. All submissions pass automated text moderation and duplicate checks so every crown represents genuine community comedy. Dive into the archive to study winning comedy timings, inspect past prompts, or jump straight back into today’s open arena.'
  ],
  ['/year-in-memes']: [
    'Year in Memes brings together the standout community comedy from TheMemes.net across each calendar year, ranked strictly by real community upvotes rather than pre-filled baseline counts. Browse the top trending memes, breakout viral formats, and recurring inside jokes that kept feeds and meme reels laughing across every category from Wholesome to Programming.',
    'Alongside the highest-scoring uploads, the annual retrospective highlights the top Daily Caption Battle champions who claimed the 24-hour crown with sharp one-liners. Every winning caption, battle date, and real vote total comes straight from live Postgres records so New Year recaps reflect genuine player votes across desktop and mobile sessions.',
    'Switch between available years using the year pills at the top of the page, jump straight into any top meme permalink or creator profile, or explore the permanent Caption Battle Hall of Fame archive. Whether you posted a top meme or voted late at night, this page celebrates the year together.'
  ]
};

// T-048: short FAQs for pages already ranking in Google's top 20 (GSC, Dec 2026).
// Shown in the prerendered page and marked up as FAQPage. Answers must match what the page does.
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
  ['/memes/christmas']: CHRISTMAS_FAQ
};

// Legal (T-026): every single prank page says it is a parody and names no affiliation,
// not just the /prank-screens hub.
const PRANK_NON_AFFILIATION =
  'This is a parody screen made by THE MEMES.net for fun. It is not a real system screen, nothing is installed or changed, and THE MEMES.net is not affiliated with, or endorsed by, any operating system, phone or app maker.';
Object.keys(SEO_ROUTE_INTRO_PARAGRAPHS)
  .filter((path) => path.startsWith('/fake-'))
  .forEach((path) => SEO_ROUTE_INTRO_PARAGRAPHS[path].push(PRANK_NON_AFFILIATION));

/** SEO_ROUTES with their introParagraphs attached (for prerender and tests). */
export const SEO_ROUTES_WITH_COPY = SEO_ROUTES.map((r) => ({
  ...r,
  introParagraphs: SEO_ROUTE_INTRO_PARAGRAPHS[r.path] || [],
  faq: SEO_ROUTE_FAQ[r.path] || []
}));
