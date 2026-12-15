import { useState } from 'react';
import { ShieldCheck, Github, Users, ArrowRight, CheckCircle2, ChevronRight, X, Plus } from 'lucide-react';
import { View } from '../types';
import { useAuth } from '../contexts/AuthContext';
import ShaderBackground from '../components/ShaderBackground';

interface OnboardingProps {
  setView: (view: View) => void;
}

export default function Onboarding({ setView }: OnboardingProps) {
  const [step, setStep] = useState(1);
  const { user, token, refreshUser } = useAuth();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [inviteInput, setInviteInput] = useState('');
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(false);

  const roles = [
    { id: 'dev', name: 'Developer', desc: 'I write code and want to catch issues early.' },
    { id: 'sec', name: 'Security Engineer', desc: 'I manage security policies and audits.' },
    { id: 'lead', name: 'Team Lead', desc: 'I oversee projects and team metrics.' },
  ];

  const handleAddInvite = () => {
    const email = inviteInput.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    if (!invitedEmails.includes(email)) {
      setInvitedEmails(prev => [...prev, email]);
    }
    setInviteInput('');
  };

  const handleNext = async () => {
    if (step === 1 && selectedRole && token) {
      fetch('/api/me/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ preferences: JSON.stringify({ role: selectedRole }) })
      }).catch(() => {});
    }

    if (step < 3) {
      setStep(step + 1);
    } else {
      setFinishing(true);
      if (token && invitedEmails.length > 0) {
        await Promise.all(
          invitedEmails.map(email =>
            fetch('/api/organizations/invite', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ email, role: 'member' })
            }).catch(() => {})
          )
        );
      }
      setFinishing(false);
      setView('dashboard');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden bg-background py-10">
      <div className="absolute inset-0 z-0 opacity-40">
        <ShaderBackground />
      </div>

      <div className="relative z-10 w-full max-w-2xl px-4 flex flex-col items-center">

        <div className="w-full flex items-center justify-center mb-10 gap-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${step >= i ? 'bg-primary text-background' : 'bg-surface-variant text-on-surface-variant'}`}>
                {step > i ? <CheckCircle2 size={16} /> : i}
              </div>
              {i < 3 && (
                <div className={`w-16 h-1 rounded-full mx-2 transition-colors ${step > i ? 'bg-primary' : 'bg-surface-variant'}`} />
              )}
            </div>
          ))}
        </div>

        <div className="w-full glass-panel border border-white/10 rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-12 shadow-2xl relative bg-surface-container-low/80 backdrop-blur-md">
          {step === 1 && (
            <div className="flex flex-col items-center text-center animate-view-in">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center mb-4 sm:mb-6">
                <ShieldCheck className="w-7 h-7 sm:w-10 sm:h-10 text-primary" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">Welcome to RepoGuard, {user?.name || 'Developer'}!</h1>
              <p className="text-gray-400 text-sm sm:text-lg mb-6 sm:mb-8 max-w-md mx-auto">
                Let's get your workspace set up so you can start securing your code in minutes. How do you describe your role?
              </p>

              <div className="w-full flex flex-col gap-3 sm:gap-4 mb-6 sm:mb-8">
                {roles.map(r => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRole(r.id)}
                    className={`text-left p-3.5 sm:p-4 rounded-xl border transition-all flex items-center gap-3 sm:gap-4 cursor-pointer ${selectedRole === r.id ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(37,99,235,0.2)]' : 'border-outline-variant/30 hover:border-outline-variant bg-surface-container-lowest/50'}`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${selectedRole === r.id ? 'border-primary' : 'border-outline-variant'}`}>
                      {selectedRole === r.id && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                    </div>
                    <div>
                      <h3 className={`font-bold text-sm sm:text-base ${selectedRole === r.id ? 'text-primary' : 'text-on-surface'}`}>{r.name}</h3>
                      <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 sm:mt-1">{r.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={handleNext}
                disabled={!selectedRole}
                className="w-full sm:w-auto px-8 bg-primary-container hover:bg-primary-container/90 text-white font-bold rounded-xl py-3 sm:py-3.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer text-sm sm:text-base"
              >
                Continue <ArrowRight className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col items-center text-center animate-view-in">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-surface-variant flex items-center justify-center mb-4 sm:mb-6">
                <Github className="w-7 h-7 sm:w-10 sm:h-10 text-on-surface" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">Connect your Codebase</h1>
              <p className="text-gray-400 text-sm sm:text-lg mb-6 sm:mb-8 max-w-md mx-auto">
                Link your GitHub workspace to sync demo repositories and enable pull request scanning.
              </p>

              <div className="w-full max-w-sm mb-6 sm:mb-8">
                {user?.githubLinked ? (
                  <div className="p-4 rounded-xl border border-success/30 bg-success/10 flex flex-col items-center justify-center gap-3">
                    <CheckCircle2 className="text-success w-7 h-7 sm:w-8 sm:h-8" />
                    <p className="font-bold text-success text-sm sm:text-base">GitHub Connected Successfully!</p>
                  </div>
                ) : (
                  <button
                    onClick={async () => {
                      await fetch('/api/auth/github/callback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify({ code: "mock_code" })
                      });
                      await refreshUser();
                    }}
                    className="w-full flex items-center justify-center gap-3 bg-[#2ea043] text-white px-6 py-3.5 sm:py-4 rounded-xl font-bold hover:bg-[#2c974b] transition-colors shadow-lg cursor-pointer text-sm sm:text-base"
                  >
                    <Github className="w-5 h-5 sm:w-6 sm:h-6" />
                    Sync with GitHub
                  </button>
                )}

                {!user?.githubLinked && (
                  <button onClick={() => setStep(3)} className="mt-4 text-sm text-on-surface-variant hover:text-white transition-colors cursor-pointer">
                    Skip for now
                  </button>
                )}
              </div>

              {user?.githubLinked && (
                <button
                  onClick={handleNext}
                  className="w-full sm:w-auto px-8 bg-primary-container hover:bg-primary-container/90 text-white font-bold rounded-xl py-3.5 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
                >
                  Continue <ArrowRight size={18} />
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center text-center animate-view-in">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-gradient-to-br from-secondary/20 to-secondary/5 border border-secondary/20 flex items-center justify-center mb-4 sm:mb-6">
                <Users className="w-7 h-7 sm:w-10 sm:h-10 text-secondary" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">Invite your Team</h1>
              <p className="text-gray-400 text-sm sm:text-lg mb-6 sm:mb-8 max-w-md mx-auto">
                Security is a team effort. Add colleagues to collaborate on findings and policies.
              </p>

              <div className="w-full max-w-md space-y-4 mb-6 sm:mb-8 text-left">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddInvite(); } }}
                    placeholder="colleague@company.com"
                    className="flex-1 min-w-0 bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-white focus:border-primary outline-none text-xs sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddInvite}
                    className="bg-surface-variant hover:bg-surface-container-highest px-3.5 sm:px-4 rounded-lg font-bold text-on-surface transition-colors flex items-center gap-1 cursor-pointer text-xs sm:text-sm shrink-0"
                  >
                    <Plus className="w-4 h-4 shrink-0" /> Add
                  </button>
                </div>

                {invitedEmails.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {invitedEmails.map(email => (
                      <span key={email} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-xs text-primary font-medium">
                        {email}
                        <button
                          type="button"
                          onClick={() => setInvitedEmails(prev => prev.filter(e => e !== email))}
                          className="hover:text-white cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                <button
                  onClick={() => setView('dashboard')}
                  className="px-8 bg-surface-variant hover:bg-surface-container-highest text-on-surface font-bold rounded-xl py-3.5 transition-all cursor-pointer"
                >
                  Skip
                </button>
                <button
                  onClick={handleNext}
                  disabled={finishing}
                  className="px-8 bg-primary-container hover:bg-primary-container/90 text-white font-bold rounded-xl py-3.5 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer disabled:opacity-60"
                >
                  {finishing ? 'Finalizing...' : 'Go to Dashboard'} <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
