/* ------------------------------------------------------------------------
 * Products page.
 *
 * To add a project, add an entry to PROJECTS below — the array order is the
 * order on the page. Every field except `name` and `links` is optional.
 *
 *   platforms where it runs, for the filters — any of PLATFORMS below
 *   accent   hex colour for the icon tile, tagline, badge and buttons
 *   status   small pill in the card's top-right corner
 *   featured tints the whole card with the accent colour
 *   links    buttons, in order; the first one is the highlighted button
 *            icon: 'github' | 'chrome' | 'firefox' | 'download' | 'apple' | 'play' (optional)
 * ---------------------------------------------------------------------- */
const PROJECTS = [
  {
    name: 'Science Timeline',
    tagline: 'The history of science on one line you can zoom to a single day',
    description:
      'Discoveries, inventions and Nobel prizes from the seventh millennium BC to this week, on a timeline that zooms continuously from millennia down to days. Vague dates stay vague — "around 300 BC" is a century-wide interval, not an invented 1 January. Wikidata supplies the history, Crossref the current week from twenty leading journals.',
    platforms: ['Web app'],
    tags: ['Open data', 'Canvas', 'TypeScript', 'Wikidata', 'Crossref'],
    icon: '🔭',
    accent: '#4c8dff',
    status: 'Live',
    featured: true,
    links: [
      { label: 'Learn more', url: 'products/science-timeline/' },
      { label: 'Open the timeline', url: 'https://mrwd.github.io/science-timeline/' },
      { label: 'GitHub', url: 'https://github.com/mrWD/science-timeline', icon: 'github' },
    ],
  },
  {
    name: 'Lingary',
    tagline: 'An AI language tutor you talk to, out loud',
    description:
      'Live voice or text conversations with a tutor that works out your CEFR level by talking to you, then builds practice out of the mistakes you actually made — missions, a spaced-repetition deck and five drill modes, in 61 languages. Bring your own key from OpenAI, Google, Groq or Fish Audio and pay the provider directly, or download the models and run the whole loop on the phone with no key and no connection.',
    platforms: ['iOS app', 'Android app'],
    tags: ['React Native', 'Expo', 'TypeScript', 'BYOK', 'On-device AI', 'Offline'],
    icon: '🗣️',
    accent: '#ff8f6b',
    status: 'Beta',
    links: [
      { label: 'Learn more', url: 'products/lingary/' },
      { label: 'TestFlight', url: 'https://testflight.apple.com/join/Bz4qMzPQ' },
      { label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=com.langtutor.app', icon: 'play' },
    ],
  },
  {
    name: 'Languages of the World',
    statsKey: 'langs-db', // matches a key in stats.json
    tagline: '7,992 languages and 13,706 dialects, on one map',
    description:
      'An interactive atlas built on Glottolog, Wikidata, WALS and ASJP: families, speaker counts, endangerment status, and four separate measures of how any two languages relate — family tree, grammar, vocabulary and distance. Search works across 84,000 alternative names in 15 interface languages.',
    platforms: ['Web app'],
    tags: ['Open data', 'Leaflet', 'Vanilla JS', 'Glottolog', 'WALS'],
    icon: '🌍',
    accent: '#5ec8d8',
    status: 'Live',
    featured: true,
    links: [
      { label: 'Learn more', url: 'products/langs-db/' },
      { label: 'Open the atlas', url: 'https://mrwd.github.io/langs-db/' },
      { label: 'GitHub', url: 'https://github.com/mrWD/langs-db', icon: 'github' },
    ],
  },
  {
    name: 'FilmTable',
    tagline: 'A TV Time replacement that lives in your browser',
    description:
      'Track the shows and movies you watch, without an account. Your library stays in local storage, backups are plain JSON files you own, and it installs as a PWA on Android and iPhone.',
    platforms: ['Web app', 'iOS app'],
    tags: ['PWA', 'iOS', 'Local-first', 'React', 'TypeScript', 'MIT'],
    icon: '🎬',
    accent: '#f2789f',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/film-table/' },
      { label: 'Open app', url: 'https://film-table.vercel.app' },
      { label: 'iOS beta', url: 'https://testflight.apple.com/join/QvqtTn6U', icon: 'apple' },
      { label: 'GitHub', url: 'https://github.com/mrWD/film-table', icon: 'github' },
    ],
  },
  {
    name: 'GamesTable',
    tagline: 'Games you play — or would rather watch as a longplay',
    description:
      'Seven statuses across play and watch tracks, a searchable library backed by RAWG and Steam data, and recommendations scored on your platforms, genres and Metacritic. No accounts, works offline.',
    platforms: ['Web app', 'iOS app'],
    tags: ['PWA', 'iOS', 'Local-first', 'React', 'TypeScript', 'MIT'],
    icon: '🎮',
    accent: '#7c9cff',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/games-table/' },
      { label: 'Open app', url: 'https://games-table-bay.vercel.app' },
      { label: 'App Store', url: 'https://apps.apple.com/app/gamestable/id6806613778', icon: 'apple' },
      { label: 'GitHub', url: 'https://github.com/mrWD/games-table', icon: 'github' },
    ],
  },
  {
    name: 'BooksTable',
    tagline: 'The books you’re reading, tracked page by page',
    description:
      'One tap logs a sitting, and the app tells you how many pages and hours are left. Progress, a wish list and a finished shelf, with recommendations built on the device from the authors and subjects you actually read. Open Library needs no key, so there is no server at all.',
    platforms: ['Web app', 'iOS app'],
    tags: ['PWA', 'iOS', 'Local-first', 'React', 'TypeScript', 'MIT'],
    icon: '📚',
    accent: '#e2a13c',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/books-table/' },
      { label: 'Open app', url: 'https://books-table-six.vercel.app' },
      { label: 'App Store', url: 'https://apps.apple.com/app/bookstable/id6806613998', icon: 'apple' },
      { label: 'GitHub', url: 'https://github.com/mrWD/books-table', icon: 'github' },
    ],
  },
  {
    name: 'InvestTable',
    tagline: 'What monthly deposits actually grow into',
    description:
      'A compound-growth table ported from the spreadsheet it replaces: what you pay in every month, what it earns, and the balance for every month of up to thirty years. The return can be quoted per month, quarter or year and converts by compounding, not division. Your figures never leave the device, and it reads in twenty languages.',
    platforms: ['iOS app'],
    tags: ['PWA', 'Local-first', 'React', 'TypeScript', '20 languages', 'MIT'],
    icon: '📈',
    accent: '#22c55e',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/invest-table/' },
      { label: 'App Store', url: 'https://apps.apple.com/app/investtable/id6806642629', icon: 'apple' },
    ],
  },
  {
    name: 'GoalsTable',
    tagline: 'A year of goals, and the hour a day you spend on them',
    description:
      'A yearly goals tracker ported from the spreadsheet it replaces: twelve months of focus, a ring showing how much of the year is behind you, and the three daily hours — professional, languages, everything else — that move it. Seven years of made-up sample goals come with it, searchable across every year at once. Your goals never leave the device.',
    platforms: ['iOS app'],
    tags: ['Capacitor', 'Local-first', 'React', 'TypeScript', '20 languages', 'Offline'],
    icon: '🎯',
    accent: '#3d70f7',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/goals-table/' },
      { label: 'App Store', url: 'https://apps.apple.com/app/goalstable/id6806621740', icon: 'apple' },
    ],
  },
  {
    name: 'IT Skills',
    tagline: 'A study plan that starts from what you already know',
    description:
      'Thirty-seven courses for engineers, one technology each — from Python, PostgreSQL and FastAPI to Nginx, Kubernetes, System Design, machine learning and game development — hung on a graph of 338 skills. Say what you know and pick one of nineteen goals: it credits the rest, orders the courses by what depends on what, leaves only the gap and says when you will be done. JavaScript, SQL and real Python with pandas and scikit-learn run on the device. In English, Russian and German, with an optional account that syncs your progress between devices.',
    platforms: ['Web app', 'iOS app', 'Android app'],
    tags: ['React Native', 'Expo', 'TypeScript', 'Offline-first', 'Sync', '3 languages'],
    icon: '🧭',
    accent: '#7f8fff',
    status: 'Beta',
    links: [
      { label: 'Learn more', url: 'products/it-skills/' },
      { label: 'Open app', url: 'it-skills/' },
      { label: 'iOS beta', url: 'https://testflight.apple.com/join/bm55aegA', icon: 'apple' },
      { label: 'Android beta', url: 'https://play.google.com/apps/testing/com.mrwd.itskills', icon: 'play' },
    ],
  },
  {
    name: 'SpesaPlan',
    tagline: 'A week of food, planned to your budget',
    description:
      "A grocery planner for Italy: set the weekly budget, who is eating and the shops you can reach, and it plans the meals, splits the shopping between those shops so the basket costs least, and keeps the pantry. Prices come from wherever they are real — till receipts read on the phone, shared by shoppers at the same shop, the chains' own websites where they allow it, and the Ministry's monthly survey — and the rest is labelled an estimate.",
    platforms: ['iOS app'],
    tags: ['React Native', 'Expo', 'TypeScript', 'Local-first', '4 languages', 'Italy'],
    icon: '🛒',
    accent: '#4cc38a',
    status: 'Beta',
    links: [
      { label: 'Learn more', url: 'products/spesaplan/' },
      { label: 'Join the TestFlight beta', url: 'https://testflight.apple.com/join/84BExTNK' },
    ],
  },
  {
    name: 'Travel Planner',
    tagline: 'A trip planned around the places you saved',
    description:
      'Say where, for how many days, what you like and how you get around, and it plans the trip day by day — a map, the time at each stop, the way between them — around the places you saved on Instagram, TikTok and YouTube, read from your own data export. Where and when is computed, not generated: a language model only writes the descriptions, and only with your own key.',
    platforms: ['iOS app'],
    tags: ['React Native', 'Expo', 'TypeScript', 'Local-first', 'OpenStreetMap', 'Russian and English'],
    icon: '📍',
    accent: '#f5a524',
    status: 'Beta',
    links: [
      { label: 'Learn more', url: 'products/travel-planner/' },
      { label: 'Join the TestFlight beta', url: 'https://testflight.apple.com/join/cTAFaGQj' },
    ],
  },
  {
    name: 'Daylight Health Coach',
    tagline: 'Three decisions a day from your own health data',
    description:
      'A personal health and training advisor for iPhone and Apple Watch. It reads Apple Health and a strength log you can type in, compares everything with your own four-week baseline, and answers one question: train hard, go easy or rest, and why. Rules decide and two safety engines keep it from ever diagnosing or recommending a weight; the on-device model only rephrases. No account, no servers.',
    platforms: ['iOS app'],
    tags: ['SwiftUI', 'HealthKit', 'Apple Watch', 'Local-first', 'On-device AI', '4 languages'],
    icon: '🌅',
    accent: '#ff9a5c',
    status: 'Beta',
    links: [
      { label: 'Learn more', url: 'products/daylight/' },
    ],
  },
  {
    name: 'Agent Editor',
    statsKey: 'agent-editor', // matches a key in stats.json
    tagline: 'The whole way from a task to a deploy, in one window',
    description:
      'An issue becomes a task, and Claude Code, Codex or Gemini works on it in its own copy of the code. The plan, the code, the changes, the tests, previews for web, mobile, API, database, emails and infrastructure, the pull request and its pipeline are all next to it. Runs on your computer with your own agent accounts. A work in progress, built from source.',
    platforms: ['Desktop app'],
    tags: ['macOS', 'Rust', 'Tauri', 'Solid', 'Local-first'],
    icon: '🤖',
    accent: '#f0a83c',
    status: 'WIP',
    links: [
      { label: 'Learn more', url: 'products/agent-editor/' },
      { label: 'GitHub', url: 'https://github.com/mrWD/agent-editor', icon: 'github' },
    ],
  },
  {
    name: 'AI Job Search',
    statsKey: 'ai-job-search', // matches a key in stats.json
    tagline: 'A job hunt that runs while you do something else',
    description:
      'Reads your CV, walks company career pages, ATS platforms and job boards, and scores every posting against you with a reason — then says what to change in the CV for that particular role and generates a tailored one. Runs on your own computer; the thinking is done by Claude Code, Cursor, or a local model through Ollama, so with a local model nothing leaves the machine.',
    platforms: ['Desktop app'],
    tags: ['macOS', 'Windows', 'Linux', 'Python', 'Local-first', 'MIT'],
    icon: '🎯',
    accent: '#6aa9ff',
    status: 'Open source',
    links: [
      { label: 'Learn more', url: 'products/ai-job-search/' },
      { label: 'Download', url: 'https://github.com/mrWD/ai-job-search/releases/latest' },
      { label: 'GitHub', url: 'https://github.com/mrWD/ai-job-search', icon: 'github' },
    ],
  },
  {
    name: 'AI Screen Translator',
    statsKey: 'ai-screen-translator', // matches a key in stats.json
    tagline: 'Hold a key, read your screen in your language',
    description:
      'A menu-bar app for macOS, Windows and Linux. Hold the hotkey to overlay a translation on top of whatever is on screen, release to go back. 25 languages, offline and private by default — built for gamers learning a language.',
    platforms: ['Desktop app'],
    tags: ['macOS', 'Windows', 'Linux', 'Python', 'OCR', 'MIT'],
    icon: '🔤',
    accent: '#67e8c3',
    status: 'Open source',
    links: [
      { label: 'Learn more', url: 'products/ai-screen-translator/' },
      { label: 'GitHub', url: 'https://github.com/mrWD/ai-screen-translator', icon: 'github' },
    ],
  },
  {
    name: 'Disk Cleaner',
    tagline: 'Free up space on a Mac without losing anything',
    description:
      'Finds what takes up space and can go: build folders in your git projects, Xcode data and simulators, Android images, Docker, AI models, package caches, old installers in Downloads. Every item says what it is and why it’s safe to remove, anything running is locked, and before anything is deleted you see the exact commands.',
    platforms: ['Desktop app'],
    tags: ['macOS', 'Go', 'Fyne', 'Local-first'],
    icon: '🧹',
    accent: '#2fb8aa',
    status: 'Free',
    links: [
      { label: 'Download', url: 'https://github.com/mrWD/disk-cleaner/releases/latest/download/Disk-Cleaner.dmg', icon: 'download' },
      { label: 'Learn more', url: 'products/disk-cleaner/' },
      { label: 'GitHub', url: 'https://github.com/mrWD/disk-cleaner', icon: 'github' },
    ],
  },
  {
    name: 'AI Prompt Suggester',
    statsKey: 'ai-prompt-suggester', // matches a key in stats.json
    tagline: 'Better prompts, suggested where you already chat',
    description:
      'A lightbulb button inside 10+ AI chats — Claude, ChatGPT, Gemini, Perplexity, Copilot, Le Chat, Grok, DeepSeek, Qwen and LMArena — that rewrites what you typed into a sharper prompt, with examples.',
    platforms: ['Extension'],
    tags: ['Chrome', 'Firefox', 'Open source'],
    icon: '💡',
    accent: '#ffc46b',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/ai-prompt-suggester/' },
      {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/ai-prompt-suggester/ffacabgddhepblahneohlpgmepogoohl',
        icon: 'chrome',
      },
      {
        label: 'Firefox',
        url: 'https://addons.mozilla.org/en-US/firefox/addon/ai-prompt-suggester/',
        icon: 'firefox',
      },
      { label: 'GitHub', url: 'https://github.com/mrWD/ai-prompt-suggester-extension', icon: 'github' },
    ],
  },
  {
    name: 'Double Subtitles',
    statsKey: 'double-subtitles', // matches a key in stats.json
    tagline: 'Two subtitle tracks at once, for language learners',
    description:
      'Shows your native and target language subtitles side by side on Netflix, Prime Video and Disney+. Styling and position are adjustable, and words you save go straight to Anki or Quizlet. No data collected.',
    platforms: ['Extension'],
    tags: ['Chrome', 'Netflix', 'Prime Video', 'Disney+', 'Anki'],
    icon: '📺',
    accent: '#a78bfa',
    status: 'Live',
    links: [
      { label: 'Learn more', url: 'products/double-subtitles/' },
      {
        label: 'Chrome',
        url: 'https://chromewebstore.google.com/detail/cpnlpffdpcpoabpahdgfnecgngapjibn',
        icon: 'chrome',
      },
      { label: 'GitHub', url: 'https://github.com/mrWD/double-subtitles', icon: 'github' },
    ],
  },
];

