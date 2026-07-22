export function normalizeFreetourIds(value: unknown) {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value
        .map(String)
        .map((id) => id.trim())
        .filter(Boolean)
    ),
  ];
}

export function getTripFreetourIds(data: Record<string, unknown>) {
  const freetourIds = normalizeFreetourIds(data.freetourIds);

  if (freetourIds.length > 0) return freetourIds;
  if (data.freetourId) return [String(data.freetourId)];
  if (data.officialAudioGuideId) return [String(data.officialAudioGuideId)];
  return [];
}

export function getFreetourIdsFromFormData(data: FormData) {
  return normalizeFreetourIds(data.getAll('freetourIds'));
}
