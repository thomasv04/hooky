import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from '@convex-dev/auth/methods/username-password/react';
import { DEFAULT_MIN_PASSWORD_LENGTH } from '@convex-dev/auth/methods/username-password';
import { api as fns } from '../../convex/_generated/api';
import { api } from '../api';
import { MascotView, useFirstWelcome } from '../three/Stage';

type Step = 'email' | 'new' | 'existing';

const SPEECH: Record<Step, string> = {
  email: 'Salut, moi c’est Hooky ! Entre ton adresse e-mail pour retrouver ta progression.',
  new: 'Première connexion : choisis ton mot de passe. Il te servira sur tous tes appareils.',
  existing: 'Contente de te revoir ! Ton mot de passe ?',
};

type UserError = { error: string; minimumLength?: number; retryAfterMs?: number };

function message(e: UserError) {
  switch (e.error) {
    case 'INVALID_CREDENTIALS':
      return 'Mot de passe incorrect.';
    case 'PASSWORD_TOO_SHORT':
      return `Il faut au moins ${e.minimumLength} caractères.`;
    case 'PASSWORD_TOO_LONG':
      return 'Ce mot de passe est trop long.';
    case 'PASSWORD_TOO_COMMON':
      return 'Ce mot de passe est trop courant : choisis-en un autre.';
    case 'PASSWORD_HAS_SURROUNDING_WHITESPACE':
      return 'Pas d’espace au début ni à la fin du mot de passe.';
    case 'RATE_LIMITED':
      return `Trop d’essais. Réessaie dans ${Math.ceil((e.retryAfterMs ?? 0) / 1000)} s.`;
    default:
      return 'Connexion impossible. Réessaie dans un instant.';
  }
}

export default function Login() {
  const welcome = useFirstWelcome();
  const { signIn } = useSignInWithUsernamePassword(fns.auth);
  const { signUp } = useSignUpWithUsernamePassword(fns.auth);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const username = email.trim().toLowerCase();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      if (step === 'email') {
        const found = await api.lookup(username);
        if (found === 'unknown') setError('Cette adresse n’a pas encore accès à Hooky. Demande à la personne qui t’a invitée.');
        else setStep(found);
      } else {
        const r = step === 'new' ? await signUp({ username, password }) : await signIn({ username, password });
        // Connectée : l'appli charge ses données puis remplace cette page ; le bouton reste occupé jusque-là.
        if (r.status === 'complete') return;
        const u = r.userError as UserError;
        if (u.error === 'USERNAME_TAKEN') setStep('existing');
        if (u.error === 'USER_NOT_FOUND') setStep('new');
        setError(u.error === 'USERNAME_TAKEN' ? 'Un mot de passe existe déjà pour cette adresse.' : u.error === 'USER_NOT_FOUND' ? 'Pas encore de mot de passe : choisis-en un.' : message(u));
      }
    } catch {
      setError('Connexion impossible. Réessaie dans un instant.');
    }
    setBusy(false);
  }

  const back = () => {
    setStep('email');
    setPassword('');
    setError(null);
  };

  return (
    <div className="onboarding">
      <div className="ob-blob ob-blob-1" />
      <div className="ob-blob ob-blob-2" />
      <div className="ob-inner">
        <div className="ob-hero">
          <MascotView className="ob-mascot" clip={welcome && step === 'email' ? 'Wave' : 'Idle'} />
          <AnimatePresence mode="wait">
            <motion.div key={step} className="bubble" initial={{ opacity: 0, scale: 0.85, x: -10 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }}>
              {SPEECH[step]}
            </motion.div>
          </AnimatePresence>
        </div>

        <form className="ob-name" onSubmit={submit}>
          <label htmlFor="username" className="eyebrow">
            Ton adresse e-mail
          </label>
          {/* id/name/autocomplete fixes : les gestionnaires de mots de passe s'y retrouvent. */}
          <input id="username" name="username" type="email" className="input big" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={step !== 'email'} placeholder="lea@exemple.fr" autoComplete="username" autoFocus required />
          <AnimatePresence initial={false}>
            {step !== 'email' && (
              <motion.div key="password" className="ob-name" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <label htmlFor="password" className="eyebrow">
                  {step === 'new' ? 'Choisis ton mot de passe' : 'Ton mot de passe'}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  className="input big"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={step === 'new' ? 'new-password' : 'current-password'}
                  minLength={step === 'new' ? DEFAULT_MIN_PASSWORD_LENGTH : undefined}
                  autoFocus
                  required
                />
                {step === 'new' && <p className="muted small">Au moins {DEFAULT_MIN_PASSWORD_LENGTH} caractères.</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <motion.button className="btn btn-primary btn-block" whileTap={{ scale: 0.96 }} disabled={busy || !username || (step !== 'email' && !password)}>
            {step === 'email' ? 'Continuer' : step === 'new' ? 'Créer mon mot de passe' : 'Me connecter'}
          </motion.button>
          {step !== 'email' && (
            <button type="button" className="link-btn" onClick={back}>
              Changer d’adresse
            </button>
          )}
          {step === 'existing' && <p className="muted small">Mot de passe oublié ? Demande à la personne qui t’a invitée de le réinitialiser.</p>}
        </form>
      </div>
    </div>
  );
}
