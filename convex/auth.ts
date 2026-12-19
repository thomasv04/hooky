import { components, internal } from './_generated/api';
import { setupConvexAuth } from '@convex-dev/auth/server';
import { setupUsernamePassword } from '@convex-dev/auth/methods/username-password/server';

// Identifiant = adresse e-mail (en minuscules), sans e-mail de validation : seules les adresses invitées ont accès aux données (convex/lib.ts).
const auth = setupConvexAuth({ component: components.auth, usersTable: 'accounts' });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { signUpWithUsernamePassword, signInWithUsernamePassword, changePassword } = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({ createUser: internal.users.createAccount });
