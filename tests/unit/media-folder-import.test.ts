import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveFolderMediaMapping, resolveFolderImportMime } from '../../src/lib/mediaFolderImport';

const ids = ['mza-led-01', 'mza-trad-01', 'bue-trad-01'];

test('maps only an exact canonical ID folder segment automatically', () => {
  assert.deepEqual(
    resolveFolderMediaMapping('multimedia/mendoza/mza-led-01/portada.webp', ids),
    { canonicalId: 'mza-led-01', status: 'automatic', reason: 'matched_folder' },
  );
});

test('requires review for unknown or ambiguous support folders', () => {
  assert.equal(resolveFolderMediaMapping('multimedia/mendoza/portada.webp', ids).reason, 'missing_support_folder');
  assert.equal(resolveFolderMediaMapping('mza-led-01/mza-trad-01/video.mp4', ids).reason, 'ambiguous_support_folders');
});

test('rejects unsafe paths instead of guessing a support', () => {
  assert.equal(resolveFolderMediaMapping('../mza-led-01/video.mp4', ids).reason, 'unsafe_path');
  assert.equal(resolveFolderMediaMapping('/mza-led-01/video.mp4', ids).reason, 'unsafe_path');
});

test('accepts supported extensions only when browser MIME agrees', () => {
  assert.equal(resolveFolderImportMime('video.MOV', 'video/quicktime'), 'video/quicktime');
  assert.equal(resolveFolderImportMime('photo.webp', ''), 'image/webp');
  assert.equal(resolveFolderImportMime('photo.webp', 'image/png'), null);
  assert.equal(resolveFolderImportMime('archive.zip', 'application/zip'), null);
});
