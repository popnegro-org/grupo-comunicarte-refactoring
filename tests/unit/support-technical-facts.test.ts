import assert from 'node:assert/strict';
import test from 'node:test';
import { withSupportFaceCount } from '../../src/lib/supportTechnicalFacts.ts';
import { getDocumentedSupportFaces } from '../../src/lib/documentedSupportFaces.ts';
import { buildFaceReservationMetadata } from '../../src/lib/faceReservation.ts';

test('derives card face count from active support face records', () => {
  const technical = withSupportFaceCount({ measures: '4 x 2 m' }, [
    { active: true },
    { active: true },
    { active: false },
  ]);
  assert.deepEqual(technical, { measures: '4 x 2 m', caras: 2 });
});

test('preserves legacy technical face count when no face records exist', () => {
  const technical = withSupportFaceCount({ measures: '4 x 2 m', caras: 3 }, []);
  assert.deepEqual(technical, { measures: '4 x 2 m', caras: 3 });
});

test('returns null when neither technical data nor active faces exist', () => {
  assert.equal(withSupportFaceCount(null, [{ active: false }]), null);
});

test('does not hide declared double-sided inventory when only one legacy face row exists', () => {
  const result = withSupportFaceCount({ caras: 2 }, [{ active: true }]);
  assert.equal(result?.caras, 2);
});

test('uses the greater configured face count when explicit face records exceed legacy metadata', () => {
  const result = withSupportFaceCount({ caras: 1 }, [{ active: true }, { active: true }]);
  assert.equal(result?.caras, 2);
});

test('maps the seven Mendoza double-sided supports to their PDF face orientations', () => {
  assert.deepEqual(getDocumentedSupportFaces('mza-trad-01')?.map((face) => face.label), ['Cara Sur', 'Cara Norte']);
  assert.deepEqual(getDocumentedSupportFaces('mza-trad-03')?.map((face) => face.label), ['Cara Norte', 'Cara Sur']);
  assert.deepEqual(getDocumentedSupportFaces('mza-trad-09')?.map((face) => face.label), ['Cara Este', 'Cara Oeste']);
});

test('does not invent a second face for supports without documented double-sided evidence', () => {
  assert.equal(getDocumentedSupportFaces('mza-trad-06'), null);
  assert.equal(getDocumentedSupportFaces('bue-trad-01'), null);
});

test('stores a reservation period only on the selected face metadata', () => {
  assert.deepEqual(
    buildFaceReservationMetadata({ substrate: 'Lona Front' }, {
      disponibilidad: 'reservado', from: '2026-12-22', until: '2026-12-31',
    }),
    { substrate: 'Lona Front', availability: 'reservado', reserved_from: '2026-12-22', reserved_until: '2026-12-31' },
  );
});

test('releasing a face clears only its reservation fields', () => {
  assert.deepEqual(
    buildFaceReservationMetadata({ substrate: 'Lona Front', availability: 'reservado', reserved_from: '2026-12-22', reserved_until: '2026-12-31' }, {
      disponibilidad: 'disponible',
    }),
    { substrate: 'Lona Front', availability: 'disponible' },
  );
});

test('rejects missing, invalid and reversed reservation periods', () => {
  assert.throws(() => buildFaceReservationMetadata({}, { disponibilidad: 'reservado' }), /completá/);
  assert.throws(() => buildFaceReservationMetadata({}, { disponibilidad: 'reservado', from: '2026-02-31', until: '2026-03-02' }), /período/);
  assert.throws(() => buildFaceReservationMetadata({}, { disponibilidad: 'reservado', from: '2026-12-31', until: '2026-12-22' }), /período/);
});
