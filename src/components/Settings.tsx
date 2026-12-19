import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useOverlay } from '../three/Stage';
import { setTheme, useTheme, type ThemePref } from '../theme';
import { Icon } from '../icons';

const THEMES: [ThemePref, string][] = [
  ['auto', 'Auto'],
  ['light', 'Clair'],
  ['dark', 'Sombre'],
];

export function ThemeSwitch({ id }: { id: string }) {
  const theme = useTheme();
  return (
    <div className="segmented" role="radiogroup" aria-label="Thème">
      {THEMES.map(([value, label]) => (
        <button key={value} role="radio" aria-checked={theme === value} className={theme === value ? 'on' : ''} onClick={() => setTheme(value)}>
          {theme === value && <motion.span layoutId={`theme-${id}`} className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Bouton « Paramètres » : ouvre une fenêtre avec le choix du thème. */
export function SettingsButton({ variant = 'icon' }: { variant?: 'icon' | 'link' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={variant === 'icon' ? 'icon-btn' : 'side-link settings-link'} aria-label="Paramètres" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="settings" />
        {variant === 'link' && <span>Paramètres</span>}
      </button>
      {/* Portail : la barre latérale (sticky) crée un contexte d'empilement qui couperait la fenêtre. */}
      {createPortal(<AnimatePresence>{open && <SettingsModal onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)}
    </>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  useOverlay(true);
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <motion.div
        className="modal-card settings-card"
        role="dialog"
        aria-modal="true"
        aria-label="Paramètres"
        initial={{ scale: 0.9, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row-between settings-head">
          <h2>Paramètres</h2>
          <button className="icon-btn" aria-label="Fermer" onClick={onClose} autoFocus>
            <Icon name="close" />
          </button>
        </div>
        <p className="eyebrow">Thème</p>
        <ThemeSwitch id="modal" />
        <p className="muted small">« Auto » suit le réglage de ton téléphone ou de ton ordinateur.</p>
      </motion.div>
    </motion.div>
  );
}
