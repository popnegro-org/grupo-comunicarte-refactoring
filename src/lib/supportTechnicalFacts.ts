export interface SupportFaceRecord {
  active?: boolean | null;
}

export function withSupportFaceCount<T extends { caras?: number | null }>(
  technical: T | null | undefined,
  faces: SupportFaceRecord[],
): T | (T & { caras: number }) | null {
  const activeFaceCount = faces.filter((face) => face.active !== false).length;
  const declaredFaceCount = Number(technical?.caras) || 0;
  const faceCount = Math.max(activeFaceCount, declaredFaceCount);
  if (faceCount === 0) return technical ?? null;
  return { ...(technical || {} as T), caras: faceCount } as T & { caras: number };
}
