import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { MotionConfig } from 'motion/react';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles.css';
import './theme';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { api } from '../convex/_generated/api';
import { client } from './api';
import { AppProvider } from './store';
import { GlobalCanvas, webgl } from './three/Stage';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConvexAuthProvider
      client={client}
      api={{ refreshSession: api.auth.refreshSession, signOut: api.auth.signOut, isAuthenticated: api.auth.isAuthenticated }}
    >
      <BrowserRouter>
        <MotionConfig reducedMotion="user">
          <AppProvider>
            <App />
          </AppProvider>
          {webgl && (
            <Suspense fallback={null}>
              <GlobalCanvas />
            </Suspense>
          )}
        </MotionConfig>
      </BrowserRouter>
    </ConvexAuthProvider>
  </StrictMode>,
);
