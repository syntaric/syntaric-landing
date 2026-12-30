/**
 * The architecture figure (/architecture/): applications on one side, care
 * providers on the other, and the three products between them. Lines flow
 * into Unio and fan out again; openFHIR stands on the FHIR lines and Idem
 * between the two groups of care providers.
 *
 *   architectureFigure({ layout: 'wide' | 'narrow', assets }) -> SVG string
 *
 * `assets` is the address of the folder that holds brand/<logo>.svg, as the
 * page sees it (default '/assets').
 *
 * `wide` reads left to right (landscape screens), `narrow` top to bottom
 * (phones and portrait screens). Both draw the same things with the same
 * parts. The wide figure also holds a card for each product, which the
 * stylesheet shows while the pointer or the keyboard is on that product.
 * Colours and sizes: docs/design-tokens.md, "Architecture figure".
 * The page's stylesheet (assets/site.css, @page architecture) sets the text
 * faces, the hover states and what shows with reduced motion.
 */

'use strict';

const INK = '#122e49', LINE = '#9ba4ac', RULE = '#bdc2c5', HAIR = '#dbdbda', PANEL = '#ece9e3', GROUND = '#f6f3ee';
const FIRE_1 = '#c32a30', FIRE_3 = '#fe933a', TEAL = '#1b8a88', VIOLET = '#5a4fcf';

/** viewBox of each logo file, and the bounds of its mark and its wordmark in it. */
const LOGO = {
  openfhir: { vb: [0, 0, 531, 122], mark: [0, 0, 105, 122], word: [130, 27, 398, 78] },
  unio:     { vb: [232, 100, 1664, 545], mark: [232, 100, 549, 545], word: [864, 218, 1028, 362] },
  idem:     { vb: [0, 0, 403, 120], mark: [0, 0, 116, 120], word: [144, 16, 256, 89] },
};

/**
 * `does` is the note beside the product. The rest is the card: `is` its
 * title, `more` its text (a sentence, or its lines where the breaks matter),
 * then what the product implements and its licence.
 * They say what the home page (index.html, #products) and the product
 * sites say; change them together.
 */
const PRODUCTS = {
  openfhir: {
    name: 'openFHIR', href: 'https://open-fhir.com', colour: FIRE_1,
    does: 'translates between FHIR and openEHR',
    is: 'openEHR and FHIR bridge',
    more: ['Maps between openEHR and FHIR,', 'at both query and read time.'],
    standard: 'FHIR Connect', licence: 'Open source (Apache 2.0)',
  },
  unio: {
    name: 'Unio', href: 'https://unio.syntaric.com', colour: TEAL,
    does: 'makes many openEHR repositories answer as one',
    is: 'openEHR federation gateway',
    more: 'Takes a standard openEHR request, queries each member repository in parallel and returns one merged result that names its sources.',
    standard: 'Federation Tier with AQL 1.0.0', licence: 'Commercial',
  },
  idem: {
    name: 'Idem', href: 'https://idem.syntaric.com', colour: VIOLET,
    does: 'knows which patient numbers are the same person',
    is: 'Patient identity registry',
    more: 'Links patient records that share a trusted identifier, such as a national number. Give it one patient number and get the others.',
    standard: 'IHE PIXm, PDQm, PMIR and XCPD', licence: 'Commercial',
  },
};

const domain = key => PRODUCTS[key].href.replace('https://', '');

const CAP = 40;     // half the short side of a capsule
const HALF = 19;    // from an icon's centre to where a line meets it
const MONO = 7.58;  // the advance of one letter of the 12 px mono face
const CARD_W = 272, CARD_PAD = 20, CARD_CHARS = 36;   // a card, and the longest line of its text

const f = n => String(Math.round(n * 10) / 10);
const pt = p => `${f(p[0])},${f(p[1])}`;

/** The mark or the wordmark of a logo, `h` high; `anchor` places x: 'l' | 'c'. */
function logo(name, part, x, y, h, anchor) {
  // LOGOS: the folder of the logo files, set by architectureFigure for the figure being drawn
  const [vx, vy, vw, vh] = LOGO[name].vb, [px, py, pw, ph] = LOGO[name][part];
  const w = h * pw / ph;
  return `<svg x="${f(anchor === 'c' ? x - w / 2 : x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" viewBox="${px} ${py} ${pw} ${ph}"><image href="${LOGOS}/${name}.svg" x="${vx}" y="${vy}" width="${vw}" height="${vh}"/></svg>`;
}

