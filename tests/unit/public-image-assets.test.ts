import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import test from 'node:test';

const assetPath = path.resolve(process.cwd(), 'public/images/bue-trad-09.webp');

test('the Buenos Aires support image used by Home and Nosotros is decodable', async () => {
  assert.equal(existsSync(assetPath), true, 'expected the recovered R2 source image to exist');
  const metadata = await sharp(assetPath).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, 1920);
  assert.equal(metadata.height, 1280);
});
