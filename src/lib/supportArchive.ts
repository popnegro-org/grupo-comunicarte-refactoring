export interface ArchiveHttpResponse {
  ok: boolean;
  json: () => Promise<unknown>;
}

export interface ArchiveSupportsResult {
  archivedIds: string[];
  failedIds: string[];
}

/**
 * Archive each support independently and treat both HTTP errors and API-level
 * failures as failed operations. Failed IDs are returned for safe retry.
 */
export async function archiveSupportIds(
  ids: string[],
  archive: (id: string) => Promise<ArchiveHttpResponse>,
): Promise<ArchiveSupportsResult> {
  const results = await Promise.allSettled(ids.map(async (id) => {
    const response = await archive(id);
    const payload = await response.json().catch(() => null);
    const status = payload && typeof payload === 'object' && 'status' in payload
      ? payload.status
      : null;

    if (!response.ok || status !== 'success') {
      const message = payload && typeof payload === 'object' && 'message' in payload
        && typeof payload.message === 'string'
        ? payload.message
        : `No se pudo archivar ${id}.`;
      throw new Error(message);
    }

    return id;
  }));

  return {
    archivedIds: ids.filter((_, index) => results[index].status === 'fulfilled'),
    failedIds: ids.filter((_, index) => results[index].status === 'rejected'),
  };
}
