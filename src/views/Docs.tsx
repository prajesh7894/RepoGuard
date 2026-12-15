import { useState } from 'react';
import { View } from '../types';
import { BookOpen, Key, GitMerge, FileJson, X } from 'lucide-react';

const GUIDES = [
  {
    id: 'start',
    title: 'Getting Started',
    icon: BookOpen,
    colorClass: 'bg-primary/20 text-primary',
    desc: 'Learn how to connect your first repository and run an initial security scan.',
    body: `1. Click "New Scan" in the top bar or sidebar (or use Quick Scan on Dashboard).\n2. Select an already connected repository or paste any public GitHub URL (e.g. https://github.com/OWASP/NodeGoat.git).\n3. Choose modules (Secrets, Dependency SCA, Deep History, AI Security Review) and click Launch.\n4. Inspect findings, ignore false positives, or export PDF/CSV/JSON reports.`
  },
  {
    id: 'api',
    title: 'API Authentication',
    icon: Key,
    colorClass: 'bg-warning/20 text-warning',
    desc: 'Authenticate requests and trigger automated scans from CI/CD pipelines.',
    body: `Use Bearer JWT authentication on protected endpoints:\n\nPOST /api/scans\nAuthorization: Bearer <your-jwt-token>\nContent-Type: application/json\n{ "repoId": 1 }\n\nLive streaming endpoint:\nGET /api/scans/stream?url=<repo-url>&secret=true&dep=true&ai=true`
  },
  {
    id: 'github',
    title: 'GitHub Integration',
    icon: GitMerge,
    colorClass: 'bg-emerald-500/20 text-emerald-500',
    desc: 'Set up webhook events for real-time PR scanning and automated fixes.',
    body: `1. Connect your GitHub account from Settings -> Integrations or Repositories.\n2. On any repository card, click "Enable CI/CD" and supply your webhook URL:\n   https://repoguard-65au.onrender.com/api/webhooks/github\n3. Push & Pull Request events trigger automated background scans and post commit statuses.`
  },
  {
    id: 'policies',
    title: 'Custom Policies',
    icon: FileJson,
    colorClass: 'bg-secondary/20 text-secondary',
    desc: 'Write custom Regular Expressions to detect proprietary token patterns.',
    body: `Navigate to Settings -> Scan Policies -> Add Rule.\n\nExample rule:\nName: Internal API Token\nSeverity: CRITICAL\nRegex: RG_LIVE_[A-Za-z0-9]{24}\n\nEvery subsequent scan automatically evaluates all custom regex rules alongside built-in scanners.`
  }
];

export default function Docs({ setView }: { setView?: (view: View) => void }) {
  const [activeGuide, setActiveGuide] = useState<(typeof GUIDES)[number] | null>(null);

  return (
    <div className="py-6 pb-12 px-4 md:px-8 overflow-y-auto w-full h-full custom-scrollbar">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface mb-3 sm:mb-4">Documentation</h1>
          <p className="text-sm sm:text-base md:text-body-lg font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Everything you need to integrate, configure, and maximize RepoGuard.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <button
                key={guide.id}
                onClick={() => setActiveGuide(guide)}
                className="text-left glass-card rounded-xl p-5 sm:p-6 cursor-pointer hover:bg-surface-variant/30 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3 sm:mb-4">
                  <div className={`p-2 rounded-lg shrink-0 ${guide.colorClass}`}><Icon className="w-4 h-4 sm:w-5 sm:h-5" /></div>
                  <h3 className="font-bold text-sm sm:text-base text-on-surface">{guide.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant mb-3 sm:mb-4">{guide.desc}</p>
                <div className="text-xs sm:text-sm text-primary font-medium hover:underline">Read Guide &rarr;</div>
              </button>
            );
          })}
        </div>

        <div className="glass-card rounded-xl p-5 sm:p-8 bg-primary/5 border-primary/20 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-on-surface mb-1 sm:mb-2">Need Help?</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">Our support portal & FAQ can assist you with any setup questions.</p>
          </div>
          <button
            onClick={() => setView?.('help')}
            className="w-full sm:w-auto px-5 py-2.5 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
          >
            Open Support Center
          </button>
        </div>
      </div>

      {activeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm" onClick={() => setActiveGuide(null)}>
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setActiveGuide(null)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2">{activeGuide.title}</h3>
            <p className="text-xs text-on-surface-variant mb-4">{activeGuide.desc}</p>
            <pre className="code-block rounded-xl p-4 text-xs text-on-surface whitespace-pre-wrap leading-relaxed overflow-x-auto">
              {activeGuide.body}
            </pre>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setActiveGuide(null)} className="px-4 py-2 bg-primary-container text-white rounded-lg text-sm font-bold cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
