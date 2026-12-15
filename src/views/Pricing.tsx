import { View } from '../types';
import { CheckCircle2 } from 'lucide-react';

export default function Pricing({ setView }: { setView?: (view: View) => void }) {
  return (
    <div className="py-6 pb-12 px-4 sm:px-6 md:px-8 overflow-y-auto w-full h-full custom-scrollbar">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface mb-3 sm:mb-4">Transparent Pricing</h1>
          <p className="text-sm sm:text-base md:text-body-lg font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            All tiers are unlocked free for academic & team evaluation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          <div className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col">
            <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-2">Developer</h3>
            <div className="text-2xl sm:text-3xl font-bold text-primary mb-5 sm:mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-3 sm:space-y-4 mb-6 sm:mb-8 flex-1 text-xs sm:text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Up to 3 private repositories</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Basic secret scanning</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Weekly manual scans</li>
            </ul>
            <button
              onClick={() => setView?.('dashboard')}
              className="w-full py-2.5 rounded-lg bg-surface-variant text-on-surface font-medium hover:bg-surface-container-highest transition-colors cursor-pointer text-sm"
            >
              Start Free
            </button>
          </div>

          <div className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col border-primary/50 relative">
            <div className="absolute top-0 right-5 sm:right-8 -translate-y-1/2 bg-primary text-background text-[10px] sm:text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Most Popular</div>
            <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-2">Pro Team</h3>
            <div className="text-2xl sm:text-3xl font-bold text-primary mb-5 sm:mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-3 sm:space-y-4 mb-6 sm:mb-8 flex-1 text-xs sm:text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Unlimited repositories</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Real-time PR scanning</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Automated AI Remediation PRs</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Dependency vulnerabilities (OSV)</li>
            </ul>
            <button
              onClick={() => setView?.('new_scan')}
              className="w-full py-2.5 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
            >
              Launch Pro Scan
            </button>
          </div>

          <div className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col">
            <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-2">Enterprise</h3>
            <div className="text-2xl sm:text-3xl font-bold text-primary mb-5 sm:mb-6">$0<span className="text-sm font-normal text-on-surface-variant">/mo</span></div>
            <ul className="space-y-3 sm:space-y-4 mb-6 sm:mb-8 flex-1 text-xs sm:text-sm text-on-surface-variant">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Everything in Pro</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Custom Regex Engine policies</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Jira & Slack integrations</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> SOC2 & HIPAA compliance reporting</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> Priority support</li>
            </ul>
            <button
              onClick={() => setView?.('help')}
              className="w-full py-2.5 rounded-lg bg-surface-variant text-on-surface font-medium hover:bg-surface-container-highest transition-colors cursor-pointer text-sm"
            >
              Contact Sales
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
