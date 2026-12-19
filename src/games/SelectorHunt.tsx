import { useMemo, useState } from 'react';
import { GameLayout, GameScreen, type GameCtx, type Verdict } from './Shell';
import { LEVELS } from './selectors';

export default function SelectorHunt() {
  return <GameScreen id="selector-hunt" topic="sélecteurs CSS" count={LEVELS.length} Level={SelectorLevel} />;
}

/** Éléments attrapés par `selector` (repérés par data-k) ; `null` si le sélecteur est invalide. */
function pick(root: DocumentFragment, selector: string): Set<string> | null {
  if (!selector.trim()) return new Set();
  try {
    return new Set([...root.querySelectorAll(selector)].map((el) => el.getAttribute('data-k')!));
  } catch {
    return null;
  }
}

function SelectorLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const root = useMemo(() => {
    const t = document.createElement('template');
    t.innerHTML = level.html;
    t.content.querySelectorAll('*').forEach((el, i) => el.setAttribute('data-k', String(i)));
    return t.content;
  }, [level]);
  const want = useMemo(() => pick(root, level.solution)!, [root, level]);
  const [selector, setSelector] = useState('');
  const hit = pick(root, selector);

  function check(): Verdict {
    if (!hit) return 'Ce sélecteur n’est pas valide : vérifie la syntaxe.';
    const missing = [...want].filter((k) => !hit.has(k)).length;
    const extra = [...hit].filter((k) => !want.has(k)).length;
    if (!missing && !extra) return true;
    return [missing && `il en manque ${missing}`, extra && `${extra} de trop`].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()) + ` : ${level.tip}`;
  }

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={!!selector.trim()}
      onCheck={check}
      stage={
        <div className="stage sel-stage">
          <Tree nodes={root.childNodes} want={want} hit={hit} />
        </div>
      }
    >
      <form
        className="code-card compact sel-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (selector.trim() && !g.over) g.verify(check());
        }}
      >
        <label className="sel-line">
          <input className="sel-input" value={selector} onChange={(e) => setSelector(e.target.value)} placeholder="li.done" spellCheck={false} autoCapitalize="off" autoComplete="off" disabled={g.over} aria-label="Sélecteur CSS" autoFocus />
          <span className="tk-dim">{' { color: hooky; }'}</span>
        </label>
      </form>
      <p className="muted small">{hit === null ? 'Sélecteur invalide…' : `${hit.size} élément${hit.size > 1 ? 's' : ''} sélectionné${hit.size > 1 ? 's' : ''} · cible : ${want.size}`}</p>
    </GameLayout>
  );
}

function Tree({ nodes, want, hit }: { nodes: NodeListOf<ChildNode>; want: Set<string>; hit: Set<string> | null }) {
  return (
    <>
      {[...nodes].map((node, i) => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent?.trim() ? <span key={i} className="sel-text">{node.textContent.trim()}</span> : null;
        if (!(node instanceof Element)) return null;
        const k = node.getAttribute('data-k')!;
        const attrs = [...node.attributes].filter((a) => a.name !== 'data-k').map((a) => (a.value ? ` ${a.name}="${a.value}"` : ` ${a.name}`)).join('');
        return (
          <div key={i} className={`sel-el ${want.has(k) ? 'want' : ''} ${hit?.has(k) ? 'hit' : ''}`}>
            <code className="sel-tag">{`<${node.tagName.toLowerCase()}${attrs}>`}</code>
            {node.childNodes.length > 0 && (
              <div className="sel-kids">
                <Tree nodes={node.childNodes} want={want} hit={hit} />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
