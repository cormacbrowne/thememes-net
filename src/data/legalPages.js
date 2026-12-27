// Phase 33 task 33.11: legal, safety, takedown, and contact pages.
// Owner signed these off for publication on 16 Nov 2026 (draft labels removed).

export const LEGAL_LAST_UPDATED = 'Last updated 26 December 2026';

export const LEGAL_PAGES = {
  '/rules': {
    path: '/rules',
    navLabel: '📜 House Rules',
    badge: LEGAL_LAST_UPDATED,
    title: 'House Rules — Keep It Funny, Keep It Legal | THE MEMES.net',
    h1: 'THE MEMES.net House Rules',
    subtitle: 'Short, honest, and easy to follow so the arcade stays open for everyone.',
    sections: [
      {
        heading: '✅ What Is Welcome Here',
        bullets: [
          'Original jokes, wholesome roasts, coding & gaming memes, GIFs, and sharp Daily Caption Battle entries.',
          'Public-domain reaction formats and commentary that punch up or poke fun at everyday life.',
          'Friendly banter in comments that stays playful instead of personal.',
          'Anyone can browse. You must be 16 or over to make an account or post, and 18 or over for the Vegas Room. Everything posted is kept teen-safe.'
        ]
      },
      {
        heading: '🚫 What Gets Removed On Sight',
        bullets: [
          'Zero tolerance: anything exploiting or sexualising minors (reported and permanently banned immediately).',
          'No nudity, sexually explicit imagery, gore, self-harm, or graphic real-world violence.',
          'No hate speech, slurs, harassment, doxxing, private phone numbers, home addresses, or emails.',
          'No spam links, phishing domains, impersonating @TheMemesHQ or moderators, or content you have no right to share.'
        ]
      },
      {
        heading: '⚖️ How Strikes Work',
        bullets: [
          'Every image, GIF, caption, and comment is screened automatically and queued for moderators if borderline.',
          '3 reports from distinct accounts (or 1 severe safety report) hides a post immediately until reviewed.',
          'Strike 1 = warning and post removal. Strike 2 = temporary 7-day posting pause. Strike 3 = permanent suspension.'
        ]
      },
      {
        heading: '⚔️ Daily Caption Battle Rules',
        bullets: [
          'Run by THE MEMES.net (Cormac). Free to enter: no purchase, no payment, ever.',
          'Who can enter: anyone with a player session (16 or over to make an account). One caption per person per battle; you can edit it until the battle closes, which resets its votes.',
          'Each battle opens at 09:00 UK time and closes at 09:00 UK time the next day. Captions must follow the House Rules and may be removed by moderators.',
          'How the winner is picked: the caption with the most Funny votes wins. A tie, including a day with no votes, goes to the House Judge’s pick, drawn at random from people’s captions 3 hours before close; if that does not settle it, the earliest entry wins.',
          'House captions (marked House) are just for fun: they never count towards the top 3 and can’t win.',
          'Site staff, including the owner’s own player account, can enter and win like anyone else, under the same rules.',
          'Prizes: 1st gets the Battle Champion badge, the Caption King frame for a day and 50 M$; 2nd 25 M$ and 3rd 15 M$ with a Podium badge. MemeDollarz are free play-money with no cash value. They can’t be bought, swapped, transferred or cashed out.',
          'Questions or complaints about a result: email contact@thememes.net within 7 days and we will reply.'
        ]
      }
    ]
  },
  '/terms': {
    path: '/terms',
    navLabel: '⚖️ Terms',
    badge: LEGAL_LAST_UPDATED,
    title: 'Terms of Use | THE MEMES.net',
    h1: 'Terms of Use',
    subtitle: 'Plain-English rules for browsing, creating memes, and playing arcade cabinets.',
    sections: [
      {
        heading: '1. Using THE MEMES.net',
        bullets: [
          'By using THE MEMES.net you agree to these terms and the House Rules. You must be 16 or over to make an account or post (see section 5).',
          'All arcade cabinets run on pretend currency (MemeDollarz M$ and MemeCentz ¢) that is 100% free, just for fun, and cannot be bought, sold, or cashed out.'
        ]
      },
      {
        heading: '2. Your Uploads & Rights',
        bullets: [
          'You keep ownership of what you post, and you remain responsible for it. Only upload images, GIFs or videos you created or have permission to share.',
          'By posting a meme you grant THE MEMES.net a non-exclusive, worldwide, royalty-free licence to host, re-encode, display and promote it, and to add the thememes.net name and logo to copies of it.',
          'This includes showing your meme on other websites through our embed code and link previews, always with your @handle, a link back to THE MEMES.net and a Report link. If your meme is removed here, those embeds stop showing it.',
          'Memes are made to be shared. By posting, you agree that THE MEMES.net and its visitors may share, download and repost your meme on other websites, apps and social media, with the thememes.net logo and link left on. Your @handle is shown with it on this site; your real name never is.',
          'Once a meme is posted it cannot be edited. You can ask us to remove it at any time through /takedown or /contact, and we will take it off THE MEMES.net. Copies that people have already shared elsewhere are outside our control.',
          'We may remove or hide any upload, comment, or account at any time to enforce safety, copyright, or UK Online Safety obligations.'
        ]
      },
      {
        heading: '3. AI-Generated Images',
        bullets: [
          'Some images on THE MEMES.net, including meme templates and Daily Caption Battle images, are made with AI tools.'
        ]
      },
      {
        heading: '4. Takedowns & Disputes',
        bullets: [
          'Believe something infringes your copyright or invades your privacy? Submit a high-priority notice on /takedown or see /contact for other questions.'
        ]
      }
    ]
  },
  '/privacy': {
    path: '/privacy',
    navLabel: '🔐 Privacy',
    badge: LEGAL_LAST_UPDATED,
    title: 'Privacy Policy | THE MEMES.net',
    h1: 'Privacy Policy & Data Controls',
    subtitle: 'What we store, why we store it, and how to delete everything in one place.',
    sections: [
      {
        heading: '👤 Who Runs This Site',
        bullets: [
          'THE MEMES.net (thememes.net) is run by Cormac Browne, an individual based in the UK, who is the data controller for the personal data described on this page.',
          'Contact for anything about your data: contact@thememes.net.'
        ]
      },
      {
        heading: '📦 What We Store',
        bullets: [
          'Account data: if you sign in with an email and password, Magic Link or OAuth (such as Google), Supabase stores your email/provider ID and chosen handle, and a scrambled (hashed) copy of any password you set. If you ask for a password reset, we use your email address to send the link. First-time commenters/voters may use an anonymous Supabase session ID.',
          'Staying signed in: your browser keeps a login token in localStorage, or in IndexedDB (another kind of browser storage) if localStorage is full. It keeps you signed in between visits and is not used for ads or tracking. It is removed when you sign out or clear your browser data.',
          'Browser localStorage: saves pretend MemeDollarz balances, game scores, progress and cars you build in game garages (e.g. Neon Dyno Duel; car share links contain only the car’s name, plate, shape and stats, and we don’t store them or log who opens them), sound, display and layout settings, muted categories, and bookmarked memes, the Daily Caption Battle captions you voted Funny on (last 5 battles, so we can show how your pick did) on your device. Age checks (16+ for accounts and uploads, 18+ for the Vegas Room) save only your yes/no answer and the time on this device, never your age or date of birth. When you first upload a picture or video, your 16+ answer and the time are also saved on your account, so we can show we checked; the 18+ answer stays on your device.',
          'Christmas and New Year e-cards: we do not save the To, From, message or sticker choices on our servers. They are packed into the card link itself, so anyone you share the link with can read them, and our server reads them only to build the link preview and check the words against the House Rules.',
          'Local-only tools (Time Capsule): photos and captions are processed in your browser and never uploaded or stored by us.',
          'Motion sensors (Forehead Flash): only after you tap Tilt, the game reads your device’s tilt to score cards. This happens on your device only; the readings are never stored or sent to us or anyone else.',
          'Abuse & rate-limit logs: uploads and reports record hashed IPs briefly for spam prevention and strip EXIF/GPS metadata from every uploaded image/GIF.',
          'AI caption and card writer: your picks and the picture description go through our server to OpenAI to write the text. Names are not sent. Your account ID and a scrambled IP count your monthly uses.',
          'Automated safety checks: every uploaded image/GIF and the text of titles, captions, comments and usernames is sent to the OpenAI moderation service to be checked against the House Rules before it can appear. We do not send your email address or account details with it.',
          'Known child abuse image checks: public images delivered through Cloudflare may be compared with lists of fingerprints (hashes) of known child sexual abuse material. If there is a match, Cloudflare may block the image, tell us, and report it to the National Center for Missing & Exploited Children (NCMEC) in the USA. This does not replace our own checks or our report to the National Crime Agency.'
        ]
      },
      {
        heading: '📊 Analytics & Anti-Bot Protection',
        bullets: [
          'No cookies and no cross-site tracking: we do not use advertising trackers, session recordings or fingerprinting, and we do not sell your personal information.',
          'Our own usage stats (Pulse): we count things like page views, memes made, shares, votes, game plays and caption-battle entries, without cookies. Each event is stored with the page, device type, the website or link tag that brought you here, a random ID for that page load and a visitor code that changes every day. Some events include the ID of the meme or battle entry involved. We do not store your name, email or account ID with these events, but a meme or entry ID could link an event to the account that posted it, so we treat this data as personal data. Your IP address is never stored (it is only used, scrambled with a key that changes every day, to tell today’s visits apart). Detailed events are deleted after 30 days. After that we keep daily totals by event and page. A page address can include a public meme ID or username, so these totals can still relate to a public profile.',
          'Return-visit markers: unless stats are switched off, your browser keeps two small markers so we can count new and returning visits and improve the site. tm_pulse_seen (localStorage) holds "1" until you clear your browser data. tm_return_tracked (sessionStorage) holds "1" or "first" and normally clears when you close the tab. They contain no ID or personal details and their contents are not sent to us; we receive only a yes/no for whether this is a return visit. Switching stats off stops us reading or updating them, and you can remove them by clearing your browser data.',
          'Umami Analytics: we also use Umami Cloud (umami.is), a privacy-friendly analytics service. It counts page views and a few anonymous events (meme made, battle entry, Guess the Meme played, game or prank started, share clicked) without cookies. We remove meme, battle and profile IDs, usernames, page titles and link details before anything is sent to Umami. If another website sent you here, Umami receives only that website’s address. Umami does not store IP addresses. See umami.is/privacy.',
          'Vercel Web Analytics and Speed Insights: aggregate page-view totals and page-speed measurements from our host, again without cookies.',
          'Share links: when you share a meme, the link includes "?ref=share" and the meme’s ID, so we can count visits that came from a share. It does not say who shared it.',
          'How to switch it off: toggle "Usage stats" off in Settings (⚙️), or enable Global Privacy Control (GPC) / Do-Not-Track in your browser. Pulse and Umami stop straight away. Vercel’s aggregate stats are not controlled by this switch.',
          'Bot protection: we may use Cloudflare Turnstile on upload and comment checks to stop automated bots.'
        ]
      },
      {
        heading: '🗑️ How To Delete Your Data',
        bullets: [
          'Signed-in users can permanently delete their account, memes, comments, votes, reactions, and storage files from Settings (⚙️ -> "Delete my account and memes").',
          'You can also clear device-local storage anytime via your browser settings or submit a privacy removal request at /takedown.',
          'Questions about your data, or a request to see, correct or delete it: email contact@thememes.net or use /takedown.'
        ]
      },
      {
        heading: '⚖️ Why We Use It & Your Rights',
        bullets: [
          'Why we are allowed to use it: account data, your posts and comments are used to run the service you signed up for. Safety checks, moderation, reports to the National Crime Agency and the records we must keep are needed to meet our legal duties under the Online Safety Act. Cloudflare’s check for known child abuse images, and any report it makes to NCMEC, is in our and the public’s legitimate interests in finding and stopping child sexual abuse. Abuse and rate-limit logs, bot protection and usage stats are used in our legitimate interests in keeping the site safe and free of spam and in running and improving it; you can switch usage stats off at any time.',
          'Who helps us run it: Supabase (accounts, database and file storage), Vercel (hosting and aggregate stats), OpenAI (safety checks and AI-written text), Umami (usage stats) and Cloudflare (storing and delivering public meme images, bot protection, and forwarding email sent to contact@thememes.net). They process data to provide their service to us, except where they must or may act for other reasons, such as Cloudflare reporting a matched child abuse image to NCMEC in the USA, which may share it with police in other countries. That report is made because stopping child sexual abuse is an important public interest. Some of these companies may also process data outside the UK, for example in the USA; where they do, we rely on the safeguards UK law allows, such as UK adequacy regulations or the UK International Data Transfer Addendum.',
          'How long we keep it: account data, posts and comments until you delete them or your account; detailed usage events for 30 days; safety and incident records for as long as needed to meet our legal duties (at least 1 year for reports to the authorities).',
          'Your rights under UK data protection law: you can ask to see the personal data we hold about you, have it corrected or deleted, restrict or object to how we use it, and get a copy to take elsewhere. Email contact@thememes.net. Some rights have limits; for example, we may need to keep safety records that the law requires.',
          'If you are unhappy with how we handle your data, please tell us first. You also have the right to complain to the Information Commissioner’s Office (ICO), the UK data protection regulator: ico.org.uk/make-a-complaint.'
        ]
      }
    ]
  },
  '/takedown': {
    path: '/takedown',
    navLabel: '🚩 Takedown',
    badge: LEGAL_LAST_UPDATED,
    title: 'Copyright & Privacy Takedown Request | THE MEMES.net',
    h1: 'Copyright & "Picture of Me" Takedown',
    subtitle: 'Creates an immediate high-priority review item for moderators.',
    sections: [
      {
        heading: '⚡ When To Use This Form',
        bullets: [
          'Copyright / DMCA notices for artwork, photos, or templates posted without permission.',
          '"This is a picture of me" or personal-information removal requests.'
        ]
      }
    ]
  },
  '/contact': {
    path: '/contact',
    navLabel: '✉️ Contact',
    badge: LEGAL_LAST_UPDATED,
    title: 'Contact THE MEMES.net | THE MEMES.net',
    h1: 'Contact & Safety Desk',
    subtitle: 'Where to reach the site maintainer for safety, press, or legal inquiries.',
    sections: [
      {
        heading: '📬 Reaching The Owner',
        bullets: [
          'Safety, copyright, or privacy removals: submit directly on /takedown so your request logs straight into the moderation queue with priority 95.',
          'Email: contact@thememes.net reaches the site owner for anything else (press, partnerships, privacy questions, legal letters). Removal requests are faster on /takedown, because the form goes straight into the moderation queue.',
          'For bug reports or feature ideas, use the same form and include the meme URL (/m/...) or route path where you noticed the issue.'
        ]
      }
    ]
  }
};

export const LEGAL_ROUTE_PATHS = Object.keys(LEGAL_PAGES);
