import { useSyncExternalStore } from 'react';
import { getLang, onLang, setLang } from '../i18n';

const choices = [['en', 'English'], ['es', 'Español'], ['fr', 'Français']] as const;
export const useLang = () => useSyncExternalStore(onLang, getLang);

export default function LanguageSwitch() {
  const lang = useLang();
  return (
    <div className="langswitch" role="group" aria-label="Language" data-no-translate>
      {choices.map(([code, name]) => <button type="button" key={code} aria-pressed={lang === code} aria-label={name} title={name} onClick={() => setLang(code)}>{code.toUpperCase()}</button>)}
    </div>
  );
}
