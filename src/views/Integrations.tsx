import { useState, useEffect } from 'react';
import { Puzzle, CheckCircle2, Webhook, Plus, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { View } from '../types';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function Integrations({ setView }: { setView?: (view: View) => void }) {
  const { token, user, refreshUser } = useAuth();
  const [slackWebhook, setSlackWebhook] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'slack' | 'jira' | null>(null);
  const [webhookInput, setWebhookInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (token) {
      fetch('/api/integrations/slack', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.slackWebhook) setSlackWebhook(data.slackWebhook);
        })
        .catch(err => console.error("Failed to fetch integrations", err));
    }
  }, [token]);

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookInput.trim() || !modalMode) return;
    setSaving(true);
    try {
      if (modalMode === 'slack') {
        const res = await fetch('/api/integrations/slack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ slackWebhook: webhookInput.trim() })
        });
        if (!res.ok) throw new Error('Failed to save Slack webhook');
        setSlackWebhook(webhookInput.trim());
        await refreshUser();
        showToast('Slack Connected', 'Security alerts will be pushed to your Slack channel.', 'success');
      } else if (modalMode === 'jira') {
        const res = await fetch('/api/integrations/jira', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ jiraWebhook: webhookInput.trim() })
        });
        if (!res.ok) throw new Error('Failed to save Jira webhook');
        await refreshUser();
        showToast('Jira Connected', 'Jira ticket integration is now active.', 'success');
      }
      setModalMode(null);
      setWebhookInput('');
    } catch (err: any) {
      showToast('Integration Failed', err.message || 'Could not save webhook.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConnect = async (id: string) => {
    if (id === 'slack') {
      setWebhookInput(slackWebhook || '');
      setModalMode('slack');
    } else if (id === 'jira') {
      setWebhookInput(user?.jiraWebhook || '');
      setModalMode('jira');
    } else if (id === 'github') {
      try {
        const res = await fetch('/api/auth/github/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ code: "mock_code" })
        });
        if (res.ok) {
          await refreshUser();
          showToast('GitHub Linked', 'Repositories synced successfully.', 'success');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDisconnect = async (id: string) => {
    setSaving(true);
    try {
      if (id === 'slack') {
        const res = await fetch('/api/integrations/slack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ slackWebhook: null })
        });
        if (res.ok) {
          setSlackWebhook(null);
          await refreshUser();
        }
      } else if (id === 'github') {
        await fetch('/api/auth/github/disconnect', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        await refreshUser();
      } else if (id === 'jira') {
        await fetch('/api/integrations/jira', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ jiraWebhook: null })
        });
        await refreshUser();
      }
      showToast('Disconnected', `${id.toUpperCase()} integration disconnected.`, 'info');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const integrations = [
    { id: 'github', name: 'GitHub', category: 'Version Control', status: user?.githubLinked ? 'connected' : 'available', desc: 'Scan code, PRs, and commits automatically.' },
    { id: 'slack', name: 'Slack', category: 'Notifications', status: slackWebhook ? 'connected' : 'available', desc: 'Receive real-time alerts in Slack channels.' },
    { id: 'jira', name: 'Jira Software', category: 'Issue Tracking', status: user?.jiraWebhook ? 'connected' : 'available', desc: 'Automatically sync vulnerabilities as Jira tickets.' },
  ];

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-6xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <Puzzle className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Integrations Hub</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Connect RepoGuard to your existing developer tools and workflows.</p>
        </div>
        <button
          onClick={() => setView?.('repositories')}
          className="border border-outline-variant text-on-surface px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium hover:bg-surface-variant transition-colors cursor-pointer flex items-center gap-2"
        >
          <Webhook className="w-4 h-4 shrink-0" /> Configure Repo Webhooks
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {integrations.map(integration => (
          <div key={integration.id} className="glass-card p-5 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col hover:border-primary/40 transition-colors group">
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-surface-variant flex items-center justify-center text-lg sm:text-xl font-bold text-on-surface">
                {integration.name.charAt(0)}
              </div>
              {integration.status === 'connected' ? (
                <span className="flex items-center gap-1 text-xs font-medium text-success bg-success/10 px-2 py-1 rounded-full border border-success/20">
                  <CheckCircle2 size={12} /> Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs font-medium text-on-surface-variant bg-surface-variant/50 px-2 py-1 rounded-full border border-outline-variant/30">
                  Available
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-on-surface mb-1">{integration.name}</h3>
            <p className="text-xs text-primary font-medium mb-3">{integration.category}</p>
            <p className="text-sm text-on-surface-variant mb-6 flex-1">
              {integration.desc}
            </p>
            <div className="mt-auto">
              {integration.status === 'connected' ? (
                <button
                  onClick={() => handleDisconnect(integration.id)}
                  disabled={saving}
                  className="w-full py-2 bg-surface-variant/50 text-on-surface text-sm font-medium rounded hover:bg-surface-variant transition-colors border border-outline-variant/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  onClick={() => handleConnect(integration.id)}
                  className="w-full py-2 bg-primary-container text-white text-sm font-medium rounded hover:bg-primary-container/90 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_10px_rgba(37,99,235,0.1)]"
                >
                  <Plus size={16} /> Connect
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 glass-panel p-6 rounded-xl border border-outline-variant/30 bg-surface-container-lowest/50 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="font-semibold text-on-surface mb-1">Need a custom integration?</h3>
          <p className="text-sm text-on-surface-variant">Build your own connectors using our REST API and Webhooks.</p>
        </div>
        <button
          onClick={() => setView?.('docs')}
          className="text-primary hover:underline font-medium text-sm flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          View API Documentation <ArrowRight size={16} />
        </button>
      </div>

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/30 rounded-xl w-full max-w-md overflow-hidden shadow-2xl relative">
            <button
              onClick={() => setModalMode(null)}
              className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
            <form onSubmit={handleSaveModal} className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface font-bold">
                  {modalMode === 'slack' ? 'S' : 'J'}
                </div>
                <h3 className="text-xl font-bold text-on-surface">
                  {modalMode === 'slack' ? 'Connect Slack' : 'Connect Jira Software'}
                </h3>
              </div>
              <p className="text-sm text-on-surface-variant mb-6">
                {modalMode === 'slack'
                  ? 'Enter your Slack Incoming Webhook URL. RepoGuard will notify this channel whenever vulnerabilities or secrets are detected.'
                  : 'Enter your Jira Webhook or automation URL to export findings directly into Jira issues.'}
              </p>

              <div className="mb-6">
                <label className="block text-xs font-medium text-on-surface-variant mb-2">Webhook URL</label>
                <input
                  type="url"
                  required
                  value={webhookInput}
                  onChange={(e) => setWebhookInput(e.target.value)}
                  placeholder={modalMode === 'slack' ? 'https://hooks.slack.com/services/...' : 'https://hooks.zapier.com/hooks/catch/...'}
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-sm font-medium text-on-surface hover:bg-surface-variant rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !webhookInput.trim()}
                  className="px-4 py-2 text-sm font-medium bg-primary-container text-white rounded-lg hover:bg-primary-container/90 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Connection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
