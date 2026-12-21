import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSelectedFaceKeys, selectedFaceLabels } from '../../src/server/mediakitFaceSelection.ts';

const faces = [
  { face_key: 'face-sur', label: 'Cara Sur', availability: 'disponible' as const },
  { face_key: 'face-norte', label: 'Cara Norte', availability: 'disponible' as const },
  { face_key: 'face-oeste', label: 'Cara Oeste', availability: 'reservado' as const },
];

test('Media Kit accepts one selected face from a double-sided support', () => {
  assert.deepEqual(resolveSelectedFaceKeys(faces, ['face-sur']), { valid: true, keys: ['face-sur'] });
});

test('legacy Media Kit selection defaults to every currently available face', () => {
  assert.deepEqual(resolveSelectedFaceKeys(faces, undefined), { valid: true, keys: ['face-sur', 'face-norte'] });
});

test('Media Kit rejects an empty, unknown or reserved face selection', () => {
  assert.equal(resolveSelectedFaceKeys(faces, []).valid, false);
  assert.equal(resolveSelectedFaceKeys(faces, ['face-missing']).valid, false);
  assert.equal(resolveSelectedFaceKeys(faces, ['face-oeste']).valid, false);
});

test('Media Kit resolves selected face labels for commercial request history', () => {
  assert.deepEqual(selectedFaceLabels({ faces }, ['face-norte', 'face-sur']), ['Cara Norte', 'Cara Sur']);
});
