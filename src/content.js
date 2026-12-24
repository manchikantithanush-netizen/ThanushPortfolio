// Everything you'd want to edit lives here.
//
// Media: each `media` entry takes { src, type, alt, label }.
//   - Put files in /public/media/ and set src: './media/synthese-home.png'
//   - type: 'image' or 'video' (videos autoplay muted on loop)
//   - With no src, a placeholder box shows `label` instead.
// Links: entries with href '#' are hidden.

export const EMAIL = 'thanush.manchikanti@gmail.com';

export const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/manchikantithanush-netizen' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/thanushmanchikanti' },
  { label: 'Instagram', href: '#' },
  { label: 'X', href: '#' },
];

export const FEATURED = {
  title: 'Synthese',
  kind: 'Android app',
  status: 'On Google Play',
  summary:
    'An all-in-one app for young athletes. Instead of switching between separate apps for workouts, food, recovery and money, it puts them in one place. Built with Akshara and Naitik.',
  features: [
    ['Live workouts', 'GPS route on a map with live stats, across seven modes from running to swimming.'],
    ['AI meal analysis', 'Calories and macros from a photo of your food, or from a description.'],
    ['Smartwatch sync', 'Pulls in wearable data through Health Connect.'],
    ['Beyond training', 'Mindfulness, cycle tracking and a finance tracker in the same app.'],
  ],
  stack: ['Flutter', 'Dart', 'Firebase', 'Health Connect'],
  links: [
    { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.thanush.synthesehealth' },
    { label: 'GitHub', href: 'https://github.com/manchikantithanush-netizen/Synthese' },
  ],
  media: [
    { src: './media/synthese-overview.jpg', type: 'image', alt: 'Synthese: an all-in-one fitness app for young athletes, shown on a phone', label: 'Synthese overview' },
    { src: './media/synthese-meals.mp4', type: 'video', alt: 'Synthese food tracker: logging a meal and water intake', label: 'Clip: meal analysis' },
    { src: './media/synthese-dashboard.jpg', type: 'image', alt: 'Synthese home dashboard with a health score of 79 and a step counter', label: 'Screenshot: dashboard' },
  ],
};

// Unreleased project shown as a "classified" teaser card. "Read more"
// glitches the card and reports the rest as corrupted.
export const UPCOMING = {
  title: 'Prepable',
  kind: 'Android app',
  status: 'Coming soon to Google Play',
  summary:
    'A study companion for CBSE students. Log your marks after every test and Prepable keeps the record for you, by subject and by term, then turns it into insights: where you’re improving, where you’re slipping, and what to focus on next.',
  features: [
    ['Mark log', 'Every test, every subject, kept properly in one place.'],
    ['Insights', 'Trends and weak spots spotted from your own results.'],
    ['Study tools', 'Pomodoro timer, exam timetable and a planner built in.'],
  ],
  stack: ['Flutter', 'Dart', 'Firebase', 'AI'],
  // what "Read more" says, in turn
  errors: [
    ['DATA CORRUPTED', 'prepable_features.dat could not be read. Full details unlock at launch.'],
    ['STILL CORRUPTED', 'Retrying won’t fix it. It isn’t out yet.'],
    ['ACCESS DENIED', 'Nice try. Coming soon to Google Play.'],
    ['CHECKSUM FAILED', 'Patience. Go revise for your exams meanwhile.'],
  ],
};

export const PROJECTS = [
  {
    title: 'ClarifyThis',
    kind: 'macOS app',
    year: '2026',
    summary:
      'Select anything on screen with a shortcut and get an explanation in two or three seconds, without copying it into a chatbot. Works from screenshots (with OCR) or your voice, and renders maths, code, tables and graphs.',
    stack: ['Swift', 'Firebase', 'OCR', 'AI APIs'],
    links: [
      { label: 'Website', href: 'https://clarifythisnow.netlify.app' },
      { label: 'GitHub', href: 'https://github.com/manchikantithanush-netizen/ClarifyThis' },
    ],
    media: { src: './media/clarifythis.mp4', type: 'video', alt: 'ClarifyThis explaining a Python task inside Obsidian', label: 'Clip: ClarifyThis in use' },
  },
  {
    title: 'Round Square 2026',
    kind: 'Web app',
    year: '2026',
    summary:
      'The official web app for The Indian High School’s Round Square Conference, built with Keshav and Evan. It was the digital guide for participants and part of the event going paperless. Recognised with a certificate from the school.',
    stack: ['HTML', 'CSS', 'JavaScript', 'PostgreSQL'],
    links: [{ label: 'Live site', href: 'https://roundsquareihs.vercel.app' }],
    media: { src: './media/round-square.jpg', type: 'image', alt: 'Round Square 2026 conference website landing page', label: 'Screenshot: conference site' },
  },
  {
    title: 'LOOP392',
    kind: 'Unity game',
    year: 'In progress',
    summary:
      'A psychological horror game. You play a forest ranger told to guard the forest, who slowly realises he has been there 392 times before, stuck in a loop he can’t remember. About manipulation, memory and control.',
    stack: ['Unity', 'C#'],
    media: { src: './media/loop392.mp4', type: 'video', alt: 'LOOP392 gameplay: exploring a dark cabin', label: 'Clip: gameplay' },
  },
  {
    title: 'Flipper Zero clone',
    kind: 'Hardware',
    year: '2025',
    summary:
      'A handheld that recreates a good part of what a Flipper Zero does, built from an ESP32 and Arduino parts.',
    stack: ['ESP32', 'Arduino', 'C++'],
  },
  {
    title: 'Net-Zero City Simulator',
    kind: 'Web',
    year: '2026',
    summary:
      'Spend a $5 billion budget across six sectors to take a city of 20 million to net zero by 2050, then watch an animated timeline play out your choices. Hand-built SVG charts, no libraries.',
    stack: ['JavaScript', 'SVG', 'Vite'],
    links: [{ label: 'GitHub', href: 'https://github.com/manchikantithanush-netizen/NetZero-Simulator' }],
    media: { src: './media/net-zero-city.jpg', type: 'image', alt: 'Net-Zero City Simulator dashboard with emissions, budget and upgrade choices', label: 'Screenshot: simulator' },
  },
  {
    title: 'Gear Shift Racing',
    kind: 'Web',
    year: '2026',
    summary: 'The official website for the Gear Shift Racing team in F1 in Schools.',
    stack: ['React', 'TypeScript', 'Vite'],
    links: [{ label: 'Live site', href: 'https://gsrracing.netlify.app' }],
    media: { src: './media/gear-shift-racing.jpg', type: 'image', alt: 'Gear Shift Racing website: From concept to circuit', label: 'Screenshot: GSR site' },
  },
  {
    title: 'AltF4',
    kind: 'Web',
    year: '2026',
    summary: 'The website for AltF4, a student tech club where I’m Technical Head.',
    stack: ['HTML', 'CSS', 'JavaScript'],
    links: [{ label: 'Live site', href: 'https://altf4build.netlify.app' }],
    media: null,
  },
  {
    title: 'Memora',
    kind: 'AI app',
    year: 'Rebuilding',
    summary:
      'An AI journal that tracks your mood over time, draws an emotional graph from your entries and offers summaries and built-in coaches. Being rebuilt for speed.',
    stack: ['Web', 'AI', 'Back end'],
    media: null,
  },
  {
    title: 'Grade 11 Magazine',
    kind: 'Design',
    year: '2026',
    summary: 'Head of design for our class magazine, a 90s-themed edition, four months from start to print.',
    stack: ['Canva', 'Graphic design'],
    media: { src: './media/grade-11-magazine.jpg', type: 'image', alt: 'Grade 11 magazine cover: Iconic. 90s. Culture.', label: 'Photo: magazine cover' },
  },
  {
    title: 'This website',
    kind: 'Web',
    year: '2026',
    summary: 'Designed and built from scratch: canvas intro, glyph effects and 8-bit sound made in code.',
    stack: ['React', 'Vite', 'Canvas', 'Web Audio'],
    links: [{ label: 'GitHub', href: 'https://github.com/manchikantithanush-netizen/ThanushPortfolio' }],
    media: null,
  },
];

export const TOOLS = [
  ['Apps', 'Flutter, Dart, Swift, Firebase'],
  ['Web', 'JavaScript, TypeScript, React, HTML/CSS'],
  ['Games', 'Unity, C#'],
  ['Hardware', 'Arduino, ESP32, C++'],
  ['Also', 'Git, Canva, AI tools'],
];

// Roles and responsibilities.
export const ROLES = [
  ['Technical Head', 'AltF4 tech club'],
  ['Website lead', 'Round Square core team'],
  ['Sports Coordinator', 'School, since 2026'],
  ['Head of Design', 'Grade 11 magazine'],
];

// The certificate wall. area is used by the filter buttons; image is the
// certificate itself (public/certificates/), shown in the viewer.
export const CERTIFICATES = [
  { name: 'Introduction to Cybersecurity', issuer: 'Cisco', date: 'Mar 2026', area: 'Security', image: './certificates/cisco-intro-cybersecurity.jpg' },
  { name: 'Learn Ethical Hacking From Scratch', issuer: 'Udemy', date: 'Nov 2026', area: 'Security', image: './certificates/udemy-ethical-hacking.jpg' },
  { name: 'Cybersecurity Job Simulation', issuer: 'Forage × Mastercard', date: 'Nov 2026', area: 'Security', image: './certificates/forage-mastercard.jpg' },
  { name: 'TCP/IP on z/OS Essentials', issuer: 'IBM', date: 'Mar 2026', area: 'Security', image: './certificates/ibm-tcpip-zos.jpg' },
  { name: 'Pre Security', issuer: 'TryHackMe', date: 'Mar 2025', area: 'Security', image: './certificates/tryhackme-pre-security.jpg' },
  { name: 'AI Literacy', issuer: 'IBM', date: 'Dec 2026', area: 'AI', image: './certificates/ibm-ai-literacy.jpg' },
  { name: 'Data Literacy', issuer: 'IBM', date: 'Dec 2026', area: 'AI', image: './certificates/ibm-data-literacy.jpg' },
  { name: 'Generative AI Mastermind', issuer: 'Outskill', date: 'Jan 2026', area: 'AI', image: './certificates/outskill-genai.jpg' },
  { name: 'AI Tools Workshop', issuer: 'Be10x', date: 'Jul 2026', area: 'AI', image: './certificates/be10x-ai-tools.jpg' },
  { name: 'Round Square Core Team, Certificate of Leadership', issuer: 'IHS Dubai', date: 'Oct 2026', area: 'Leadership', image: './certificates/ihs-round-square.jpg' },
  { name: 'Web Development Level 3', issuer: 'GiveMeFive.ai', date: 'Feb 2022', area: 'Web', image: './certificates/givemefive-webdev.jpg' },
];

export const OFFLINE = ['Sprinting', 'Cricket', 'Football', 'Piano (Level 4)', 'Learning ukulele', 'Collecting records'];

// Small media set inside the big "Work" and "About" headings.
export const HEADING_MEDIA = {
  work: { src: './media/work-code.jpg', type: 'image', alt: '', label: 'code' },
  about: { src: './media/thanush.jpg', type: 'image', alt: 'Thanush', label: 'you' },
};

export const FACTS = [
  ['16', 'years old'],
  ['11th', 'grade · CBSE'],
  ['Dubai', 'based in'],
  ['11+', 'projects built'],
];
