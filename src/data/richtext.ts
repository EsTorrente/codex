// Notes are kept as simple HTML behind a marker; older plain notes have none.
const MARK = '<!--rich-->';
const allowed = ['B', 'STRONG', 'I', 'EM', 'U', 'H2', 'H3', 'DIV', 'P', 'BR', 'SPAN', 'FONT', 'UL', 'OL', 'LI'];
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Keeps only formatting tags and text colour, so nothing else can ride along. */
function clean(node: Node): string {
  if (node.nodeType === 3) return escape(node.textContent ?? '');
  if (!(node instanceof HTMLElement)) return '';
  const inner = [...node.childNodes].map(clean).join('');
  if (['SCRIPT', 'STYLE'].includes(node.tagName)) return '';
  if (!allowed.includes(node.tagName)) return inner;
  const tag = node.tagName.toLowerCase();
  const colour = node.getAttribute('color') || node.style.color;
  const style = /^(#[0-9a-f]{3,8}|rgb\([\d, ]+\))$/i.test(colour) ? ` style="color:${colour}"` : '';
  return tag === 'br' ? '<br>' : `<${tag}${style}>${inner}</${tag}>`;
}

export function toHtml(content = '') {
  if (!content.startsWith(MARK)) return escape(content).replace(/\n/g, '<br>');
  const body = new DOMParser().parseFromString(content.slice(MARK.length), 'text/html').body;
  return [...body.childNodes].map(clean).join('');
}
export const toRich = (html: string) => MARK + html;
export function toPlain(content = '') {
  if (!content.startsWith(MARK)) return content;
  return new DOMParser().parseFromString(toHtml(content).replace(/<(br|\/div|\/p|\/h2|\/h3|\/li)>/g, '$&\n'), 'text/html').body.textContent ?? '';
}