function text(cls, x, y, lines, anchor) {
  return [].concat(lines).map((t, i) => `<text class="${cls}" x="${f(x)}" y="${f(y + i * 20)}" text-anchor="${anchor}">${t}</text>`).join('');
}

/**
 * The product's address as a link: mono, underlined, with an arrow that
 * leaves the page (the arrow is drawn; the font subset has none).
 */
function link(key, x, y, anchor) {
  const label = domain(key), w = label.length * MONO, left = anchor === 'middle' ? x - (w + 15) / 2 : x;
  return `<text class="arch-link" x="${f(left)}" y="${f(y)}">${label}</text><path class="arch-link-rule" d="M${f(left)},${f(y + 5)} H${f(left + w)}"/><path class="arch-link-arrow" d="M${f(left + w + 6)},${f(y - 1)} l7.5,-7.5 m-6,0 h6 v6"/>`;
}

/** Breaks a sentence into lines of at most `max` letters. */
function wrap(sentence, max) {
  const lines = [];
  for (const word of sentence.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/**
 * The card of a product: what it is, a sentence or two, the standard it
 * implements and its licence. `at` is the card's top left corner, or its
 * bottom left one with `notch.side: 'bottom'`; the notch points at the
 * product, `notch.at` from the card's left edge.
 */
function card(key, at, notch) {
  const p = PRODUCTS[key], more = Array.isArray(p.more) ? p.more : wrap(p.more, CARD_CHARS), r = 6, n = 9;
  const h = 187 + (more.length - 1) * 20, w = CARD_W;
  const x = at[0], y = notch.side === 'bottom' ? at[1] - h : at[1], nx = x + notch.at, tx = x + CARD_PAD;
  let d = `M${x + r},${y}`;
  if (notch.side === 'top') d += ` H${nx - n} L${nx},${y - n} L${nx + n},${y}`;
  d += ` H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h}`;
  if (notch.side === 'bottom') d += ` H${nx + n} L${nx},${y + h + n} L${nx - n},${y + h}`;
  d += ` H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
  const rule = y + 87 + (more.length - 1) * 20;
  const line = (cls, ty, t) => `<text class="${cls}" x="${tx}" y="${ty}">${t}</text>`;
  return `<g class="arch-card arch-card--${key}"><path class="arch-card-shape" d="${d}"/><rect x="${tx}" y="${y + CARD_PAD}" width="24" height="3" fill="${p.colour}"/>`
    + line('arch-card-title', y + 46, p.is)
    + more.map((t, i) => line('arch-card-text', y + 71 + i * 20, t)).join('')
    + `<path d="M${tx},${rule} H${x + w - CARD_PAD}" stroke="${HAIR}"/>`
    + line('arch-label', rule + 22, 'implements') + line('arch-card-value', rule + 40, p.standard)
    + line('arch-label', rule + 64, 'licence') + line('arch-card-value', rule + 82, p.licence)
    + '</g>';
}

function bezier(c, t) {
  const u = 1 - t, at = k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k];
  return [at(0), at(1)];
}

/** An application: a window with a title bar and two lines of content. */
function appIcon(x, y) {
  return `<g class="arch-icon" transform="translate(${f(x)} ${f(y)})"><rect x="-17" y="-13" width="34" height="26" rx="5" fill="${GROUND}"/><path d="M-17,-5 H17"/><path d="M-11,2 H3 M-11,7.5 H9" stroke="${LINE}"/><circle cx="-11.5" cy="-9" r="1.2" fill="${INK}" stroke="none"/><circle cx="-7" cy="-9" r="1.2" fill="${INK}" stroke="none"/></g>`;
}

/** A care provider: a hospital, with its cross. */
function careIcon(x, y) {
  return `<g class="arch-icon" transform="translate(${f(x)} ${f(y)})"><path d="M-17,14 V-3 H-7 V-14 H7 V-3 H17 V14 Z" fill="${GROUND}"/><path d="M0,-10 V-2 M-4,-6 H4"/><path d="M-3.5,14 V6 H3.5 V14"/><path d="M-12,3 V7 M12,3 V7" stroke="${LINE}"/></g>`;
}

/**
 * Collects the parts of one figure. Lines belong to the product that owns
 * them (`of`), so the stylesheet can keep one product's lines and quieten the
 * rest. A line with `dot` carries a point that travels along it; `dot` is
 * where the point rests when nothing moves (0..1 along the line).
 */
function sheet(prefix, axis) {
  const defs = [], lines = { openfhir: [], unio: [], idem: [] }, dots = [];
  let n = 0;
  return {
    /** A gradient along the figure's direction of flow, from `a` to `b`. */
    gradient(id, a, b, stops) {
      const span = axis === 'x' ? `x1="${a}" x2="${b}" y1="0" y2="0"` : `x1="0" x2="0" y1="${a}" y2="${b}"`;
      defs.push(`<linearGradient id="${prefix}-${id}" gradientUnits="userSpaceOnUse" ${span}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`);
      return `url(#${prefix}-${id})`;
    },
    curve(of, c, stroke, width, dot) {
      const id = `${prefix}-l${++n}`;
      lines[of].push(`<path id="${id}" d="M${pt(c[0])} C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}" stroke="${stroke}" stroke-width="${width}"/>`);
      if (dot === undefined) return;
      const rest = bezier(c, dot), dur = 5 + (n % 4) * 0.8, begin = -(dot * dur).toFixed(2);
      dots.push(`<circle class="arch-dot" r="4" opacity="0"><animateMotion dur="${f(dur)}s" begin="${begin}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.88;1" dur="${f(dur)}s" begin="${begin}s" repeatCount="indefinite"/></circle><circle class="arch-dot-still" cx="${f(rest[0])}" cy="${f(rest[1])}" r="4"/>`);
    },
    raw(of, d, attrs) { lines[of].push(`<path d="${d}" ${attrs}/>`); },
    render() {
      return `<defs>${defs.join('')}</defs>` + Object.keys(lines).map(of => `<g class="arch-lines arch-lines--${of}">${lines[of].join('')}</g>`).join('') + `<g class="arch-dots">${dots.join('')}</g>`;
    },
  };
}

/** A product: its mark, its name and what it does, as one link to its site. */
function product(key, parts, hit) {
  const p = PRODUCTS[key];
  return `<a class="arch-product arch-product--${key}" href="${p.href}" target="_blank" rel="noopener" data-goatcounter-click="arch-${key}" aria-label="${p.name} ${p.does}. Opens ${p.href.replace('https://', '')}"><rect class="arch-hit" x="${hit[0]}" y="${hit[1]}" width="${hit[2]}" height="${hit[3]}" rx="12"/>${parts}</a>`;
}

const rings = (c, radii) => radii.map(r => `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="${HAIR}"/>`).join('');

// ─── Wide: left to right ──────────────────────────────────────────────────────

function wide() {
  const U = [724, 432], R = 108;                // Unio's ring: the centre of the picture
  const OF = [414, 270];                        // openFHIR's mark
  const AX = 150, fhir = [204, 270, 336], ehr = [564, 630];
  const NX = 1110, top = [138, 204, 270, 336], bottom = [564, 630, 696];
  const ID = [NX, 450];                         // Idem's mark
  const s = sheet('aw', 'x');
  const fire = s.gradient('fire', AX, OF[0] - 60, [[0, INK], [0.45, FIRE_3], [1, FIRE_1]]);
  const fromFire = s.gradient('from-fire', OF[0] + 60, U[0] - R, [[0, FIRE_1], [0.5, INK], [1, TEAL]]);
  const into = s.gradient('into', AX, U[0] - R, [[0, INK], [1, TEAL]]);
  const out = s.gradient('out', U[0] + R, NX, [[0, TEAL], [0.8, INK]]);
  const toIdem = s.gradient('to-idem', U[0] + R, ID[0] - 60, [[0, TEAL], [0.5, VIOLET]]);
  const capsule = (x, ys) => `<rect x="${x - CAP}" y="${ys[0] - CAP}" width="${CAP * 2}" height="${ys[ys.length - 1] - ys[0] + CAP * 2}" rx="${CAP}" fill="${PANEL}" stroke="${RULE}"/>`;

  // applications: the FHIR ones reach Unio through openFHIR
  fhir.forEach((y, i) => s.curve('openfhir', [[AX + HALF, y], [AX + 130, y], [OF[0] - 170, OF[1]], [OF[0] - 60, OF[1]]], fire, 2, i === 1 ? undefined : 0.3 + 0.3 * i));
  s.curve('openfhir', [[OF[0] + 60, OF[1]], [OF[0] + 156, OF[1]], [OF[0] + 96, U[1] - 26], [U[0] - R - 4, U[1] - 26]], fromFire, 2.5, 0.5);
  ehr.forEach((y, i) => s.curve('unio', [[AX + HALF, y], [440, y], [440, U[1] + 26], [U[0] - R - 4, U[1] + 26]], into, 2, i === 0 ? 0.55 : undefined));
  // care providers: Unio asks every repository; Idem tells it who is who
  const start = [U[0] + R + 4, U[1]], span = NX - HALF - start[0];
  [...top, ...bottom].forEach((y, i) => s.curve('unio', [start, [start[0] + span * 0.52, U[1]], [start[0] + span * 0.39, y], [NX - HALF, y]], out, 1.75, i % 2 === 0 ? 0.42 + 0.07 * i : undefined));
  s.curve('idem', [start, [start[0] + 90, U[1]], [ID[0] - 150, ID[1]], [ID[0] - 60, ID[1]]], toIdem, 2.5);
  s.raw('idem', `M${NX},${top[3] + CAP} V${ID[1] - 50} M${NX},${ID[1] + 50} V${bottom[0] - CAP}`, `stroke="${VIOLET}" stroke-width="2" stroke-dasharray="1 7"`);

  let o = rings(U, [200, 304, 420]) + s.render();
  for (const g of [fhir, ehr]) o += capsule(AX, g) + g.map(y => appIcon(AX, y)).join('');
  for (const g of [top, bottom]) o += capsule(NX, g) + g.map(y => careIcon(NX, y)).join('');
  o += text('arch-label', AX, fhir[2] + CAP + 26, 'FHIR applications', 'middle') + text('arch-label', AX, ehr[1] + CAP + 26, 'openEHR applications', 'middle') + text('arch-label', NX, bottom[2] + CAP + 26, 'care providers', 'middle');
  o += product('openfhir', logo('openfhir', 'mark', OF[0], OF[1] - 54, 108, 'c') + logo('openfhir', 'word', OF[0], OF[1] + 74, 20, 'c') + text('arch-note', OF[0], OF[1] + 122, ['Translates between', 'FHIR and openEHR'], 'middle') + link('openfhir', OF[0], OF[1] + 172, 'middle'), [OF[0] - 86, OF[1] - 64, 172, 252]);
  o += product('unio', logo('unio', 'mark', U[0], U[1] - R, R * 2, 'c') + logo('unio', 'word', U[0], U[1] + R + 30, 27, 'c') + text('arch-note', U[0], U[1] + R + 86, ['Makes many openEHR repositories', 'answer as one'], 'middle') + link('unio', U[0], U[1] + R + 136, 'middle'), [U[0] - 128, U[1] - R - 8, 256, R * 2 + 156]);
  o += product('idem', logo('idem', 'mark', ID[0], ID[1] - 46, 92, 'c') + logo('idem', 'word', ID[0] + 68, ID[1] - 13, 25, 'l') + text('arch-note', ID[0] + 68, ID[1] + 40, ['Knows which patient numbers', 'are the same person'], 'start') + link('idem', ID[0] + 68, ID[1] + 90, 'start'), [ID[0] - 54, ID[1] - 54, 328, 162]);
  // the cards come last, so they lie over everything; each stands where it hides none of its own product's lines
  o += card('openfhir', [OF[0] - CARD_W / 2, OF[1] + 204], { side: 'top', at: CARD_W / 2 });
  o += card('unio', [U[0] - CARD_W / 2, U[1] - R - 14], { side: 'bottom', at: CARD_W / 2 });
  o += card('idem', [ID[0] + 50, ID[1] - 36], { side: 'bottom', at: 46 });
  // the viewBox is centred on Unio, and the figure reaches as far to the left of it as to the right, and as far up as down
  return { viewBox: `${U[0] - 720} ${U[1] - 380} 1440 760`, inner: o };
}

// ─── Narrow: top to bottom ────────────────────────────────────────────────────

function narrow() {
  const U = [140, 560], R = 84;                 // Unio's ring
  const OF = [116, 250];                        // openFHIR's mark
  const AY = 92, fhir = [70, 116, 162], ehr = [303, 349];
  const NY = 838, left = [71, 117, 163], right = [303, 349];
  const ID = [233, 986];                        // Idem's mark
  const s = sheet('an', 'y');
  const fire = s.gradient('fire', AY, OF[1] - 50, [[0, INK], [0.45, FIRE_3], [1, FIRE_1]]);
  const fromFire = s.gradient('from-fire', OF[1], U[1] - R, [[0, FIRE_1], [0.5, INK], [1, TEAL]]);
  const into = s.gradient('into', AY, U[1] - R + 40, [[0, INK], [1, TEAL]]);
  const out = s.gradient('out', U[1] + R, NY, [[0, TEAL], [0.8, INK]]);
  const toIdem = s.gradient('to-idem', U[1] + R, ID[1] - 50, [[0, TEAL], [0.5, VIOLET]]);
  const capsule = (xs, y) => `<rect x="${xs[0] - CAP}" y="${y - CAP}" width="${xs[xs.length - 1] - xs[0] + CAP * 2}" height="${CAP * 2}" rx="${CAP}" fill="${PANEL}" stroke="${RULE}"/>`;

  fhir.forEach((x, i) => s.curve('openfhir', [[x, AY + HALF], [x, AY + 70], [OF[0], OF[1] - 110], [OF[0], OF[1] - 52]], fire, 2, i === 1 ? undefined : 0.35 + 0.25 * i));
  s.curve('openfhir', [[OF[0] + 48, OF[1]], [232, OF[1]], [192, U[1] - R - 90], [184, U[1] - R + 8]], fromFire, 2.5, 0.5);
  ehr.forEach((x, i) => s.curve('unio', [[x, AY + HALF], [x, 330], [310, U[1] - 38], [U[0] + R - 2, U[1] - 38]], into, 2, i === 0 ? 0.5 : undefined));
  const start = [U[0], U[1] + R + 4];
  [...left, ...right].forEach((x, i) => s.curve('unio', [start, [U[0], 748], [x, 728], [x, NY - HALF]], out, 1.75, i % 2 === 0 ? 0.4 + 0.08 * i : undefined));
  s.curve('idem', [start, [U[0], 770], [ID[0], 700], [ID[0], ID[1] - 50]], toIdem, 2.5);
  s.raw('idem', `M${left[2] + 22},${NY + CAP - 2} L${ID[0] - 24},${ID[1] - 44} M${right[0] - 22},${NY + CAP - 2} L${ID[0] + 24},${ID[1] - 44}`, `stroke="${VIOLET}" stroke-width="2" stroke-dasharray="1 7"`);

  let o = rings(U, [150, 236, 330]) + s.render();
  for (const g of [fhir, ehr]) o += capsule(g, AY) + g.map(x => appIcon(x, AY)).join('');
  for (const g of [left, right]) o += capsule(g, NY) + g.map(x => careIcon(x, NY)).join('');
  o += text('arch-label', 116, AY - CAP - 14, 'FHIR applications', 'middle') + text('arch-label', 326, AY - CAP - 14, 'openEHR applications', 'middle') + text('arch-label', 104, NY + CAP + 26, 'care providers', 'middle');
  o += product('openfhir', logo('openfhir', 'mark', OF[0], OF[1] - 46, 92, 'c') + logo('openfhir', 'word', OF[0], OF[1] + 60, 18, 'c') + text('arch-note', OF[0], OF[1] + 104, ['Translates between', 'FHIR and openEHR'], 'middle') + link('openfhir', OF[0], OF[1] + 152, 'middle'), [OF[0] - 74, OF[1] - 54, 148, 220]);
  o += product('unio', logo('unio', 'mark', U[0], U[1] - R, R * 2, 'c') + logo('unio', 'word', 248, U[1] - 12, 25, 'l') + text('arch-note', 248, U[1] + 44, ['Makes many openEHR', 'repositories answer', 'as one'], 'start') + link('unio', 248, U[1] + 112, 'start'), [U[0] - R - 8, U[1] - R - 8, 352, R * 2 + 46]);
  o += product('idem', logo('idem', 'mark', ID[0], ID[1] - 42, 84, 'c') + logo('idem', 'word', ID[0], ID[1] + 56, 23, 'c') + text('arch-note', ID[0], ID[1] + 108, ['Knows which patient numbers', 'are the same person'], 'middle') + link('idem', ID[0], ID[1] + 156, 'middle'), [ID[0] - 110, ID[1] - 50, 220, 220]);
  // from x = 6, the figure is as far from the left edge as from the right one
  return { viewBox: '6 14 420 1156', inner: o };
}

let LOGOS = '/assets/brand';

function architectureFigure({ layout, assets = '/assets' }) {
  if (layout !== 'wide' && layout !== 'narrow') throw new Error(`architectureFigure: unknown layout "${layout}"`);
  LOGOS = `${assets}/brand`;
  const { viewBox, inner } = layout === 'wide' ? wide() : narrow();
  return `<svg class="arch-fig arch-fig--${layout}" viewBox="${viewBox}" role="group" aria-label="FHIR and openEHR applications on one side, care providers on the other, and openFHIR, Unio and Idem between them" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

module.exports = { architectureFigure, PRODUCTS };
