import { useEffect, useState } from 'react';
import { ShieldAlert, Search, Filter, Key, CheckCircle2, AlertTriangle, Bot, Eye, EyeOff, RefreshCw, GitPullRequest, ChevronDown, Ban } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AIChatPanel } from '../components/AIChatPanel';

export default function SecretScanner() {
  const { token } = useAuth();
  const [secrets, setSecrets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatFinding, setChatFinding] = useState<any>(null);
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const [rotatingId, setRotatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'rotated' | 'ignored'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'secrets'>('all');

  const toggleVisibility = (id: string) => {
    setVisibleSecrets(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAutoRotate = async (secret: any) => {
    setRotatingId(secret.id);
    try {
      const res = await fetch('/api/secrets/rotate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ type: secret.type, file: secret.file, repo: secret.repo })
      });
      if (!res.ok) throw new Error('Rotation failed');
      setSecrets(prev => prev.map(s => (s.id === secret.id ? { ...s, status: 'rotated' } : s)));
      window.dispatchEvent(new CustomEvent('scan_update', { detail: { type: 'SECRET_ROTATED' } }));
      window.dispatchEvent(new CustomEvent('add_toast', {
        detail: {
          title: 'Secret Auto-Rotated & Logged',
          message: `Revoked ${secret.type} in ${secret.file} and recorded event in Audit Logs.`,
          type: 'success'
        }
      }));
    } catch {
      window.dispatchEvent(new CustomEvent('add_toast', {
        detail: {
          title: 'Rotation Failed',
          message: 'Could not reach backend rotation service.',
          type: 'error'
        }
      }));
    } finally {
      setRotatingId(null);
    }
  };

  const handleIgnoreSecret = (id: string) => {
    setSecrets(prev => prev.map(s => (s.id === id ? { ...s, status: s.status === 'ignored' ? 'open' : 'ignored' } : s)));
  };

  useEffect(() => {
    const fetchScans = async () => {
      if (!token) return;
      try {
        const res = await fetch('/api/scans', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const scans = await res.json();
          const allSecrets: any[] = [];
          scans.forEach((scan: any) => {
            if (scan.findingsDetail) {
              try {
                const findings = JSON.parse(scan.findingsDetail);
                const secretFindings = findings.filter((f: any) => {
                  const t = String(f.type || '').toLowerCase();
                  return !t.includes('dependency') && !t.includes('cve') && !t.includes('sca');
                });

                secretFindings.forEach((f: any, i: number) => {
                  const tLower = String(f.type || '').toLowerCase();
                  const isPureSecret = tLower.includes('secret') || tLower.includes('entropy') || tLower.includes('key') || tLower.includes('password') || tLower.includes('token');
                  allSecrets.push({
                    id: `SEC-${scan.id}-${i}`,
                    repo: scan.repository?.name || 'Unknown',
                    repoUrl: scan.repository?.url || '',
                    type: f.type || 'Exposed Secret',
                    isPureSecret,
                    file: f.file || 'unknown',
                    line: f.line || 1,
                    severity: String(f.severity || 'HIGH').toLowerCase(),
                    match: f.match || '',
                    date: new Date(scan.createdAt).toLocaleDateString(),
                    status: 'open'
                  });
                });
              } catch {}
            }
          });
          setSecrets(allSecrets.slice(0, 100));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchScans();
  }, [token]);

  const criticalCount = secrets.filter(s => s.severity === 'critical' && s.status === 'open').length;
  const resolvedCount = secrets.filter(s => s.status === 'rotated' || s.status === 'resolved' || s.status === 'ignored').length;

  const filteredSecrets = secrets.filter(s => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      s.repo.toLowerCase().includes(q) ||
      s.type.toLowerCase().includes(q) ||
      s.file.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || s.isPureSecret;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <Key className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Secret Scanner</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Detect hardcoded credentials, high-entropy tokens, and SAST flaws across commits.</p>
        </div>
        <div className="flex items-center gap-1 bg-surface-container-highest p-1 rounded-lg border border-outline-variant/30 w-full sm:w-auto">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${categoryFilter === 'all' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            All Code & Secrets
          </button>
          <button
            onClick={() => setCategoryFilter('secrets')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${categoryFilter === 'secrets' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            Secrets Only
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="glass-panel p-4 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-10">
            <Key className="w-10 h-10 sm:w-14 sm:h-14" />
          </div>
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Total Findings</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-on-surface">{secrets.length}</span>
          <span className="text-xs text-warning mt-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3 shrink-0" /> {secrets.filter(s => s.status === 'open').length} open findings</span>
        </div>
        <div className="glass-panel p-4 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-10 text-critical">
            <ShieldAlert className="w-10 h-10 sm:w-14 sm:h-14" />
          </div>
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Critical Severity</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-critical">{criticalCount}</span>
          <span className="text-xs text-on-surface-variant mt-2">Requires immediate rotation</span>
        </div>
        <div className="glass-panel p-4 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-10 text-success">
            <CheckCircle2 className="w-10 h-10 sm:w-14 sm:h-14" />
          </div>
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Rotated / Mitigated</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-success">{resolvedCount}</span>
          <span className="text-xs text-success mt-2">Logged to audit trail</span>
        </div>
      </div>

      <div className="glass-panel rounded-xl flex flex-col overflow-hidden shadow-lg border border-outline-variant/30 flex-1">
        <div className="p-3 sm:p-4 border-b border-outline-variant/30 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 sm:items-center justify-between bg-surface-container-lowest/30">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by repository, secret type, or file..."
              className="w-full bg-surface-container-highest border border-outline-variant/30 rounded-lg pl-9 sm:pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-on-surface"
            />
          </div>
          <div className="relative flex items-center w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 absolute left-3 text-on-surface-variant pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full sm:w-auto appearance-none pl-9 pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-xs sm:text-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
            >
              <option value="all">Status: All</option>
              <option value="open">Status: Open</option>
              <option value="rotated">Status: Rotated</option>
              <option value="ignored">Status: Ignored</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 text-on-surface-variant pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container-highest/20 text-xs uppercase font-label-caps tracking-wider text-on-surface-variant">
                <th className="p-4 font-medium">Secret details</th>
                <th className="p-4 font-medium">Location</th>
                <th className="p-4 font-medium">Severity</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-on-surface-variant">Loading secrets...</td>
                </tr>
              ) : filteredSecrets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-on-surface-variant">
                    {secrets.length === 0 ? 'No secrets found in recent scans.' : 'No findings match your search/filter.'}
                  </td>
                </tr>
              ) : filteredSecrets.map((secret) => (
                <tr key={secret.id} className="hover:bg-surface-variant/20 transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-on-surface mb-1">{secret.type}</div>
                    <div className="text-xs text-on-surface-variant flex items-center gap-2 mb-2">
                      <span className="font-code-sm text-primary">{secret.id}</span>
                      <span>•</span>
                      <span>Found {secret.date}</span>
                    </div>
                    {secret.match && (
                      <div className="flex items-center gap-2 bg-surface-container-lowest/50 border border-outline-variant/30 rounded p-1.5 w-fit">
                        <span className="font-code-sm text-xs text-on-surface-variant/80 tracking-wider max-w-[260px] truncate">
                          {visibleSecrets[secret.id] ? secret.match : '••••••••••••••••••••'}
                        </span>
                        <button
                          onClick={() => toggleVisibility(secret.id)}
                          className="text-outline hover:text-primary transition-colors cursor-pointer"
                          title={visibleSecrets[secret.id] ? 'Hide value' : 'Reveal value'}
                        >
                          {visibleSecrets[secret.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-on-surface mb-1">{secret.repo}</div>
                    <div className="text-xs text-on-surface-variant font-code-sm">{secret.file} <span className="opacity-50">:{secret.line}</span></div>
                  </td>
                  <td className="p-4">
                    {secret.severity === 'critical' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-critical-subtle text-critical border border-critical/20">CRITICAL</span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-warning-subtle text-warning border border-warning/20">{secret.severity.toUpperCase()}</span>
                    )}
                  </td>
                  <td className="p-4">
                    {secret.status === 'open' && (
                      <span className="inline-flex items-center gap-1.5 text-warning font-medium text-xs">
                        <AlertTriangle size={14} /> Open
                      </span>
                    )}
                    {secret.status === 'rotated' && (
                      <span className="inline-flex items-center gap-1.5 text-primary font-medium text-xs">
                        <GitPullRequest size={14} /> Rotated
                      </span>
                    )}
                    {secret.status === 'ignored' && (
                      <span className="inline-flex items-center gap-1.5 text-on-surface-variant font-medium text-xs">
                        <Ban size={14} className="opacity-60" /> Ignored
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setChatFinding({ file: secret.file, line: secret.line, type: secret.type, match: secret.match || '...', repoUrl: secret.repoUrl });
                          setChatOpen(true);
                        }}
                        className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-medium rounded transition-colors cursor-pointer border border-emerald-500/30 flex items-center gap-1"
                      >
                        <Bot size={14} /> Ask AI
                      </button>
                      {secret.status === 'open' && (
                        <button
                          onClick={() => handleAutoRotate(secret)}
                          disabled={rotatingId === secret.id}
                          className="px-3 py-1.5 bg-primary-container hover:bg-primary-container/90 text-white text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1 shadow-md shadow-primary-container/20 disabled:opacity-70"
                        >
                          {rotatingId === secret.id ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                          {rotatingId === secret.id ? 'Rotating...' : 'Auto-Rotate'}
                        </button>
                      )}
                      <button
                        onClick={() => handleIgnoreSecret(secret.id)}
                        title={secret.status === 'ignored' ? 'Re-open finding' : 'Ignore finding'}
                        className="p-1.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded hover:bg-surface-variant"
                      >
                        <Ban size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AIChatPanel
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        finding={chatFinding}
      />
    </div>
  );
}
