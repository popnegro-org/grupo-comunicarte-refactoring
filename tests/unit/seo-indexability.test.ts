import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../../public/seo-indexability.js', import.meta.url), 'utf8');

function evaluateRobots(hostname: string) {
  let content = 'index, follow';
  const robotsMeta = {
    setAttribute(name: string, value: string) {
      if (name === 'content') content = value;
    },
  };

  runInNewContext(script, {
    window: { location: { hostname } },
    document: { querySelector: (selector: string) => selector === 'meta[name="robots"]' ? robotsMeta : null },
  });

  return content;
}

test('canonical production hosts remain indexable', () => {
  assert.equal(evaluateRobots('grupocomunicarte.com.ar'), 'index, follow');
  assert.equal(evaluateRobots('www.grupocomunicarte.com.ar'), 'index, follow');
});

test('Preview, QA and local hosts are excluded from indexing', () => {
  for (const hostname of [
    'grupo-comunicarte-refactoring.vercel.app',
    'grupo-comunicarte-refactoring.onrender.com',
    'grupo-comunicarte-refactoring-qa.onrender.com',
    'localhost',
  ]) {
    assert.equal(evaluateRobots(hostname), 'noindex, nofollow, noarchive', hostname);
  }
});