const ICONS = {
  arrow: '<path d="M5 12h13M13 6l6 6-6 6"/>',
  github:
    '<path class="solid" d="M12 1.7a10.3 10.3 0 0 0-3.26 20.07c.52.1.7-.22.7-.5v-1.9c-2.86.62-3.47-1.2-3.47-1.2-.47-1.2-1.15-1.52-1.15-1.52-.94-.64.07-.63.07-.63 1.04.07 1.58 1.07 1.58 1.07.92 1.58 2.42 1.13 3.01.86.1-.67.36-1.13.65-1.39-2.28-.26-4.68-1.14-4.68-5.08 0-1.12.4-2.04 1.06-2.76-.11-.26-.46-1.3.1-2.72 0 0 .86-.28 2.83 1.05a9.8 9.8 0 0 1 5.16 0c1.97-1.33 2.83-1.05 2.83-1.05.56 1.42.21 2.46.1 2.72.66.72 1.06 1.64 1.06 2.76 0 3.95-2.4 4.82-4.7 5.07.37.32.7.94.7 1.9v2.82c0 .28.18.6.71.5A10.3 10.3 0 0 0 12 1.7Z"/>',
  chrome:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/><path d="M21 8.2H12M8.6 13.7 4.1 6M15.4 13.7l-4.5 7.8"/>',
  firefox: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 2 4.5 4.4 4.5 7.2 0 2.6-2 4.5-4.5 4.5S7.5 12.8 7.5 10"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>',
  play: '<path d="M6.5 4.6v14.8a.9.9 0 0 0 1.36.77l12.3-7.4a.9.9 0 0 0 0-1.54L7.86 3.83a.9.9 0 0 0-1.36.77Z"/>',
  apple:
    '<path class="solid" d="M16.4 12.7c0-2.2 1.8-3.3 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.8.8-3.6 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.6.7 2.8.7 1.2 0 1.9-1 2.6-2 .8-1.2 1.2-2.3 1.2-2.4 0 0-2.2-.9-2.2-3.5ZM14.2 6.3c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 2-.5 2.6-1.2Z"/>',
};

