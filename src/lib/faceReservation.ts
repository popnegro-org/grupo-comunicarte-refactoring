export type FaceReservationInput = {
  disponibilidad: 'disponible' | 'reservado';
  from?: string;
  until?: string;
};

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function buildFaceReservationMetadata(
  current: Record<string, unknown> | null | undefined,
  input: FaceReservationInput,
): Record<string, unknown> {
  const metadata = { ...(current || {}) };
  if (input.disponibilidad === 'reservado') {
    if (typeof input.from !== 'string' || typeof input.until !== 'string' || !input.from || !input.until) {
      throw new Error('Para reservar una cara, completá Desde y Hasta.');
    }
    if (!isCalendarDate(input.from) || !isCalendarDate(input.until) || input.until < input.from) {
      throw new Error('El período de reserva no es válido.');
    }
    metadata.availability = 'reservado';
    metadata.reserved_from = input.from;
    metadata.reserved_until = input.until;
    return metadata;
  }
  if (input.disponibilidad !== 'disponible') throw new Error('Disponibilidad de cara inválida.');
  metadata.availability = 'disponible';
  delete metadata.reserved_from;
  delete metadata.reserved_until;
  return metadata;
}
