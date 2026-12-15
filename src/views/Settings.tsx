import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Shield, Bell, Github, Key, Users, Webhook, Plus, MessageSquare, X, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import CustomRulesManager from '../components/CustomRulesManager';
import TeamManager from '../components/TeamManager';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function Settings() {
  const { token, user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [theme, setTheme] = useState('default');
  const [webhookModal, setWebhookModal] = useState<'jira' | 'slack' | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [savingWebhook, setSavingWebhook] = useState(false);

  // Local interactive API token list for CI/CD integration demo
  const [tokenDesc, setTokenDesc] = useState('');
  const [tokenExpiry, setTokenExpiry] = useState('30 days');
  const [apiTokens, setApiTokens] = useState<Array<{ id: string; desc: string; created: string; expires: string; preview?: string }>>(() => {
    try {
      const saved = localStorage.getItem('rg_api_tokens');
      return saved ? JSON.parse(saved) : [
        { id: 'tok-1', desc: 'GitHub Actions', created: 'Dec 01, 2026', expires: 'Jan 01, 2027' },
        { id: 'tok-2', desc: 'Local Dev CLI', created: 'Nov 15, 2026', expires: 'Never' }
      ];
    } catch { return []; }
  });

  useEffect(() => {
    if (user?.preferences) {
      try {
        const prefs = JSON.parse(user.preferences);
        if (prefs.theme) setTheme(prefs.theme);
      } catch {}
    }
  }, [user]);

  const handleThemeChange = async (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'default') {
      document.body.removeAttribute('data-theme');
    } else {
      document.body.setAttribute('data-theme', newTheme);
    }

    if (token) {
      try {
        let prefs: any = {};
        if (user?.preferences) {
          prefs = JSON.parse(user.preferences);
        }
        prefs.theme = newTheme;

        await fetch('/api/me/preferences', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ preferences: JSON.stringify(prefs) })
        });
        await refreshUser();
      } catch (err) {
        console.error("Failed to save theme", err);
      }
    }
  };

  const handleConnectGitHub = async () => {
    try {
      const res = await fetch('/api/auth/github/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ code: "mock_code" })
      });
      if (res.ok) {
        await refreshUser();
        showToast('GitHub Connected', 'Your GitHub repositories have been synced.', 'success');
      }
    } catch {
      showToast('Error', 'Failed to connect GitHub.', 'error');
    }
  };

  const handleDisconnectGitHub = async () => {
    try {
      const res = await fetch('/api/auth/github/disconnect', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        await refreshUser();
        showToast('GitHub Unlinked', 'GitHub integration removed.', 'info');
      }
    } catch {}
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookModal) return;
    setSavingWebhook(true);
    try {
      if (webhookModal === 'jira') {
        const res = await fetch('/api/integrations/jira', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ jiraWebhook: webhookUrl.trim() || null })
        });
        if (!res.ok) throw new Error('Failed to save Jira webhook');
        await refreshUser();
        showToast('Jira Updated', 'Jira webhook settings saved.', 'success');
      } else {
        const res = await fetch('/api/integrations/slack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ slackWebhook: webhookUrl.trim() || null })
        });
        if (!res.ok) throw new Error('Failed to save Slack webhook');
        await refreshUser();
        showToast('Slack Updated', 'Slack alert channel saved.', 'success');
      }
      setWebhookModal(null);
      setWebhookUrl('');
    } catch (err: any) {
      showToast('Save Failed', err.message, 'error');
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleGenerateToken = () => {
    if (!tokenDesc.trim()) return;
    const raw = `rg_pat_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
    const newTok = {
      id: `tok-${Date.now()}`,
      desc: tokenDesc.trim(),
      created: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      expires: tokenExpiry === 'No expiration' ? 'Never' : tokenExpiry,
      preview: raw
    };
    const next = [newTok, ...apiTokens];
    setApiTokens(next);
    setTokenDesc('');
    try { localStorage.setItem('rg_api_tokens', JSON.stringify(next)); } catch {}
    showToast('API Token Generated', `Token "${newTok.desc}" created: ${raw}`, 'success');
  };

  const handleRevokeToken = (id: string) => {
    const next = apiTokens.filter(t => t.id !== id);
    setApiTokens(next);
    try { localStorage.setItem('rg_api_tokens', JSON.stringify(next)); } catch {}
    showToast('Token Revoked', 'API access token revoked.', 'info');
  };

  const themes = [
    { id: 'default', name: 'Blue (Default)', colorClass: 'bg-blue-500' },
    { id: 'emerald', name: 'Emerald', colorClass: 'bg-emerald-500' },
    { id: 'purple', name: 'Purple', colorClass: 'bg-purple-500' },
    { id: 'rose', name: 'Rose', colorClass: 'bg-rose-500' },
  ];

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-5 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <SettingsIcon className="text-outline w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Settings</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Configure workspace integrations, policies, and access controls.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-5 sm:gap-8">
        <div className="w-full md:w-64 shrink-0">
          <nav className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-col gap-1.5 sm:gap-1">
            {[
              { id: 'general', label: 'General', icon: SettingsIcon },
              { id: 'integrations', label: 'Integrations', icon: Webhook },
              { id: 'policies', label: 'Scan Policies', icon: Shield },
              { id: 'alerts', label: 'Alerts', icon: Bell },
              { id: 'access', label: 'Access Control', icon: Users },
              { id: 'api', label: 'API Tokens', icon: Key },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-3 rounded-xl text-xs sm:text-sm font-medium transition-all text-left group cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-primary/5 text-primary border border-primary/20 shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-variant/30 hover:text-on-surface border border-transparent'
                }`}
              >
                <div className={`p-1 sm:p-1.5 rounded-lg transition-colors shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-[0_0_10px_rgba(37,99,235,0.4)]'
                    : 'bg-surface-variant group-hover:bg-surface-variant-hover text-on-surface-variant'
                }`}>
                  <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="flex-1 glass-panel rounded-xl border border-outline-variant/30 p-4 sm:p-6 md:p-8 min-h-[420px] sm:min-h-[500px]">
          {activeTab === 'general' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">Appearance & Account</h3>

              <div className="space-y-8">
                <div className="flex flex-col gap-4">
                  <div>
                    <h4 className="font-semibold text-on-surface">Accent Color Theme</h4>
                    <p className="text-sm text-on-surface-variant mt-1">Select the primary accent color for the RepoGuard workspace.</p>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-2">
                    {themes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleThemeChange(t.id)}
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                          theme === t.id
                            ? 'border-primary bg-primary/10 shadow-lg'
                            : 'border-outline-variant/30 hover:border-outline-variant hover:bg-surface-variant/30'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-full ${t.colorClass} shadow-lg ring-2 ring-background flex items-center justify-center`}>
                          {theme === t.id && <Check size={20} className="text-white" />}
                        </div>
                        <span className={`text-xs font-medium ${theme === t.id ? 'text-primary' : 'text-on-surface-variant'}`}>
                          {t.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-lowest">
                  <div className="text-xs uppercase font-bold text-on-surface-variant mb-2">Signed In Account</div>
                  <div className="text-sm font-semibold text-on-surface">{user?.name || 'Developer'}</div>
                  <div className="text-xs text-on-surface-variant mt-0.5">{user?.email}</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">Version Control Integrations</h3>

              <div className="space-y-6">
                <div className="flex flex-wrap gap-4 items-center justify-between p-5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-surface-variant flex items-center justify-center text-on-surface">
                      <Github size={24} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-on-surface">GitHub App</h4>
                      <p className="text-sm text-on-surface-variant mt-1">
                        {user?.githubLinked ? 'Connected and syncing repositories' : 'Not connected'}
                      </p>
                    </div>
                  </div>
                  {user?.githubLinked ? (
                    <button
                      onClick={handleDisconnectGitHub}
                      className="px-4 py-2 bg-surface-variant hover:bg-red-500/20 hover:text-red-400 text-on-surface text-sm font-medium rounded transition-colors border border-outline-variant/30 cursor-pointer"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={handleConnectGitHub}
                      className="px-5 py-2 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all cursor-pointer flex items-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)]"
                    >
                      <Plus size={16} />
                      Connect
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 items-center justify-between p-5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-surface-variant flex items-center justify-center text-on-surface">
                      <span className="font-bold">J</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-on-surface">Jira Software</h4>
                      <p className="text-sm text-on-surface-variant mt-1">
                        {user?.jiraWebhook ? 'Webhook configured' : 'Automatically create tickets for findings.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setWebhookUrl(user?.jiraWebhook || '');
                      setWebhookModal('jira');
                    }}
                    className={`px-5 py-2 text-sm font-bold rounded-lg transition-all border cursor-pointer flex items-center gap-2 ${
                      user?.jiraWebhook
                        ? 'bg-surface-variant hover:bg-surface-container-highest text-on-surface border-outline-variant/30'
                        : 'bg-[#0052CC] hover:bg-[#0047b3] text-white border-transparent shadow-[0_0_15px_rgba(0,82,204,0.4)]'
                    }`}
                  >
                    {!user?.jiraWebhook && <Plus size={16} />}
                    {user?.jiraWebhook ? 'Configure' : 'Connect'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'policies' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">Custom Scan Policies</h3>
              <p className="text-sm text-on-surface-variant mb-6">Define custom Regex patterns to detect proprietary secrets and internal configurations.</p>
              <CustomRulesManager token={token} />
            </div>
          )}

          {activeTab === 'access' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">Team & Access Control</h3>
              <TeamManager token={token} />
            </div>
          )}

          {activeTab === 'alerts' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">Alerts & Notifications</h3>
              <p className="text-sm text-on-surface-variant mb-6">Choose how and when you want to be notified about security events.</p>

              <div className="space-y-6">
                <div className="glass-card rounded-xl p-5 border border-outline-variant/30">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-semibold text-on-surface">Alert Triggers</h4>
                      <p className="text-sm text-on-surface-variant">Events delivered in-app and via configured webhooks.</p>
                    </div>
                  </div>

                  <div className="space-y-3 pl-2 border-l-2 border-outline-variant/30 ml-2 mt-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" defaultChecked className="w-4 h-4 text-primary bg-surface border-outline-variant/50 rounded" />
                      <span className="text-sm text-on-surface-variant">Critical vulnerabilities found</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" defaultChecked className="w-4 h-4 text-primary bg-surface border-outline-variant/50 rounded" />
                      <span className="text-sm text-on-surface-variant">New secrets detected in commits</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 text-primary bg-surface border-outline-variant/50 rounded" />
                      <span className="text-sm text-on-surface-variant">Weekly executive summary reports</span>
                    </label>
                  </div>
                </div>

                <div className="glass-card rounded-xl p-5 border border-outline-variant/30">
                  <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-on-surface">Slack Integration</h4>
                      <p className="text-sm text-on-surface-variant">
                        {user?.slackWebhook ? 'Slack channel connected for real-time scan alerts.' : 'Send alerts to a Slack channel.'}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setWebhookUrl(user?.slackWebhook || '');
                        setWebhookModal('slack');
                      }}
                      className="px-5 py-2 bg-[#4A154B] hover:bg-[#611f69] text-white text-sm font-bold rounded-lg transition-all cursor-pointer flex items-center gap-2 shadow-[0_0_15px_rgba(74,21,75,0.4)]"
                    >
                      <MessageSquare size={16} />
                      {user?.slackWebhook ? 'Configure Slack' : 'Connect Slack'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'api' && (
            <div>
              <h3 className="text-xl font-bold text-on-surface mb-6 border-b border-outline-variant/30 pb-4">API Tokens</h3>
              <p className="text-sm text-on-surface-variant mb-6">Generate Personal Access Tokens to authenticate with the RepoGuard API in your CI/CD pipelines.</p>

              <div className="glass-card rounded-xl p-6 border border-outline-variant/30 mb-8">
                <h4 className="font-semibold text-on-surface mb-4">Generate New Token</h4>
                <div className="flex flex-wrap gap-4">
                  <input
                    type="text"
                    value={tokenDesc}
                    onChange={(e) => setTokenDesc(e.target.value)}
                    placeholder="Token description (e.g. Jenkins CI)"
                    className="flex-1 min-w-[200px] bg-surface-container-highest border border-outline-variant/30 rounded-lg px-4 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50"
                  />
                  <select
                    value={tokenExpiry}
                    onChange={(e) => setTokenExpiry(e.target.value)}
                    className="bg-surface-container-highest border border-outline-variant/30 rounded-lg px-4 py-2 text-sm text-on-surface focus:outline-none"
                  >
                    <option>30 days</option>
                    <option>90 days</option>
                    <option>No expiration</option>
                  </select>
                  <button
                    onClick={handleGenerateToken}
                    disabled={!tokenDesc.trim()}
                    className="px-5 py-2 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 disabled:opacity-50"
                  >
                    <Plus size={16} />
                    Generate Token
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-on-surface mb-4">Active Tokens</h4>
                <div className="border border-outline-variant/30 rounded-lg overflow-hidden">
                  <div className="bg-surface-variant/30 px-4 py-3 flex items-center justify-between text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                    <span className="flex-1">Description</span>
                    <span className="w-32">Created</span>
                    <span className="w-32">Expires</span>
                    <span className="w-20 text-right">Actions</span>
                  </div>
                  {apiTokens.map(t => (
                    <div key={t.id} className="px-4 py-3 flex items-center justify-between border-t border-outline-variant/30 text-sm">
                      <span className="text-on-surface font-medium flex items-center gap-2 flex-1 truncate">
                        <Key size={14} className="text-primary shrink-0" /> {t.desc}
                      </span>
                      <span className="w-32 text-on-surface-variant">{t.created}</span>
                      <span className="w-32 text-on-surface-variant">{t.expires}</span>
                      <button
                        onClick={() => handleRevokeToken(t.id)}
                        className="w-20 text-right text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                  {apiTokens.length === 0 && (
                    <div className="p-6 text-center text-sm text-on-surface-variant border-t border-outline-variant/30">
                      No active API tokens.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {webhookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setWebhookModal(null)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2">
              {webhookModal === 'jira' ? 'Configure Jira Webhook' : 'Configure Slack Webhook'}
            </h3>
            <p className="text-sm text-on-surface-variant mb-4">
              {webhookModal === 'jira' ? 'Paste your Jira incoming webhook URL (leave blank to clear).' : 'Paste your Slack incoming webhook URL (leave blank to clear).'}
            </p>
            <form onSubmit={handleSaveWebhook} className="space-y-4">
              <input
                type="text"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder={webhookModal === 'jira' ? 'https://hooks.zapier.com/...' : 'https://hooks.slack.com/services/...'}
                className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setWebhookModal(null)} className="px-4 py-2 text-sm text-on-surface-variant cursor-pointer">Cancel</button>
                <button type="submit" disabled={savingWebhook} className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50">
                  {savingWebhook ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
