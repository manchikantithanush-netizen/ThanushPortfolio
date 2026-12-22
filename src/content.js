// Everything you'd want to edit lives here.
//
// Media: each `media` entry takes { src, type, alt, label }.
//   - Put files in /public/media/ and set src: './media/synthese-home.png'
//   - type: 'image' or 'video' (videos autoplay muted on loop)
//   - With no src, a placeholder box shows `label` instead.

export const EMAIL = 'thanush.manchikanti@gmail.com';

// TODO: real profile URLs. Entries with href '#' are hidden.
export const SOCIALS = [
  { label: 'GitHub', href: '#' },
  { label: 'LinkedIn', href: '#' },
  { label: 'Instagram', href: '#' },
  { label: 'X', href: '#' },
];

export const FEATURED = {
  title: 'Synthese',
  kind: 'Android app',
  status: 'In progress',
  summary:
    'A fitness app that does the job of a wearable using only a phone. It tracks runs, reads your pulse through the camera, and logs workouts and meals.',
  features: [
    ['Run tracking', 'GPS route, live pace and distance.'],
    ['Pulse from the camera', 'Heart rate read from a fingertip over the lens (PPG).'],
    ['Meal estimates', 'Rough nutrition numbers from a photo of your food.'],
    ['History', 'Workouts and trends over time.'],
  ],
  stack: ['Kotlin', 'CameraX', 'Location APIs', 'On-device ML'],
  // TODO: add links when they exist. Entries with href '#' are hidden.
  links: [
    { label: 'GitHub', href: '#' },
    { label: 'Play Store', href: '#' },
  ],
  media: [
    { src: '', type: 'image', alt: 'Synthese run screen', label: 'Screenshot: run tracking' },
    { src: '', type: 'video', alt: 'Synthese pulse reading', label: 'Clip: pulse reading' },
    { src: '', type: 'image', alt: 'Synthese meal log', label: 'Screenshot: meal log' },
  ],
};

// TODO: replace with specific projects (one row each).
export const PROJECTS = [
  {
    title: 'Arduino builds',
    kind: 'Hardware',
    year: 'Ongoing',
    summary:
      'Sensor rigs and small automation projects built around microcontrollers, wired and soldered by hand.',
    stack: ['Arduino', 'C++', 'Sensors'],
    media: { src: '', type: 'image', alt: '', label: 'Photo: a build on the bench' },
  },
  {
    title: 'Games',
    kind: 'Unity',
    year: 'Ongoing',
    summary: 'Small games made to try out mechanics and physics, taken from prototype to playable.',
    stack: ['Unity', 'C#'],
    media: { src: '', type: 'video', alt: '', label: 'Clip: gameplay' },
  },
  {
    title: 'This website',
    kind: 'Web',
    year: '2026',
    summary: 'Designed and built from scratch in React and Vite.',
    stack: ['React', 'Vite', 'Canvas'],
    media: null,
  },
];

export const TOOLS = [
  ['Android', 'Kotlin, Java, Jetpack, CameraX'],
  ['Web', 'JavaScript, React, Node.js, HTML/CSS'],
  ['Games', 'Unity, C#'],
  ['Hardware', 'Arduino, C/C++, soldering'],
  ['Everyday', 'Git, Linux'],
];

export const OFFLINE = ['Sprinting', 'Cricket', 'Football', 'Collecting records'];

// Small media set inside the big "Work" and "About" headings.
export const HEADING_MEDIA = {
  work: { src: '', type: 'video', alt: '', label: 'clip' },
  about: { src: '', type: 'image', alt: 'Thanush', label: 'you' },
};

export const FACTS = [
  ['16', 'years old'],
  ['11th', 'grade'],
  ['India', 'based in'],
  ['Synthese', 'building now'],
];
