import { useCallback, useEffect, useState } from 'react';
import { CHANGED, repo } from '.';
import type { Archive } from './types';

export function useArchive() {
  const [all, setAll] = useState<Archive[]>();
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    // old "document" records live on as lore entries, so nothing is lost
    repo.listArchive().then((list) => setAll(list.map((r) => (r.kind === 'doc' ? { ...r, kind: 'lore' } : r))), () => setError(true));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);
  return { all, error };
}

export interface Edge { a: string; b: string; label: string }

/** One line per connected pair, however the pair was stored. */
export function edgesOf(all: Archive[]) {
  const ids = new Set(all.map((r) => r.id));
  const found = new globalThis.Map<string, Edge>();
  for (const r of all) for (const to of r.links) {
    if (!ids.has(to) || to === r.id) continue;
    const key = [r.id, to].sort().join();
    const label = r.labels?.[to] ?? '';
    if (!found.has(key) || label) found.set(key, { a: r.id, b: to, label });
  }
  return [...found.values()];
}

export async function setLabel(all: Archive[], { a, b }: Edge, label: string) {
  for (const r of all.filter((x) => x.id === a || x.id === b)) {
    const other = r.id === a ? b : a;
    const labels = { ...r.labels };
    delete labels[other];
    if (r.id === a && label) labels[other] = label;
    await repo.saveArchive({ ...r, labels });
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The record with every connection held on itself, ready to be edited. */
export function connected(all: Archive[], r: Archive): Archive {
  const mine = edgesOf(all).filter((e) => e.a === r.id || e.b === r.id);
  const other = (e: Edge) => (e.a === r.id ? e.b : e.a);
  return mine.length ? { ...r, links: mine.map(other), labels: Object.fromEntries(mine.map((e) => [other(e), e.label])) } : r;
}

export async function saveRecord(all: Archive[], d: Archive) {
  const now = new Date().toISOString();
  const saved = { ...d, created: d.created ?? now, updated: now };
  await repo.saveArchive(saved);
  // this record now holds each pair and its label, so tidy the other side
  for (const r of all) if (r.id !== d.id && (r.links.includes(d.id) || r.labels?.[d.id])) {
    const labels = { ...r.labels };
    delete labels[d.id];
    await repo.saveArchive({ ...r, labels, links: r.links.filter((x) => x !== d.id) });
  }
  window.dispatchEvent(new Event(CHANGED));
  return saved;
}
