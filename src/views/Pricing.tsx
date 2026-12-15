import { View } from '../types';
import { CheckCircle2 } from 'lucide-react';

export default function Pricing({ setView }: { setView?: (view: View) => void }) {
  return (
    <div className="py-6 pb-12 px-4 md:px-8 overflow-y-auto w-full h-full custom-scrollbar">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface mb-4">Transparent Pricing</h1>
          <p className="text-body-lg font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            All tiers are unlocked free for academic & team evaluation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-on-surface mb-2">Developer</h3>
            <div className="text-3xl font-bold text-primary mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-4 mb-8 flex-1 text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Up to 3 private repositories</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Basic secret scanning</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Weekly manual scans</li>
            </ul>
            <button
              onClick={() => setView?.('dashboard')}
              className="w-full py-2.5 rounded-lg bg-surface-variant text-on-surface font-medium hover:bg-surface-container-highest transition-colors cursor-pointer"
            >
              Start Free
            </button>
          </div>

          <div className="glass-card rounded-xl p-8 flex flex-col border-primary/50 relative">
            <div className="absolute top-0 right-8 -translate-y-1/2 bg-primary text-background text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Most Popular</div>
            <h3 className="text-xl font-bold text-on-surface mb-2">Pro Team</h3>
            <div className="text-3xl font-bold text-primary mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-4 mb-8 flex-1 text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Unlimited repositories</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Real-time PR scanning</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Automated AI Remediation PRs</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Dependency vulnerabilities (OSV)</li>
            </ul>
            <button
              onClick={() => setView?.('new_scan')}
              className="w-full py-2.5 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
            >
              Launch Pro Scan
            </button>
          </div>

          <div className="glass-card rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-on-surface mb-2">Enterprise</h3>
            <div className="text-3xl font-bold text-primary mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-4 mb-8 flex-1 text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Everything in Pro</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Custom Regex Engine policies</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Jira & Slack integrations</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> SOC2 & HIPAA compliance reporting</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-primary" /> Priority support</li>
            </ul>
            <button
              onClick={() => setView?.('help')}
              className="w-full py-2.5 rounded-lg bg-surface-variant text-on-surface font-medium hover:bg-surface-container-highest transition-colors cursor-pointer"
            >
              Contact Sales
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
