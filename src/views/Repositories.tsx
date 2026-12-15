import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Gauge, ChevronDown, Clock, MoreVertical, Bug, Key, RefreshCw, Database, FolderGit2, Radar, ScanSearch, Github, Trash2, X, Webhook } from 'lucide-react';
import RepoDetailsDrawer from '../components/RepoDetailsDrawer';
import { useAuth } from '../contexts/AuthContext';
import { View } from '../types';

function getRepoTheme(scoreColor?: string, score?: number) {
  const key = scoreColor?.split('-')[0] || (score !== undefined ? (score > 80 ? 'green' : score > 50 ? 'yellow' : 'red') : 'green');
  if (key === 'red') {
    return {
      bar: 'bg-red-500',
      stroke: 'text-red-500',
      text: 'text-red-400',
      glow: 'glow-critical',
    };
  }
  if (key === 'yellow') {
    return {
      bar: 'bg-amber-400',
      stroke: 'text-amber-400',
      text: 'text-amber-400',
      glow: 'glow-medium',
    };
  }
  return {
    bar: 'bg-emerald-400',
    stroke: 'text-emerald-400',
    text: 'text-emerald-400',
    glow: '',
  };
}

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function Repositories({ setView }: { setView?: (view: View) => void }) {
  const [selectedRepo, setSelectedRepo] = useState<any | null>(null);
  const [repos, setRepos] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_repos');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [isLoading, setIsLoading] = useState(() => !localStorage.getItem('rg_cached_repos'));
  const { token, user, refreshUser, logout } = useAuth();
  const [syncing, setSyncing] = useState(false);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState<'all' | 'healthy' | 'risk' | 'critical'>('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Connect Repo Modal
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [newRepoUrl, setNewRepoUrl] = useState('');
  const [newRepoLang, setNewRepoLang] = useState('Unknown');
  const [connecting, setConnecting] = useState(false);

  // CI/CD Webhook Modal
  const [webhookRepo, setWebhookRepo] = useState<any | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [savingWebhook, setSavingWebhook] = useState(false);

  const fetchRepos = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/repos', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) throw new Error("Failed to fetch repos");
      const data = await res.json();
      const safeData = Array.isArray(data) ? data : [];
      setRepos(safeData);
      let openTargetId: string | null = null;
      try {
        openTargetId = sessionStorage.getItem('rg_open_repo_id');
        if (openTargetId) sessionStorage.removeItem('rg_open_repo_id');
      } catch {}
      setSelectedRepo((prev: any) => {
        if (openTargetId) {
          return safeData.find((r: any) => String(r.id) === openTargetId) || prev;
        }
        return prev ? safeData.find((r: any) => r.id === prev.id) || null : null;
      });
      try {
        localStorage.setItem('rg_cached_repos', JSON.stringify(safeData));
      } catch {}
    } catch (error) {
      console.warn('Failed to fetch repos (server waking up):', error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchRepos();

    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (code) {
      setSyncing(true);
      fetch('/api/auth/github/callback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code })
      })
        .then(async () => {
          window.history.replaceState({}, document.title, window.location.pathname);
          await refreshUser();
          await fetchRepos();
          showToast('GitHub Connected', 'Your repositories have been synced.', 'success');
        })
        .catch(err => {
          console.error("GitHub link failed", err);
          showToast('GitHub Link Failed', 'Could not complete GitHub sync.', 'error');
        })
        .finally(() => setSyncing(false));
    }
  }, [token, fetchRepos, refreshUser]);

  useEffect(() => {
    const handleScanUpdate = () => fetchRepos();
    window.addEventListener('scan_update', handleScanUpdate);
    return () => window.removeEventListener('scan_update', handleScanUpdate);
  }, [fetchRepos]);

  // Reliable polling fallback whenever any repo is actively scanning
  const hasScanningRepo = repos.some(r => r.isScanning);
  useEffect(() => {
    if (!hasScanningRepo || !token) return;
    const interval = setInterval(() => {
      fetchRepos();
    }, 3500);
    return () => clearInterval(interval);
  }, [hasScanningRepo, token, fetchRepos]);

  // Close card menu when clicking outside
  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const triggerScan = async (repoId: number) => {
    setRepos(prev => prev.map(r => r.id === repoId ? { ...r, isScanning: true } : r));
    try {
      const res = await fetch('/api/scans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ repoId })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to start scan');
      }
      showToast('Scan Started', 'Scanning repository in the background...', 'info');
    } catch (error: any) {
      console.error('Failed to trigger scan:', error);
      setRepos(prev => prev.map(r => r.id === repoId ? { ...r, isScanning: false } : r));
      showToast('Scan Failed', error.message || 'Could not start scan.', 'error');
    }
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = newRepoUrl.trim();
    if (!url) return;

    setConnecting(true);
    try {
      let name = url.replace(/\/+$/, '').split('/').pop() || 'New Repo';
      name = name.replace(/\.git$/, '');

      const res = await fetch('/api/repos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, url, lang: newRepoLang, visibility: 'Public' })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to connect repository');
      }
      setNewRepoUrl('');
      setNewRepoLang('Unknown');
      setIsConnectModalOpen(false);
      await fetchRepos();
      showToast('Repository Connected', `${name} is ready for scanning.`, 'success');
    } catch (err: any) {
      showToast('Connection Failed', err.message || 'Could not connect repository.', 'error');
    } finally {
      setConnecting(false);
    }
  };

  const handleDeleteRepo = async (repo: any) => {
    try {
      const res = await fetch(`/api/repos/${repo.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete repository');
      const updated = repos.filter(r => r.id !== repo.id);
      setRepos(updated);
      try {
        localStorage.setItem('rg_cached_repos', JSON.stringify(updated));
      } catch {}
      showToast('Repository Removed', `${repo.name} and its scan history were removed.`, 'info');
    } catch (err: any) {
      showToast('Delete Failed', err.message || 'Could not remove repository.', 'error');
    }
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookRepo || !webhookUrl.trim()) return;
    setSavingWebhook(true);
    try {
      const res = await fetch(`/api/repos/${webhookRepo.id}/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ webhook_url: webhookUrl.trim() })
      });
      if (res.ok) {
        showToast('CI/CD Enabled', `Webhook registered for ${webhookRepo.name}.`, 'success');
        setWebhookRepo(null);
        setWebhookUrl('');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('Webhook Failed', err.detail || 'Make sure GitHub is linked in Settings.', 'error');
      }
    } catch {
      showToast('Webhook Error', 'Failed to reach server.', 'error');
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleSyncGitHub = () => {
    window.location.href = '/api/auth/github';
  };

  const languages = Array.from(new Set(repos.map(r => r.lang || 'Unknown'))).filter(Boolean);

  const filteredRepos = repos.filter(repo => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      repo.name?.toLowerCase().includes(q) ||
      repo.url?.toLowerCase().includes(q) ||
      repo.lang?.toLowerCase().includes(q);

    const score = repo.score ?? 100;
    const matchesScore =
      scoreFilter === 'all' ||
      (scoreFilter === 'healthy' && score > 80) ||
      (scoreFilter === 'risk' && score > 50 && score <= 80) ||
      (scoreFilter === 'critical' && score <= 50);

    const matchesLang = langFilter === 'all' || (repo.lang || 'Unknown') === langFilter;

    return matchesSearch && matchesScore && matchesLang;
  });

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold">Repositories</h2>
          <p className="font-body-lg text-sm sm:text-body-lg text-on-surface-variant mt-1">Manage and monitor security posture across your connected codebases.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={() => setView && setView('new_scan')}
            className="flex items-center justify-center gap-1.5 sm:gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-body-sm font-bold transition-all shadow-lg shadow-emerald-600/20 cursor-pointer"
            title="Start New Security Scan"
          >
            <ScanSearch className="w-4 h-4 shrink-0" />
            <span>New Scan</span>
          </button>
          {!user?.githubLinked && (
            <button
              onClick={handleSyncGitHub}
              disabled={syncing}
              className="flex items-center justify-center gap-1.5 sm:gap-2 bg-[#2ea043] text-white px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-body-sm font-medium hover:bg-[#2c974b] transition-colors shadow-lg cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync GitHub"}</span>
            </button>
          )}
          <button
            onClick={() => setIsConnectModalOpen(true)}
            className="flex items-center justify-center gap-1.5 sm:gap-2 bg-primary-container text-white px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-body-sm font-medium hover:bg-blue-700 transition-colors shadow-lg shadow-primary-container/20 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Connect Repo</span>
          </button>
        </div>
      </div>

      <div className="surface-1 rounded-xl p-3 sm:p-4 mb-6 sm:mb-8 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 sm:items-center">
        <div className="w-full sm:flex-1 sm:min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 sm:w-5 sm:h-5" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container-highest border border-outline-variant/30 rounded-lg pl-9 sm:pl-10 pr-4 py-2 text-xs sm:text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
            placeholder="Search repositories by name, URL, or language..."
            type="text"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="relative flex items-center flex-1 sm:flex-none">
            <Gauge className="w-3.5 h-3.5 sm:w-4 sm:h-4 absolute left-3 text-on-surface-variant pointer-events-none" />
            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value as any)}
              className="w-full sm:w-auto appearance-none pl-8 sm:pl-9 pr-7 sm:pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-xs sm:text-body-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
            >
              <option value="all">All Health Scores</option>
              <option value="healthy">Healthy (&gt; 80)</option>
              <option value="risk">At Risk (51 - 80)</option>
              <option value="critical">Critical (&le; 50)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 text-on-surface-variant pointer-events-none" />
          </div>

          <div className="relative flex items-center flex-1 sm:flex-none">
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="w-full sm:w-auto appearance-none px-3 sm:px-4 pr-7 sm:pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-xs sm:text-body-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
            >
              <option value="all">All Languages</option>
              {languages.map(lang => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 text-on-surface-variant pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 pb-12">
        {isLoading ? (
          <div className="col-span-full flex justify-center py-12 text-on-surface-variant">Loading repositories...</div>
        ) : repos.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-12 sm:py-20 px-4 text-center">
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-surface-variant/50 flex items-center justify-center mb-4 sm:mb-6">
              <Database className="text-on-surface-variant w-6 h-6 sm:w-8 sm:h-8" />
            </div>
            <h3 className="text-xl font-bold text-on-surface mb-2">No repositories connected</h3>
            <p className="text-on-surface-variant max-w-md mx-auto mb-8">
              Connect your first codebase to start scanning for vulnerabilities, exposed secrets, and misconfigurations.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {!user?.githubLinked && (
                <button
                  onClick={handleSyncGitHub}
                  className="flex items-center gap-2 bg-[#2ea043] text-white px-6 py-3 rounded-lg font-bold hover:bg-[#2c974b] transition-colors shadow-lg cursor-pointer"
                >
                  <Github size={20} />
                  Sync with GitHub
                </button>
              )}
              <button
                onClick={() => setIsConnectModalOpen(true)}
                className="flex items-center gap-2 bg-primary-container text-white px-6 py-3 rounded-lg font-bold hover:bg-primary-container/90 transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 cursor-pointer"
              >
                <Plus size={20} /> Connect Manually
              </button>
            </div>
          </div>
        ) : filteredRepos.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 px-4 text-center surface-1 rounded-xl">
            <Search className="text-on-surface-variant mb-3 opacity-60" size={32} />
            <h3 className="text-lg font-semibold text-on-surface mb-1">No matching repositories</h3>
            <p className="text-sm text-on-surface-variant mb-4">Try clearing your search or filter selections.</p>
            <button
              onClick={() => { setSearchQuery(''); setScoreFilter('all'); setLangFilter('all'); }}
              className="px-4 py-2 rounded-lg bg-surface-variant text-on-surface text-sm font-medium hover:bg-surface-container-highest transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : filteredRepos.map(repo => {
          const theme = getRepoTheme(repo.scoreColor, repo.score);
          const crit = repo.findings?.crit || 0;
          const high = repo.findings?.high || 0;
          const secrets = repo.findings?.secrets || 0;

          return (
            <div
              key={repo.id}
              className={`surface-1 rounded-xl overflow-visible relative group hover:-translate-y-1 transition-transform duration-200 cursor-pointer ${theme.glow}`}
              onClick={() => setSelectedRepo(repo)}
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${theme.bar} ${repo.isScanning ? 'opacity-50' : ''}`}></div>
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shadow-inner shrink-0">
                      <FolderGit2 className="text-primary" size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-title-md text-title-md text-on-surface font-semibold group-hover:text-primary transition-colors truncate">{repo.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-surface-variant text-on-surface-variant">{repo.visibility || 'Public'}</span>
                        <span className="text-outline text-xs">•</span>
                        <span className="font-body-sm text-body-sm text-outline flex items-center gap-1 truncate"><Clock size={14} className="shrink-0" /> {repo.lang || 'Unknown'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setOpenMenuId(openMenuId === repo.id ? null : repo.id)}
                      className="text-outline hover:text-on-surface transition-colors p-1 rounded hover:bg-surface-variant cursor-pointer"
                      aria-label="Repository actions"
                    >
                      <MoreVertical size={20} />
                    </button>
                    {openMenuId === repo.id && (
                      <div className="absolute right-0 mt-1 w-44 bg-surface-container-high border border-outline-variant/40 rounded-lg shadow-xl py-1 z-30">
                        <button
                          onClick={() => { setOpenMenuId(null); setSelectedRepo(repo); }}
                          className="w-full text-left px-3 py-2 text-sm text-on-surface hover:bg-surface-variant/50 cursor-pointer"
                        >
                          View Findings
                        </button>
                        <button
                          onClick={() => { setOpenMenuId(null); handleDeleteRepo(repo); }}
                          className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 size={14} /> Remove Repo
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-surface-container-lowest/50 rounded-lg p-3 border border-outline-variant/20 flex items-center gap-3">
                    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <path className="text-surface-variant" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                        <path className={`${theme.stroke} score-circle`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${repo.score}, 100`} strokeLinecap="round" strokeWidth="3"></path>
                      </svg>
                      <span className={`absolute font-label-caps text-label-caps font-bold ${theme.stroke}`}>{repo.score}</span>
                    </div>
                    <div>
                      <p className="font-label-caps text-label-caps text-outline uppercase">Health</p>
                      <p className={`font-body-sm text-body-sm ${theme.text} font-medium`}>{repo.status}</p>
                    </div>
                  </div>
                  <div className="bg-surface-container-lowest/50 rounded-lg p-3 border border-outline-variant/20 flex flex-col justify-center">
                    <div className={`flex items-center gap-2 ${crit > 0 ? 'text-red-400' : high > 0 ? 'text-amber-400' : 'text-outline'} mb-1`}>
                      <Bug size={16} />
                      <span className="font-body-sm text-body-sm font-bold">{crit > 0 ? `${crit} Crit` : high > 0 ? `${high} High` : '0 Vulns'}</span>
                    </div>
                    <div className={`flex items-center gap-2 ${secrets > 0 ? 'text-orange-400' : 'text-outline'}`}>
                      <Key size={16} />
                      <span className="font-body-sm text-body-sm font-bold">{secrets} Secrets</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-outline-variant/20 pt-4 gap-2">
                  {repo.isScanning ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 font-label-caps text-label-caps border border-blue-500/20">
                      <RefreshCw size={14} className="animate-spin" /> Scanning...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-green-500/10 text-green-400 font-label-caps text-label-caps border border-green-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> Scanned
                    </span>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setWebhookRepo(repo);
                        setWebhookUrl('');
                      }}
                      className="px-3 py-1.5 rounded-md bg-surface-container-highest border border-outline-variant/30 font-body-sm text-body-sm text-on-surface hover:border-primary/50 transition-colors cursor-pointer"
                    >
                      Enable CI/CD
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); triggerScan(repo.id); }}
                      disabled={repo.isScanning}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary-container/20 text-primary font-body-sm text-body-sm font-semibold hover:bg-primary-container/30 transition-colors ${repo.isScanning ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      {repo.isScanning ? <RefreshCw size={14} className="animate-spin shrink-0" /> : <Radar size={14} className="shrink-0" />}
                      <span>Scan Now</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Connect Repo Modal */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setIsConnectModalOpen(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2 flex items-center gap-2">
              <FolderGit2 className="text-primary" size={22} /> Connect Repository
            </h3>
            <p className="text-sm text-on-surface-variant mb-5">
              Enter the Git repository URL to add it to your RepoGuard workspace.
            </p>
            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Git Repository URL</label>
                <input
                  type="url"
                  required
                  value={newRepoUrl}
                  onChange={(e) => setNewRepoUrl(e.target.value)}
                  placeholder="https://github.com/OWASP/NodeGoat.git"
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2.5 text-sm text-on-surface font-code-sm focus:outline-none focus:border-primary"
                />
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => { setNewRepoUrl('https://github.com/OWASP/NodeGoat.git'); setNewRepoLang('JavaScript'); }}
                    className="text-[11px] px-2 py-0.5 rounded bg-surface-variant text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    + OWASP/NodeGoat
                  </button>
                  <button
                    type="button"
                    onClick={() => { setNewRepoUrl('https://github.com/prajesh7894/RepoGuard.git'); setNewRepoLang('TypeScript'); }}
                    className="text-[11px] px-2 py-0.5 rounded bg-surface-variant text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    + RepoGuard
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Primary Language</label>
                <select
                  value={newRepoLang}
                  onChange={(e) => setNewRepoLang(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="Unknown">Auto-detect</option>
                  <option value="JavaScript">JavaScript</option>
                  <option value="TypeScript">TypeScript</option>
                  <option value="Python">Python</option>
                  <option value="Go">Go</option>
                  <option value="Java">Java</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsConnectModalOpen(false)} className="px-4 py-2 text-sm text-on-surface-variant hover:text-on-surface cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connecting || !newRepoUrl.trim()}
                  className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-bold hover:bg-primary-container/90 disabled:opacity-50 cursor-pointer"
                >
                  {connecting ? 'Connecting...' : 'Connect Repository'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CI/CD Webhook Modal */}
      {webhookRepo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setWebhookRepo(null)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2 flex items-center gap-2">
              <Webhook className="text-primary" size={22} /> Enable CI/CD Webhook
            </h3>
            <p className="text-sm text-on-surface-variant mb-5">
              Register a GitHub push/PR webhook for <span className="font-semibold text-on-surface">{webhookRepo.name}</span>.
            </p>
            <form onSubmit={handleSaveWebhook} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Public Webhook Endpoint URL</label>
                <input
                  type="url"
                  required
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://repoguard-65au.onrender.com/api/webhooks/github"
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2.5 text-sm text-on-surface font-code-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setWebhookRepo(null)} className="px-4 py-2 text-sm text-on-surface-variant hover:text-on-surface cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingWebhook || !webhookUrl.trim()}
                  className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-bold hover:bg-primary-container/90 disabled:opacity-50 cursor-pointer"
                >
                  {savingWebhook ? 'Registering...' : 'Enable CI/CD'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <RepoDetailsDrawer repo={selectedRepo} onClose={() => setSelectedRepo(null)} onFindingsChanged={fetchRepos} />
    </div>
  );
}