const $ = (sel) => document.querySelector(sel);

/* ------------------------------------------------------------------ stats */

/* stats.json is refreshed once a day by .github/workflows/stats.yml. A count
 * only earns a place on the card once it's big enough to mean something —
 * "9 users" says less than saying nothing. */
const USERS_THRESHOLD = 50;

/* The metrics measure different things and must not be compared, so the
 * tooltip spells out what the number on the badge actually is. */
const METRIC_TITLES = {
  users: 'active installs reported by the stores',
  downloads: 'downloads of the released files',
  visits: 'visits counted by the app itself',
  clicks: "clicks on this site's own buttons",
};

let STATS = {};

function formatUsers(n) {
  // Below a thousand there is nothing to shorten, and abbreviating anyway would
  // render every number these products actually have as 0.1k.
  if (n < 1000) return String(n);
  // One decimal below 10, none above: 1.2k, 10k, 1.5M. 9999 lands on 10k.
  const scale = (value, suffix) =>
    `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10}${suffix}`;
  return n >= 1_000_000 ? scale(n / 1_000_000, 'M') : scale(n / 1000, 'k');
}

/** A project's number and what it measures, or null if absent or too small. */
function usersFor(project) {
  const entry = project.statsKey && STATS[project.statsKey];
  if (!entry || typeof entry.count !== 'number' || entry.count < USERS_THRESHOLD) return null;
  return { count: entry.count, metric: entry.metric || 'users' };
}

