import { useState } from 'react';
import { Mail, Lock, LogIn, ArrowRight, ShieldCheck, Eye, EyeOff, ArrowLeft, Sparkles, X } from 'lucide-react';
import { View } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface LoginProps {
  setView: (view: View) => void;
}

export default function Login({ setView }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || data.error || 'Failed to login');
      }

      login(data.token, data.user);
      setView('dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setDemoLoading(true);
    const demoEmail = 'demo@repoguard.dev';
    const demoPass = 'RepoGuardDemo2026!';
    try {
      // Ensure demo account exists on server (registers if fresh Render instance)
      await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Demo Reviewer', email: demoEmail, password: demoPass })
      }).catch(() => {});

      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: demoPass })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Demo sign-in unavailable');
      login(data.token, data.user);
      setView('dashboard');
    } catch (err: any) {
      setError(err.message || 'Could not start demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-background py-10 px-4">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

      <button
        onClick={() => setView('landing')}
        className="absolute top-4 left-4 sm:top-6 sm:left-6 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-on-surface-variant hover:text-primary transition-colors cursor-pointer z-20"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" /> Back to Home
      </button>

      <div className="w-full max-w-md p-5 sm:p-8 glass-panel border border-white/10 rounded-2xl relative z-10 animate-view-in mt-8 sm:mt-0">
        <div className="flex flex-col items-center mb-6 sm:mb-8">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center mb-3 sm:mb-4">
            <ShieldCheck className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1.5 sm:mb-2">Welcome Back</h2>
          <p className="text-gray-400 text-xs sm:text-sm">Sign in to RepoGuard to continue</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-primary/60 transition-colors"
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between ml-1">
              <label className="text-sm font-medium text-gray-300">Password</label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-primary hover:text-primary/80 transition-colors cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-11 text-white focus:outline-none focus:border-primary/60 transition-colors"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="w-full bg-primary-container hover:bg-primary-container/90 text-white font-bold rounded-xl py-3 mt-4 transition-all flex items-center justify-center gap-2 disabled:opacity-70 shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:shadow-[0_0_25px_rgba(37,99,235,0.6)] hover:-translate-y-0.5 cursor-pointer"
          >
            {loading ? (
              <span className="animate-spin inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-xs text-gray-500 uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading || demoLoading}
          className="w-full bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold rounded-xl py-2.5 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
        >
          <Sparkles size={16} />
          {demoLoading ? 'Preparing Demo Workspace...' : '1-Click Instant Demo Workspace'}
        </button>

        <div className="mt-7 text-center">
          <p className="text-sm text-gray-400">
            Don't have an account?{' '}
            <button onClick={() => setView('register')} className="text-primary hover:text-primary/80 font-medium inline-flex items-center gap-1 transition-colors cursor-pointer">
              Create one <ArrowRight className="w-4 h-4" />
            </button>
          </p>
        </div>
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-2xl w-full max-w-sm p-6 relative shadow-2xl">
            <button onClick={() => setShowForgotModal(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={18} />
            </button>
            <h3 className="text-lg font-bold text-on-surface mb-2">Account Recovery</h3>
            <p className="text-sm text-on-surface-variant mb-4">
              For fast access during evaluation, you can create a new account or click <strong>1-Click Instant Demo Workspace</strong> directly on the login screen.
            </p>
            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2 bg-primary-container text-white rounded-lg text-sm font-bold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
