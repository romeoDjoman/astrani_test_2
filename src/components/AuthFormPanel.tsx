import React, { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Locale } from '../types/astrani';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'signup' | 'reset';

interface AuthFormPanelProps {
  locale: Locale;
  compact?: boolean;
  onSuccess?: () => void;
  titleOverride?: string;
  subtitleOverride?: string;
}

function getFriendlyAuthMessage(code: string | undefined, locale: Locale): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return locale === 'fr'
        ? 'Adresse e-mail ou mot de passe incorrect.'
        : 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return locale === 'fr'
        ? 'Un compte existe déjà avec cette adresse e-mail. Essayez de vous connecter.'
        : 'An account already exists with this email. Please sign in instead.';
    case 'auth/weak-password':
      return locale === 'fr'
        ? 'Le mot de passe doit contenir au moins 6 caractères.'
        : 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return locale === 'fr'
        ? 'Veuillez saisir une adresse e-mail valide.'
        : 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return locale === 'fr'
        ? 'Trop de tentatives. Patientez quelques minutes avant de réessayer.'
        : 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/operation-not-allowed':
      return locale === 'fr'
        ? 'La connexion par e-mail/mot de passe n’est pas encore activée dans Firebase Console → Authentication → Sign-in method → Email/Password. Activez-la ou utilisez Google.'
        : 'Email/password sign-in is not yet enabled in Firebase Console → Authentication → Sign-in method → Email/Password. Enable it or use Google.';
    case 'auth/popup-blocked':
      return locale === 'fr'
        ? 'La fenêtre Google a été bloquée. Autorisez les pop-ups puis réessayez.'
        : 'The Google sign-in popup was blocked. Please allow pop-ups and try again.';
    default:
      return locale === 'fr'
        ? `Authentification impossible pour le moment${code ? ` (${code})` : ''}.`
        : `Unable to authenticate right now${code ? ` (${code})` : ''}.`;
  }
}