async function loadStats() {
  try {
    const res = await fetch('stats.json', { cache: 'no-cache' });
    if (!res.ok) return;
    STATS = (await res.json()).products || {};
    if (Object.keys(STATS).length) renderGrid(); // repaint with the badges
  } catch {
    /* No stats, no badges. The page is complete without them. */
  }
}

/** Deterministic accent for a project that doesn't name one. */
function accentFor(project) {
  if (project.accent) return project.accent;

  let hash = 0;
  for (const ch of project.name) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${hash} 72% 68%)`;
}

/* -------------------------------------------------------------- rendering */

/* The filters, in this order; one shows once a project runs there. A project on
 * several platforms (a web app with an iOS beta) shows under each of them. */
const PLATFORMS = ['Web app', 'iOS app', 'Android app', 'Desktop app', 'Extension'];

const state = { platform: 'All', query: '' };

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function buildCard(project) {
  const node = $('#card-template').content.firstElementChild.cloneNode(true);
  node.style.setProperty('--card-accent', accentFor(project));
  if (project.featured) node.classList.add('featured');

  node.querySelector('.card-icon').textContent = project.icon || '◆';
  node.querySelector('.card-title').textContent = project.name;

  const badge = node.querySelector('.badge');
  if (project.status) {
    badge.textContent = project.status;
    badge.hidden = false;
  }

  const usage = usersFor(project);
  if (usage) {
    const pill = document.createElement('span');
    pill.className = 'badge users';
    pill.textContent = `${formatUsers(usage.count)} ${usage.metric}`;
    pill.title = `${usage.count.toLocaleString('en-US')} ${METRIC_TITLES[usage.metric] || usage.metric}`;
    badge.after(pill);
  }

  const tagline = node.querySelector('.card-tagline');
  tagline.textContent = project.tagline || '';
  tagline.hidden = !project.tagline;

  const desc = node.querySelector('.card-desc');
  desc.textContent = project.description || '';
  desc.hidden = !project.description;

  const tags = node.querySelector('.tags');
  for (const tag of project.tags || []) {
    const li = document.createElement('li');
    li.textContent = tag;
    tags.append(li);
  }

  const links = node.querySelector('.card-links');
  (project.links || []).forEach((link, index) => {
    const primary = index === 0; // links are listed in priority order
    const a = document.createElement('a');
    a.className = `btn${primary ? ' primary' : ''}`;
    a.href = link.url;
    if (/^https?:/.test(link.url)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.innerHTML = `${link.icon ? icon(link.icon) : ''}<span></span>${primary ? icon('arrow') : ''}`;
    a.querySelector('span').textContent = link.label;
    a.setAttribute('aria-label', `${link.label} — ${project.name}`);
    links.append(a);
  });

  return node;
}

function matchesFilter(project) {
  if (state.platform !== 'All' && !(project.platforms || []).includes(state.platform)) return false;
  if (!state.query) return true;

  const haystack = [project.name, project.tagline, project.description, ...(project.platforms || []), ...(project.tags || [])]
    .join(' ')
    .toLowerCase();
  return state.query.split(/\s+/).every((word) => haystack.includes(word));
}

function renderFilters() {
  const present = new Set(PROJECTS.flatMap((p) => p.platforms || []));
  const filters = ['All', ...PLATFORMS.filter((p) => present.has(p))];
  const box = $('#filters');
  box.replaceChildren();

  for (const platform of filters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.textContent = platform;
    btn.setAttribute('aria-pressed', String(platform === state.platform));
    btn.addEventListener('click', () => {
      state.platform = platform;
      renderFilters();
      renderGrid();
    });
    box.append(btn);
  }
}

function renderGrid() {
  const grid = $('#grid');
  const visible = PROJECTS.filter(matchesFilter);

  grid.replaceChildren(...visible.map(buildCard));
  $('#empty').hidden = visible.length > 0;
  const total = `${PROJECTS.length} project${PROJECTS.length === 1 ? '' : 's'}`;
  $('#status').textContent = visible.length === PROJECTS.length ? total : `${visible.length} of ${total}`;
}

/* ---------------------------------------------------------------- startup */

function initTheme() {
  const saved = localStorage.getItem('products-page:theme');
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  document.documentElement.dataset.theme = saved || (prefersLight ? 'light' : 'dark');

  $('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('products-page:theme', next);
  });
}

function initSearch() {
  const input = $('#search');
  let timer;

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.query = input.value.trim().toLowerCase();
      renderGrid();
    }, 120);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
    if (e.key === 'Escape' && document.activeElement === input) {
      input.value = '';
      state.query = '';
      renderGrid();
      input.blur();
    }
  });
}

initTheme();
initSearch();
renderFilters();
renderGrid();
loadStats(); // fills in the user badges once the numbers arrive
