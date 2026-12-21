import type { InventoryItem, SupportFaceAvailability } from '../types.ts';

export function resolveSelectedFaceKeys(
  faces: SupportFaceAvailability[],
  requested: unknown,
): { valid: true; keys: string[] } | { valid: false; message: string } {
  if (faces.length === 0) return { valid: true, keys: [] };
  const available = faces.filter((face) => face.availability === 'disponible');
  const keys = requested === undefined
    ? available.map((face) => face.face_key)
    : Array.isArray(requested)
      ? [...new Set(requested.filter((key): key is string => typeof key === 'string'))]
      : [];
  if (keys.length === 0 || keys.some((key) => !available.some((face) => face.face_key === key))) {
    return { valid: false, message: 'Seleccioná al menos una cara disponible del soporte.' };
  }
  return { valid: true, keys };
}

export function selectedFaceLabels(item: Pick<InventoryItem, 'faces'>, keys: string[]): string[] {
  return keys.flatMap((key) => {
    const label = (item.faces || []).find((face) => face.face_key === key)?.label;
    return label ? [label] : [];
  });
}
