import { useEffect, useRef, useState, type ClipboardEvent } from 'react';
import { toHtml, toRich } from '../../data/richtext';

// three families, each with its own colour
const groups: [string, string, [string, string, string][]][] = [
  ['Heading style', 'heads', [['Title', 'formatBlock', 'h2'], ['Subtitle', 'formatBlock', 'h3'], ['Text', 'formatBlock', 'div']]],
  ['Emphasis', 'marks', [['B', 'bold', ''], ['I', 'italic', ''], ['U', 'underline', '']]],
  ['Lists', 'lists', [['• List', 'insertUnorderedList', '']]],
];
const colours = [['Ink', '#2f3524'], ['Forest', '#45543b'], ['Terracotta', '#a95f28'], ['Berry', '#94405a'], ['Sea', '#3b697d']] as const;
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

export default function RichNote({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string[]>([]);
  // lights up whatever applies where the cursor is
  const read = () => {
    if (!box.current?.contains(document.getSelection()?.anchorNode ?? null)) return;
    const block = String(document.queryCommandValue('formatBlock')).toLowerCase();
    setActive([
      block === 'h2' || block === 'h3' ? block : 'div',
      ...['bold', 'italic', 'underline', 'insertUnorderedList'].filter((c) => document.queryCommandState(c)),
      String(document.queryCommandValue('foreColor')),
    ]);
  };
  useEffect(() => {
    box.current!.innerHTML = toHtml(value); // filled once, then the page owns it
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, []);
  const changed = () => onChange(toRich(box.current!.innerHTML));
  const run = (command: string, argument = '') => { box.current!.focus(); document.execCommand(command, false, argument); changed(); read(); };
  const paste = (e: ClipboardEvent) => { e.preventDefault(); run('insertText', e.clipboardData.getData('text/plain')); };
  return (
    <div className="rich">
      {/* pressing a tool must not drop the selected words */}
      <div className="rich__tools" role="toolbar" aria-label="Formatting" onMouseDown={(e) => e.preventDefault()}>
        {groups.map(([label, tone, tools]) => <div className={`rich__group rich__group--${tone}`} role="group" aria-label={label} key={tone}>
          {tools.map(([name, command, argument]) => <button type="button" key={name} className={`rich__${command}`} aria-pressed={active.includes(argument || command)} onClick={() => run(command, argument)}>{name}</button>)}
        </div>)}
        <div className="rich__group rich__group--inks" role="group" aria-label="Text colour">
          {colours.map(([name, colour]) => <button type="button" key={name} className="rich__colour" aria-label={`${name} text`} aria-pressed={active.includes(rgb(colour))} title={name} style={{ background: colour }} onClick={() => run('foreColor', colour)} />)}
        </div>
      </div>
      <div ref={box} className="paper rich__page" contentEditable role="textbox" aria-multiline aria-label="Note" data-placeholder="Start writing…" onInput={changed} onPaste={paste} />
    </div>
  );
}
