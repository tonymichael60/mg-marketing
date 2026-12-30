// What the static site showed when the portal was added: the database starts from this (db.mjs).
const pages = (name, count, last) => Array.from({ length: count }, (_, i) => ({ src: `/assets/case-${name}-${i + 1}.jpg`, w: 2160, h: i === count - 1 ? last : 2400 }));

export const PROJECTS = [
  { slug: 'padathil-stays', title: 'Padathil Stays website', cover: '/assets/work-padathil.jpg', pages: pages('padathil', 9, 1128) },
  { slug: 'orchid-spell-bee', title: 'Orchid Spell Bee website', cover: '/assets/work-orchid.jpg', pages: pages('orchid', 9, 982) },
  { slug: 'conztek-academy', title: 'Conztek Academy branding', cover: '/assets/work-conztek.jpg', pages: pages('conztek', 8, 854) },
];

// Name, file, width, height.
export const CLIENTS = [
  ['Aroma Prime', 'aroma-prime', 313, 320],
  ['Padathil Stays', 'padathil-stays', 364, 320],
  ['Pure Gold', 'pure-gold', 459, 320],
  ['Tripips Academy', 'tripips', 480, 158],
  ['Conztek Academy', 'conztek', 369, 320],
  ['Orchid Spell Bee', 'orchid', 318, 320],
  ['Pulimoottil Gold and Diamonds', 'pulimoottil', 480, 252],
  ['Kaifan Kuzhimanthi', 'kaifan', 480, 295],
  ['Nirmala College', 'nirmala', 480, 104],
  ['Clinque Windows', 'clinque', 282, 320],
  ['Shake Factory', 'shake-factory', 480, 228],
  ['Chettiparambil Sanitary and Paints', 'chettiparambil', 479, 97],
  ['Bros Bricks', 'bros-bricks', 315, 320],
  ['Unique Builders', 'unique-builders', 194, 199],
  ['Loop', 'loop', 480, 317],
];
