// Name of Bihar's Chief Minister for the roadside board.
// Read live from Wikidata; the fallback shows when that fails.
// Wikidata is publicly editable: set OVERRIDE if you ever need to force a name.
const OVERRIDE = '';
export const FALLBACK = 'सम्राट चौधरी'; // in office since April 2026

const api = (params) => fetch(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ ...params, format: 'json', origin: '*' })}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json());

export async function chiefMinister() {
  if (OVERRIDE) return OVERRIDE;
  try {
    const claims = (await api({ action: 'wbgetclaims', entity: 'Q1165', property: 'P6' })).claims.P6;
    const open = claims.filter((c) => c.rank !== 'deprecated' && !c.qualifiers?.P582); // no end date
    const started = (c) => c.qualifiers?.P580?.[0]?.datavalue?.value?.time ?? '';
    const best = open.find((c) => c.rank === 'preferred') ?? open.sort((a, b) => started(b).localeCompare(started(a)))[0];
    const id = best.mainsnak.datavalue.value.id;
    const labels = (await api({ action: 'wbgetentities', ids: id, props: 'labels', languages: 'hi|en' })).entities[id].labels;
    return labels.hi?.value ?? labels.en?.value ?? FALLBACK;
  } catch {
    return FALLBACK;
  }
}
