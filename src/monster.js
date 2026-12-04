import { createRng, pick } from './rng.js';

const INK = '#1f1b2e';
const BLUSH = '#ff7b9c';

/** Body silhouettes, with the metrics the other parts attach to. */
const BODIES = {
  round: { top: 63, halfWidth: 58, shape: '<ellipse cx="100" cy="118" rx="58" ry="55"/>' },
  tall: { top: 50, halfWidth: 45, shape: '<rect x="55" y="50" width="90" height="125" rx="45"/>' },
  square: { top: 65, halfWidth: 55, shape: '<rect x="45" y="65" width="110" height="105" rx="28"/>' },
  pear: {
    top: 55,
    halfWidth: 60,
    shape:
      '<path d="M100 55C150 55 165 95 160 130C156 165 130 175 100 175C70 175 44 165 40 130C35 95 50 55 100 55Z"/>',
  },
};

const TOPPERS = ['horns', 'ears', 'antennae', 'none'];
const MOUTHS = ['smile', 'open', 'fangs', 'oh'];
const PATTERNS = ['belly', 'spots', 'plain'];

const NAME_STARTS = ['Blo', 'Fuz', 'Gri', 'Mo', 'Nib', 'Zor', 'Pip', 'Wob', 'Sni', 'Kra', 'Dum', 'Yub'];
const NAME_ENDS = ['bble', 'zle', 'mpo', 'ggo', 'kins', 'bert', 'loo', 'nix', 'ster', 'po', 'dle', 'wick'];

/** Draws the same markup on both sides of the vertical axis. */
const mirrored = (markup) => `${markup}<g transform="matrix(-1 0 0 1 200 0)">${markup}</g>`;

function topper(kind, top, colors) {
  switch (kind) {
    case 'horns':
      return mirrored(`<path d="M70 ${top + 14}L60 ${top - 18}L90 ${top + 8}Z" fill="${colors.light}"/>`);
    case 'ears':
      return mirrored(
        `<circle cx="62" cy="${top + 8}" r="17" fill="${colors.body}"/>` +
          `<circle cx="62" cy="${top + 8}" r="8" fill="${colors.light}"/>`,
      );
    case 'antennae':
      return mirrored(
        `<path d="M86 ${top + 10}L74 ${top - 20}" stroke="${colors.dark}" stroke-width="4" stroke-linecap="round"/>` +
          `<circle cx="74" cy="${top - 22}" r="7" fill="${colors.light}"/>`,
      );
    default:
      return '';
  }
}

function eyes(count, gaze) {
  const layouts = {
    1: [[100, 100, 21]],
    2: [[80, 100, 14], [120, 100, 14]],
    3: [[72, 103, 11], [100, 94, 12], [128, 103, 11]],
  };
  return layouts[count]
    .map(([cx, cy, r]) => {
      const pupil = r * 0.48;
      const glint = pupil * 0.35;
      return (
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>` +
        `<circle cx="${cx + gaze}" cy="${cy + 1}" r="${pupil.toFixed(1)}" fill="${INK}"/>` +
        `<circle cx="${(cx + gaze - glint).toFixed(1)}" cy="${(cy - glint).toFixed(1)}" r="${(pupil * 0.3).toFixed(1)}" fill="#fff"/>`
      );
    })
    .join('');
}

function mouth(kind) {
  switch (kind) {
    case 'open':
      return (
        `<path d="M82 128Q100 154 118 128Z" fill="${INK}"/>` +
        `<ellipse cx="100" cy="138" rx="7" ry="3.5" fill="${BLUSH}"/>`
      );
    case 'fangs':
      return (
        `<path d="M82 131H118" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
        '<path d="M87 132l4.5 9l4.5-9zM104 132l4.5 9l4.5-9z" fill="#fff"/>'
      );
    case 'oh':
      return `<ellipse cx="100" cy="134" rx="7" ry="8" fill="${INK}"/>`;
    default:
      return `<path d="M84 129Q100 146 116 129" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
}

function pattern(kind, colors) {
  switch (kind) {
    case 'belly':
      return `<ellipse cx="100" cy="152" rx="27" ry="16" fill="${colors.light}" opacity=".75"/>`;
    case 'spots':
      return (
        `<g fill="${colors.dark}" opacity=".35">` +
        '<circle cx="70" cy="152" r="6"/><circle cx="131" cy="156" r="5"/>' +
        '<circle cx="126" cy="80" r="4.5"/><circle cx="82" cy="164" r="3"/></g>'
      );
    default:
      return '';
  }
}

/** Draws the monster described by `traits` as a standalone SVG string. */
export function renderMonster(traits) {
  const { hue } = traits;
  const colors = {
    body: `hsl(${hue} 68% 58%)`,
    dark: `hsl(${hue} 60% 36%)`,
    light: `hsl(${hue} 85% 84%)`,
    backdrop: `hsl(${(hue + 150) % 360} 55% 90%)`,
  };
  const body = BODIES[traits.body];
  const armX = 100 - body.halfWidth - 1;
  const parts = [
    `<rect width="200" height="200" fill="${colors.backdrop}"/>`,
    '<ellipse cx="100" cy="182" rx="56" ry="7" fill="#000" opacity=".12"/>',
    topper(traits.topper, body.top, colors),
    mirrored(`<ellipse cx="${armX}" cy="128" rx="12" ry="9" fill="${colors.dark}"/>`),
    mirrored(`<ellipse cx="78" cy="176" rx="17" ry="8" fill="${colors.dark}"/>`),
    `<g fill="${colors.body}">${body.shape}</g>`,
    pattern(traits.pattern, colors),
    traits.cheeks ? mirrored(`<circle cx="66" cy="124" r="7" fill="${BLUSH}" opacity=".55"/>`) : '',
    eyes(traits.eyes, traits.gaze),
    mouth(traits.mouth),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
}

/** Derives every trait of a monster from its seed. */
export function createMonster(seed) {
  const rng = createRng(seed);
  const name = pick(rng, NAME_STARTS) + pick(rng, NAME_ENDS);
  const traits = {
    hue: Math.floor(rng() * 360),
    body: pick(rng, Object.keys(BODIES)),
    topper: pick(rng, TOPPERS),
    eyes: pick(rng, [1, 2, 2, 3]),
    gaze: pick(rng, [-3, 0, 3]),
    mouth: pick(rng, MOUTHS),
    pattern: pick(rng, PATTERNS),
    cheeks: rng() < 0.5,
  };
  return { id: `m${seed}`, name, traits, svg: renderMonster(traits) };
}

/**
 * Builds a roster of `size` monsters with unique names.
 * Seeds are tried in order, so the roster is identical on every visit.
 */
export function createRoster(size) {
  const roster = [];
  const names = new Set();
  for (let seed = 1; roster.length < size; seed++) {
    const monster = createMonster(seed);
    if (!names.has(monster.name)) {
      names.add(monster.name);
      roster.push(monster);
    }
  }
  return roster;
}
