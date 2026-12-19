import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { api, type ChatMessage } from '../api';
import { useApp } from '../store';
import { MascotView } from '../three/Stage';
import { Icon } from '../icons';
import { Md } from '../ui';

const MODES = [
  ['normal', 'Normal'],
  ['simple', 'Simple'],
  ['expert', 'Expert'],
] as const;

type Props = {
  lessonId?: string;
  intro: string;
  suggestions?: string[];
  /** Question envoyée depuis l'extérieur (chips de la leçon). */
  prompt?: { text: string; id: number };
  big?: boolean;
  layer?: 'page' | 'overlay';
};

export function ChatPanel({ lessonId, intro, suggestions = [], prompt, big, layer }: Props) {
  const { gemini } = useApp();
  const [mode, setMode] = useState<(typeof MODES)[number][0]>('normal');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);
  useEffect(() => {
    if (prompt) send(prompt.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt?.id]);

  async function send(text: string) {
    text = text.trim();
    if (!text || streaming) return;
    setInput('');
    setError('');
    const history: ChatMessage[] = [...messages, { role: 'user', text }];
    setMessages([...history, { role: 'model', text: '' }]);
    setStreaming(true);
    abort.current = new AbortController();
    try {
      for await (const chunk of api.chat(history, mode, lessonId, abort.current.signal)) {
        setMessages((m) => [...m.slice(0, -1), { role: 'model', text: m.at(-1)!.text + chunk }]);
      }
    } catch (e) {
      if (!abort.current.signal.aborted) {
        setError((e as Error).message);
        setMessages((m) => (m.at(-1)?.text ? m : m.slice(0, -1)));
      }
    } finally {
      setStreaming(false);
    }
  }

  const waiting = streaming && !messages.at(-1)?.text;
  // Think seulement si la réponse tarde (> 700 ms) ; minuterie annulée dès que le texte arrive.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setSlow(true), 700);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [waiting]);
  // Present : au premier affichage, Hooky désigne l'aide à droite de son image.
  const clip = waiting ? (slow ? 'Think' : 'Idle') : streaming ? 'Talk' : messages.length ? 'Idle' : 'Present';

  return (
    <div className={`chat ${big ? 'chat-big' : ''}`}>
      <header className="chat-head">
        <MascotView className="chat-mascot" layer={layer} clip={clip} loop={clip === 'Think' || clip === 'Talk' || clip === 'Idle'} />
        <div>
          <strong>Hooky</strong>
          <small>Assistant · propulsé par Gemini</small>
        </div>
      </header>
      <div className="segmented" role="tablist">
        {MODES.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} className={mode === id ? 'on' : ''} onClick={() => setMode(id)}>
            {mode === id && <motion.span layoutId={`mode-${big ? 'b' : 's'}`} className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="chat-log" ref={scroller}>
        <div className="msg model">
          <Md text={gemini ? intro : 'Je suis en veille : ajoute `GEMINI_API_KEY` dans le fichier `.env` du serveur, puis relance-le, et je pourrai te répondre.'} />
        </div>
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div key={i} className={`msg ${m.role}`} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}>
              {m.text ? <Md text={m.text} /> : <span className="typing"><i /><i /><i /></span>}
            </motion.div>
          ))}
        </AnimatePresence>
        {error && <p className="chat-error">{error}</p>}
      </div>

      {gemini && suggestions.length > 0 && (
        <div className="chips chat-chips">
          {suggestions.map((s) => (
            <motion.button key={s} whileTap={{ scale: 0.94 }} className="chip soft" onClick={() => send(s)} disabled={streaming}>
              {s}
            </motion.button>
          ))}
        </div>
      )}
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <Icon name="spark" className="chat-input-icon" />
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Demande à Hooky…" disabled={!gemini} aria-label="Question pour Hooky" />
        <motion.button whileTap={{ scale: 0.9 }} className="icon-btn send" disabled={!input.trim() || streaming || !gemini} aria-label="Envoyer">
          <Icon name="send" size={18} />
        </motion.button>
      </form>
    </div>
  );
}
