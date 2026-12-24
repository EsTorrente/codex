import { isOpen, subscribe } from '../components/lock/session';
import { CHANGED, repo } from '../data';
import { words } from './words';

// Translates the interface on screen. Anything she has written is left alone.
export type Lang = 'en' | 'es' | 'fr';
const locales = { en: 'en', es: 'es-CO', fr: 'fr-FR' };
const dictionary = new Map(words.trim().split('\n').map((line) => { const [en, es, fr] = line.split('|'); return [en, { es, fr }]; }));
const patterns: [RegExp, string, string][] = [
  [/^(\d+) books?$/, '$1 libro(s)', '$1 livre(s)'],
  [/^(\d+) items?$/, '$1 elemento(s)', '$1 élément(s)'],
  [/^In (\d+) days?$/, 'En $1 día(s)', 'Dans $1 jour(s)'],
  [/^(\d+) days?$/, '$1 día(s)', '$1 jour(s)'],
  [/^Overdue by (\d+) days?$/, 'Vencida hace $1 día(s)', 'En retard de $1 jour(s)'],
  [/^Storage is (\d+)% full\.$/, 'El almacenamiento está al $1 %.', 'Le stockage est plein à $1 %.'],
  [/^Remove (.+)$/, 'Quitar $1', 'Retirer $1'],
  [/^Delete (.+)$/, 'Borrar $1', 'Supprimer $1'],
];

let lang: Lang = 'en';
try { lang = (localStorage.getItem('codex:lang') as Lang) || 'en'; } catch { /* English */ }
const hers = new Set<string>();
const listeners = new Set<() => void>();

function translate(source: string) {
  const key = source.trim();
  if (lang === 'en' || !key || hers.has(key)) return source;
  const exact = dictionary.get(key)?.[lang];
  if (exact) return source.replace(key, () => exact);
  const found = patterns.find(([test]) => test.test(key));
  return found ? source.replace(key, () => key.replace(found[0], found[lang === 'es' ? 1 : 2])) : source;
}

// remembers the English behind each translation, so switching back is exact
type Memory = { en: string; shown: string };
const memory = new WeakMap<Node, Record<string, Memory>>();
function swap(node: Node, slot: string, now: string, write: (v: string) => void) {
  const saved = memory.get(node) ?? {};
  const en = saved[slot]?.shown === now ? saved[slot].en : now;
  const shown = translate(en);
  saved[slot] = { en, shown };
  memory.set(node, saved);
  if (shown !== now) write(shown);
}

const attributes = ['placeholder', 'aria-label', 'title', 'data-placeholder'];
const untouched = 'script, style, [data-no-translate], .paper:not(.rich__page)';
function walk(node: Node) {
  if (node instanceof Text) {
    if (!node.parentElement?.closest(`${untouched}, textarea, [contenteditable]`)) swap(node, 'text', node.data, (v) => { node.data = v; });
  } else if (node instanceof Element && !node.matches(untouched)) {
    for (const name of attributes) { const value = node.getAttribute(name); if (value) swap(node, name, value, (v) => node.setAttribute(name, v)); }
    if (!node.matches('textarea, [contenteditable]')) node.childNodes.forEach(walk);
  }
}

// dates are formatted with 'en' throughout the app, so send them to the chosen language
for (const name of ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString'] as const) {
  const original = Date.prototype[name];
  Date.prototype[name] = function (this: Date, locale?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
    return original.call(this, locale === 'en' || locale === 'en-US' ? locales[lang] : locale, options);
  };
}

/** Collects her own words, which must never be translated even if they match a label. */
async function learn() {
  if (!isOpen()) return;
  const lists = await Promise.all([repo.listTasks(), repo.listEntries(), repo.listBooks(), repo.listShelves(), repo.listArchive(), repo.listEvents()]);
  const own = ['title', 'name', 'text', 'author', 'series', 'description', 'tags', 'class', 'race'];
  const visit = (value: unknown, mine: boolean) => {
    if (typeof value === 'string') { if (mine) hers.add(value.trim()); }
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) visit(v, own.includes(k) || (mine && Array.isArray(value)));
  };
  visit(lists, false);
  walk(document.body);
}

new MutationObserver((changes) => {
  for (const change of changes) {
    if (change.type === 'childList') change.addedNodes.forEach(walk);
    else walk(change.target);
  }
}).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: attributes });
window.addEventListener(CHANGED, () => void learn().catch(() => {}));
subscribe(() => void learn().catch(() => {}));
document.documentElement.lang = lang;
walk(document.body);

export const getLang = () => lang;
export const onLang = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function setLang(next: Lang) {
  lang = next;
  try { localStorage.setItem('codex:lang', next); } catch { /* not remembered */ }
  document.documentElement.lang = next;
  listeners.forEach((f) => f());
  walk(document.body);
}
