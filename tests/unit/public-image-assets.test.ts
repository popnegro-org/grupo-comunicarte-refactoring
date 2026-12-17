import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import test from 'node:test';

const assetPath = path.resolve(process.cwd(), 'public/images/bue-trad-09.webp');
const supportIds = ['01', '03', '05', '07', '09'];

test('the Buenos Aires support image used by Home and Nosotros is decodable', async () => {
  assert.equal(existsSync(assetPath), true, 'expected the recovered R2 source image to exist');
  const metadata = await sharp(assetPath).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, 1920);
  assert.equal(metadata.height, 1280);
});


test('the Home Buenos Aires gallery uses all five recovered R2 support images', async () => {
  const homePath = path.resolve(process.cwd(), 'src/pages/Home.tsx');
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(homePath, 'utf8');
  for (const id of supportIds) {
    assert.match(source, new RegExp('bue-trad-' + id + '/gallery/'), `expected support image ${id} to be used in Home`);
  }
});