export function AuthFormPanel({
  locale,
  compact = false,
  onSuccess,
  titleOverride,
  subtitleOverride,
}: AuthFormPanelProps) {
  const {
    signIn,
    signInWithEmailPassword,
    signUpWithEmailPassword,
    sendPasswordReset,
    authError,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setInfoMsg(null);
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    clearAuthError();

    const cleanedEmail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanedEmail)) {
      setErrorMsg(
        locale === 'fr'
          ? 'Veuillez saisir une adresse e-mail valide.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setErrorMsg(
        locale === 'fr'
          ? 'Le mot de passe doit contenir au moins 6 caractères.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signInWithEmailPassword(cleanedEmail, password);
        if (!res.ok) {
          setErrorMsg(getFriendlyAuthMessage(res.errorCode, locale));
        } else {
          onSuccess?.();
        }
      } else if (mode === 'signup') {
        if (!fullName.trim()) {
          setErrorMsg(
            locale === 'fr' ? 'Veuillez indiquer votre nom complet.' : 'Please enter your full name.'
          );
          return;
        }
        const res = await signUpWithEmailPassword(cleanedEmail, password, fullName.trim());
        if (!res.ok) {
          setErrorMsg(getFriendlyAuthMessage(res.errorCode, locale));
        } else {
          setInfoMsg(
            locale === 'fr'
              ? 'Compte créé ! Un e-mail de vérification vient de vous être envoyé.'
              : 'Account created! A verification email has been sent to you.'
          );
          onSuccess?.();
        }
      } else {
        const res = await sendPasswordReset(cleanedEmail);
        if (!res.ok) {
          setErrorMsg(getFriendlyAuthMessage(res.errorCode, locale));
        } else {
          setInfoMsg(
            locale === 'fr'
              ? 'Si un compte existe pour cet e-mail, un lien de réinitialisation vous a été envoyé.'
              : 'If an account exists for this email, a password reset link has been sent.'
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const ok = await signIn();
    if (ok) onSuccess?.();
  };

  const displayedAuthError =
    authError?.code === 'auth/unauthorized-domain'
      ? locale === 'fr'
        ? `Connexion Google bloquée sur ce domaine. Ajoutez « ${authError.domain} » dans Firebase Console → Authentication → Settings → Authorized domains (projet ${authError.projectId}).`
        : `Google sign-in is not authorized for this domain yet. Add "${authError.domain}" in Firebase Console → Authentication → Settings → Authorized domains (project ${authError.projectId}).`
      : authError
      ? getFriendlyAuthMessage(authError.code, locale)
      : null;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {!compact && (
        <div className="text-center space-y-2">
          <h1 className="font-display text-[32px] sm:text-[38px] leading-tight text-[#38251A]">
            {titleOverride ||
              (mode === 'signup'
                ? locale === 'fr'
                  ? 'Créer votre compte'
                  : 'Create your account'
                : mode === 'reset'
                ? locale === 'fr'
                  ? 'Mot de passe oublié'
                  : 'Reset password'
                : locale === 'fr'
                ? 'Votre espace client Astrani'
                : 'Your Astrani Account')}
          </h1>
          <p className="text-[14.5px] text-[#63554A] max-w-md mx-auto leading-relaxed">
            {subtitleOverride ||
              (locale === 'fr'
                ? 'Connectez-vous pour suivre vos commandes, retrouver vos factures, enregistrer vos adresses et vos favoris.'
                : 'Sign in to track orders, download invoices, save addresses, and sync your wishlist.')}
          </p>
        </div>
      )}

      {/* Mode segmented toggle */}
      {mode !== 'reset' && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#EFE8DC]">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 px-4 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#38251A] text-[#FAF6EE]'
                : 'text-[#63554A] hover:text-[#38251A]'
            }`}
          >
            {locale === 'fr' ? 'Connexion' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2 px-4 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#38251A] text-[#FAF6EE]'
                : 'text-[#63554A] hover:text-[#38251A]'
            }`}
          >
            {locale === 'fr' ? 'Inscription' : 'Create account'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        {mode === 'signup' && (
          <label className="flex flex-col gap-2 text-[13px]">
            <span className="font-medium text-[#38251A]">
              {locale === 'fr' ? 'Nom complet' : 'Full name'}
            </span>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={locale === 'fr' ? 'Ex. Awa Kouamé' : 'E.g. Jane Doe'}
              className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-4 py-2.5 text-[14px] text-[#241913] focus:outline-none focus:border-[#965A2B]"
            />
          </label>
        )}

        <label className="flex flex-col gap-2 text-[13px]">
          <span className="font-medium text-[#38251A]">
            {locale === 'fr' ? 'Adresse e-mail' : 'Email address'}
          </span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={locale === 'fr' ? 'vous@exemple.com' : 'you@example.com'}
            className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-4 py-2.5 text-[14px] text-[#241913] focus:outline-none focus:border-[#965A2B]"
          />
        </label>

        {mode !== 'reset' && (
          <label className="flex flex-col gap-2 text-[13px]">
            <span className="flex items-center justify-between gap-2 font-medium text-[#38251A]">
              <span>{locale === 'fr' ? 'Mot de passe' : 'Password'}</span>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[12px] font-normal text-[#965A2B] hover:text-[#38251A] underline underline-offset-2 cursor-pointer"
                >
                  {locale === 'fr' ? 'Mot de passe oublié ?' : 'Forgot password?'}
                </button>
              )}
            </span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] pl-4 pr-11 py-2.5 text-[14px] text-[#241913] focus:outline-none focus:border-[#965A2B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? locale === 'fr'
                      ? 'Masquer le mot de passe'
                      : 'Hide password'
                    : locale === 'fr'
                    ? 'Afficher le mot de passe'
                    : 'Show password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#63554A] hover:text-[#38251A] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>
        )}

        {(errorMsg || displayedAuthError) && (
          <div
            role="alert"
            className="rounded-2xl bg-[#965A2B]/10 px-4 py-3 text-[12.5px] leading-relaxed text-[#5C2D12]"
          >
            {errorMsg || displayedAuthError}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="rounded-2xl bg-[#EFE8DC] px-4 py-3 text-[12.5px] leading-relaxed text-[#38251A]"
          >
            {infoMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[14px] font-medium hover:bg-[#965A2B] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {mode === 'login'
              ? locale === 'fr'
                ? 'Se connecter'
                : 'Sign in'
              : mode === 'signup'
              ? locale === 'fr'
                ? 'Créer mon compte'
                : 'Create account'
              : locale === 'fr'
              ? 'Envoyer le lien de réinitialisation'
              : 'Send reset link'}
          </span>
        </button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full text-center text-[12.5px] text-[#63554A] hover:text-[#38251A] underline underline-offset-2 cursor-pointer"
          >
            {locale === 'fr' ? 'Retour à la connexion' : 'Back to sign in'}
          </button>
        )}
      </form>

      <div className="flex items-center gap-3 text-[12px] text-[#8E7F72]">
        <span className="flex-1 h-px bg-[#38251A]/10" />
        <span>{locale === 'fr' ? 'ou' : 'or'}</span>
        <span className="flex-1 h-px bg-[#38251A]/10" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        className="w-full inline-flex items-center justify-center gap-3 px-6 py-3 rounded-full bg-white border border-[#38251A]/15 text-[#38251A] text-[13.5px] font-medium hover:bg-[#EFE8DC] transition-colors cursor-pointer"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>{locale === 'fr' ? 'Continuer avec Google' : 'Continue with Google'}</span>
      </button>
    </div>
  );
}
