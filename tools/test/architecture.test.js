'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { architectureFigure, PRODUCTS } = require('../architecture');

for (const layout of ['wide', 'narrow']) {
  test(`${layout}: each product is one link to its own site`, () => {
    const svg = architectureFigure({ layout });
    for (const key of Object.keys(PRODUCTS)) {
      const links = svg.match(new RegExp(`<a class="arch-product arch-product--${key}" href="([^"]+)"`, 'g')) || [];
      assert.strictEqual(links.length, 1, key);
      assert.ok(links[0].includes(`href="${PRODUCTS[key].href}"`), key);
    }
  });

  test(`${layout}: every travelling point and gradient refers to a part that exists`, () => {
    const svg = architectureFigure({ layout });
    const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
    const refs = [...svg.matchAll(/href="#([^"]+)"/g), ...svg.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]);
    assert.ok(refs.length > 10);
    for (const ref of refs) assert.ok(ids.has(ref), `missing #${ref}`);
  });

  test(`${layout}: the figure is the same on every run`, () => {
    assert.strictEqual(architectureFigure({ layout }), architectureFigure({ layout }));
  });
}

test('the wide figure has one card for each product, after the products; the narrow one has none', () => {
  const wide = architectureFigure({ layout: 'wide' });
  for (const key of Object.keys(PRODUCTS)) {
    assert.strictEqual(wide.split(`<g class="arch-card arch-card--${key}">`).length, 2, key);
    assert.ok(wide.indexOf(`arch-card--${key}`) > wide.lastIndexOf('</a>'), `${key}: the card must lie over the products`);
    assert.ok(wide.includes(`>${PRODUCTS[key].standard}</text>`), key);
  }
  assert.ok(!architectureFigure({ layout: 'narrow' }).includes('arch-card'));
});

for (const layout of ['wide', 'narrow']) {
  test(`${layout}: each product shows its address inside its link`, () => {
    const svg = architectureFigure({ layout });
    for (const key of Object.keys(PRODUCTS)) {
      const link = svg.slice(svg.indexOf(`arch-product--${key}"`)).split('</a>')[0];
      assert.ok(link.includes(`<text class="arch-link"`) && link.includes(`>${PRODUCTS[key].href.replace('https://', '')}</text>`), key);
    }
  });
}

test('the two layouts do not share ids, so both can stand on one page', () => {
  const ids = layout => [...architectureFigure({ layout }).matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  const wide = new Set(ids('wide'));
  for (const id of ids('narrow')) assert.ok(!wide.has(id), id);
});

test('the logos come from /assets unless the page keeps them elsewhere', () => {
  assert.ok(architectureFigure({ layout: 'wide' }).includes('<image href="/assets/brand/unio.svg"'));
  const own = architectureFigure({ layout: 'wide', assets: 'assets' });
  assert.ok(own.includes('<image href="assets/brand/unio.svg"') && !own.includes('href="/assets/'));
});

test('an unknown layout is an error', () => {
  assert.throws(() => architectureFigure({ layout: 'tall' }), /unknown layout/);
});
