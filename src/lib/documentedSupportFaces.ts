export interface DocumentedSupportFace {
  face_key: string;
  label: string;
  side: string;
  sort_order: number;
  width_meters?: number | null;
  height_meters?: number | null;
  width_pixels?: number | null;
  height_pixels?: number | null;
  substrate?: string;
  notes?: string;
  active?: boolean;
  metadata?: Record<string, unknown>;
}

/** Face orientation documented in the Mendoza inventory PDF. */
const DOCUMENTED_SUPPORT_FACES: Record<string, readonly [string, string]> = {
  'mza-trad-01': ['Sur', 'Norte'],
  'mza-trad-02': ['Sur', 'Norte'],
  'mza-trad-03': ['Norte', 'Sur'],
  'mza-trad-04': ['Sur', 'Norte'],
  'mza-trad-05': ['Norte', 'Sur'],
  'mza-trad-08': ['Sur', 'Norte'],
  'mza-trad-09': ['Este', 'Oeste'],
};

export function getDocumentedSupportFaces(canonicalId: string): DocumentedSupportFace[] | null {
  const labels = DOCUMENTED_SUPPORT_FACES[canonicalId];
  if (!labels) return null;
  return labels.map((orientation, index) => ({
    face_key: 'face-' + orientation.toLowerCase(),
    label: 'Cara ' + orientation,
    side: orientation.toLowerCase(),
    sort_order: index + 1,
  }));
}
