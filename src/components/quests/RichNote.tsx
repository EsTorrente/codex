import { useEffect, useRef, type ClipboardEvent } from 'react';
import { toHtml, toRich } from '../../data/richtext';

const tools = [
  ['Title', 'formatBlock', 'h2'], ['Subtitle', 'formatBlock', 'h3'], ['Text', 'formatBlock', 'div'],
  ['B', 'bold', ''], ['I', 'italic', ''], ['U', 'underline', ''], ['• List', 'insertUnorderedList', ''],
] as const;
const colours = [['Ink', '#2f3524'], ['Forest', '#45543b'], ['Terracotta', '#a95f28'], ['Berry', '#94405a'], ['Sea', '#3b697d']] as const;

export default function RichNote({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current!.innerHTML = toHtml(value); }, []); // filled once, then the page owns it
  const changed = () => onChange(toRich(box.current!.innerHTML));
  const run = (command: string, argument = '') => { box.current!.focus(); document.execCommand(command, false, argument); changed(); };
  const paste = (e: ClipboardEvent) => { e.preventDefault(); run('insertText', e.clipboardData.getData('text/plain')); };
  return (
    <div className="rich">
      {/* pressing a tool must not drop the selected words */}
      <div className="rich__tools" role="toolbar" aria-label="Formatting" onMouseDown={(e) => e.preventDefault()}>
        {tools.map(([name, command, argument]) => <button type="button" key={name} className={`rich__${command}`} onClick={() => run(command, argument)}>{name}</button>)}
        {colours.map(([name, colour]) => <button type="button" key={name} className="rich__colour" aria-label={`${name} text`} title={name} style={{ background: colour }} onClick={() => run('foreColor', colour)} />)}
      </div>
      <div ref={box} className="paper rich__page" contentEditable role="textbox" aria-multiline aria-label="Note" data-placeholder="Start writing…" onInput={changed} onPaste={paste} />
    </div>
  );
}
