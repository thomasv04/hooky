import { Fragment, type ReactNode } from 'react';
import { Highlight, type PrismTheme } from 'prism-react-renderer';
import { motion } from 'motion/react';

/** Markdown minimal : **gras**, `code`, listes « - », blocs ``` . Aucun HTML injecté. */
export function Md({ text }: { text: string }) {
  const parts = text.split(/```(\w*)\n?([\s\S]*?)(?:```|$)/g);
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    out.push(...blocks(parts[i], i));
    if (parts[i + 2] !== undefined) out.push(<CodeBlock key={`c${i}`} code={parts[i + 2].trimEnd()} lang={parts[i + 1] || 'jsx'} compact />);
  }
  return <>{out}</>;
}

function blocks(text: string, k: number) {
  return text
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p, i) => {
      const lines = p.split('\n');
      if (lines.every((l) => /^\s*([-*]|\d+\.)\s/.test(l)))
        return (
          <ul key={`${k}-${i}`}>
            {lines.map((l, j) => (
              <li key={j}>{inline(l.replace(/^\s*([-*]|\d+\.)\s/, ''))}</li>
            ))}
          </ul>
        );
      return (
        <p key={`${k}-${i}`}>
          {lines.map((l, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(l)}
            </Fragment>
          ))}
        </p>
      );
    });
}

export function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((s, i) =>
    s.startsWith('**') && s.endsWith('**') && s.length > 4 ? (
      <strong key={i}>{s.slice(2, -2)}</strong>
    ) : s.startsWith('`') && s.endsWith('`') && s.length > 2 ? (
      <code key={i} className="inline-code">
        {s.slice(1, -1)}
      </code>
    ) : (
      s
    ),
  );
}

const theme: PrismTheme = {
  plain: { color: '#e6ecff', backgroundColor: 'transparent' },
  styles: [
    { types: ['comment'], style: { color: '#6f7cab', fontStyle: 'italic' } },
    { types: ['keyword', 'operator'], style: { color: '#ff8fc6' } },
    { types: ['function', 'class-name'], style: { color: '#7cf3ff' } },
    { types: ['string', 'template-string', 'attr-value'], style: { color: '#ffd166' } },
    { types: ['tag'], style: { color: '#ff8fb1' } },
    { types: ['attr-name', 'property'], style: { color: '#a6c8ff' } },
    { types: ['number', 'boolean'], style: { color: '#ffb38a' } },
    { types: ['punctuation'], style: { color: '#9aa7d4' } },
  ],
};

const PRISM_LANG: Record<string, string> = { twig: 'markup', html: 'markup', php: 'js', js: 'jsx', ts: 'tsx' };

type CodeProps = { code: string; lang?: string; label?: string; file?: string; tone?: 'legacy' | 'react'; compact?: boolean; highlight?: (line: string) => boolean };

export function CodeBlock({ code, lang = 'jsx', label, file, tone = 'react', compact, highlight }: CodeProps) {
  return (
    <div className={`code-card tone-${tone} ${compact ? 'compact' : ''}`}>
      {(label || file) && (
        <div className="code-head">
          {label && <span className="code-label">{label}</span>}
          {file && <span className="code-file">{file}</span>}
        </div>
      )}
      <Highlight code={code} language={PRISM_LANG[lang] ?? lang} theme={theme}>
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre className="code-pre">
            {tokens.map((line, i) => {
              const text = line.map((t) => t.content).join('');
              return (
                <div key={i} {...getLineProps({ line })} className={`code-line ${highlight?.(text) ? 'hl' : ''}`}>
                  {!compact && <span className="ln">{i + 1}</span>}
                  <span>
                    {line.map((token, j) => (
                      <span key={j} {...getTokenProps({ token })} />
                    ))}
                  </span>
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`progress ${className}`} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="progress-fill" initial={false} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
    </div>
  );
}

/** Animation d'entrée en cascade pour les listes de cartes. */
export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } },
  item: { hidden: { opacity: 0, y: 18, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 260, damping: 24 } } },
};
