import { useState } from 'react';
import { HelpCircle, Book, MessageCircle, FileText, ExternalLink, X, CheckCircle2 } from 'lucide-react';
import { View } from '../types';

export default function Help({ setView }: { setView?: (view: View) => void }) {
  const [ticketOpen, setTicketOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      setTicketOpen(false);
      setSubmitted(false);
      setSubject('');
      setMessage('');
      window.dispatchEvent(new CustomEvent('add_toast', {
        detail: {
          title: 'Support Request Sent',
          message: 'Our engineering support team received your inquiry.',
          type: 'success'
        }
      }));
    }, 800);
  };

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 sm:mb-10 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <HelpCircle className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Help & Support</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Find answers, read documentation, and get in touch with our security experts.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-10">
        <button
          onClick={() => setView?.('docs')}
          className="text-left glass-panel p-5 sm:p-8 rounded-xl border border-outline-variant/30 hover:border-primary/50 transition-colors group cursor-pointer flex flex-col"
        >
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg bg-primary-container/20 text-primary flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-105 transition-transform">
            <Book className="w-5 h-5 sm:w-7 sm:h-7" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-1.5 sm:mb-2">Documentation</h3>
          <p className="text-xs sm:text-sm text-on-surface-variant mb-4 sm:mb-6 flex-1">Read guides on configuring RepoGuard, setting up CI/CD webhooks, and custom regex rules.</p>
          <div className="flex items-center gap-2 text-primary font-medium text-xs sm:text-sm">
            Read Docs <ExternalLink className="w-4 h-4 shrink-0" />
          </div>
        </button>

        <button
          onClick={() => setTicketOpen(true)}
          className="text-left glass-panel p-5 sm:p-8 rounded-xl border border-outline-variant/30 hover:border-secondary/50 transition-colors group cursor-pointer flex flex-col"
        >
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg bg-secondary-container/20 text-secondary flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-105 transition-transform">
            <MessageCircle className="w-5 h-5 sm:w-7 sm:h-7" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-1.5 sm:mb-2">Contact Support</h3>
          <p className="text-xs sm:text-sm text-on-surface-variant mb-4 sm:mb-6 flex-1">Need help with a specific vulnerability or integration? Open a support ticket directly.</p>
          <div className="flex items-center gap-2 text-secondary font-medium text-xs sm:text-sm">
            Open Ticket <ExternalLink className="w-4 h-4 shrink-0" />
          </div>
        </button>
      </div>

      <div className="glass-panel p-5 sm:p-8 rounded-xl border border-outline-variant/30">
        <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-4 sm:mb-6 flex items-center gap-2">
          <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-outline shrink-0" />
          Frequently Asked Questions
        </h3>
        <div className="space-y-6">
          <div className="border-b border-outline-variant/20 pb-6">
            <h4 className="font-semibold text-on-surface mb-2">How does RepoGuard detect hardcoded secrets and code flaws?</h4>
            <p className="text-sm text-on-surface-variant">RepoGuard runs four modular scanners in parallel: Regex Pattern Matching, Shannon Entropy Analysis, Bandit Python AST analysis, and real-time OSV dependency CVE lookup.</p>
          </div>
          <div className="border-b border-outline-variant/20 pb-6">
            <h4 className="font-semibold text-on-surface mb-2">Can I use Ctrl+K for quick navigation?</h4>
            <p className="text-sm text-on-surface-variant">Yes! Press <span className="font-code-sm text-primary">Ctrl+K</span> (or <span className="font-code-sm text-primary">Cmd+K</span> on Mac) anywhere inside the dashboard to jump between scanners, repositories, themes, and demo scans.</p>
          </div>
          <div>
            <h4 className="font-semibold text-on-surface mb-2">How are false positives handled?</h4>
            <p className="text-sm text-on-surface-variant">Open any repository card and click "Accept Risk" or "False Positive" on a finding. Ignored findings are persisted per repository and excluded from active vulnerability counts.</p>
          </div>
        </div>
      </div>

      {ticketOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-md p-6 relative shadow-2xl">
            <button onClick={() => setTicketOpen(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2">Submit Support Ticket</h3>
            <p className="text-sm text-on-surface-variant mb-4">Describe your issue or security question.</p>
            {submitted ? (
              <div className="py-8 flex flex-col items-center text-success gap-2">
                <CheckCircle2 size={36} />
                <span className="font-semibold">Ticket submitted!</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. GitHub Webhook Configuration"
                    className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">Details</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Explain what you need help with..."
                    className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setTicketOpen(false)} className="px-4 py-2 text-sm text-on-surface-variant cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-bold cursor-pointer">Send Ticket</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
