import { useEffect, useState } from 'react';
import { Search, Filter, ShieldAlert, Network, CheckCircle2, AlertTriangle, ArrowUpRight, List, GitMerge, ChevronDown, Ban } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import DependencyGraph from '../components/DependencyGraph';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

function parsePackageDetails(f: any) {
  if (f.package && f.version) {
    return {
      pkg: f.package,
      ver: f.version,
      fixedIn: f.fixedIn || 'Latest stable',
      cve: f.cveId || f.type || 'CVE'
    };
  }
  const matchStr = String(f.match || '');
  // Handle JSON style: `"lodash": "^4.17.15"`
  const jsonMatch = matchStr.match(/"([^"]+)"\s*:\s*"([^"]+)"/);
  if (jsonMatch) {
    return { pkg: jsonMatch[1], ver: jsonMatch[2], fixedIn: f.fixedIn || 'Upgrade recommended', cve: f.type || 'SCA' };
  }
  // Handle requirements style: `requests==2.25.1`
  const reqMatch = matchStr.match(/^([a-zA-Z0-9._-]+)\s*[=><~]+\s*([0-9a-zA-Z._-]+)/);
  if (reqMatch) {
    return { pkg: reqMatch[1], ver: reqMatch[2], fixedIn: f.fixedIn || 'Upgrade recommended', cve: f.type || 'SCA' };
  }
  return {
    pkg: matchStr ? (matchStr.length > 28 ? matchStr.substring(0, 28) + '...' : matchStr) : (f.type || 'Unknown'),
    ver: 'detected',
    fixedIn: f.fixedIn || 'Upgrade recommended',
    cve: f.type || 'Vulnerability'
  };
}

export default function DependencyScanner() {
  const { token } = useAuth();
  const [dependencies, setDependencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fixing, setFixing] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');
  const [autoPREnabled, setAutoPREnabled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'medium'>('all');

  const handleFixPR = async (depId: string, finding: any, repoUrl: string) => {
    setFixing(prev => ({ ...prev, [depId]: true }));
    try {
      const response = await fetch('/api/remediate/pr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ finding, repo_url: repoUrl })
      });
      const data = await response.json();

      if (response.ok) {
        setDependencies(prev => prev.map(d =>
          d.id === depId ? { ...d, status: 'patched' } : d
        ));
        showToast('Fix PR Created', `Pull Request opened: ${data.url}`, 'success');
      } else {
        showToast('PR Creation Failed', data.detail || "Make sure GitHub is linked in Settings.", 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('PR Error', err.message || "Failed to create PR.", 'error');
    } finally {
      setFixing(prev => ({ ...prev, [depId]: false }));
    }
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
          const allDeps: any[] = [];
          scans.forEach((scan: any) => {
            if (scan.findingsDetail) {
              try {
                const findings = JSON.parse(scan.findingsDetail);
                const depFindings = findings.filter((f: any) => {
                  const t = String(f.type || '').toLowerCase();
                  return t.includes('dependency') || t.includes('cve') || t.includes('sca') || !t.includes('secret');
                });

                depFindings.forEach((f: any, i: number) => {
                  const parsed = parsePackageDetails(f);
                  allDeps.push({
                    id: `DEP-${scan.id}-${i}`,
                    package: parsed.pkg,
                    version: parsed.ver,
                    repo: scan.repository?.name || 'Unknown',
                    repoUrl: scan.repository?.url || '',
                    finding: f,
                    cve: parsed.cve,
                    severity: String(f.severity || 'HIGH').toLowerCase(),
                    status: 'vulnerable',
                    fixedIn: parsed.fixedIn,
                    date: new Date(scan.createdAt).toLocaleDateString()
                  });
                });
              } catch {}
            }
          });
          setDependencies(allDeps.slice(0, 100));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchScans();
  }, [token]);

  const criticalCount = dependencies.filter(d => d.severity === 'critical' && d.status === 'vulnerable').length;
  const patchedCount = dependencies.filter(d => d.status === 'patched' || d.status === 'ignored').length;

  const filteredDependencies = dependencies.filter(dep => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      dep.package.toLowerCase().includes(q) ||
      dep.cve.toLowerCase().includes(q) ||
      dep.repo.toLowerCase().includes(q);
    const matchesSev = severityFilter === 'all' || dep.severity === severityFilter;
    return matchesSearch && matchesSev;
  });

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <Network className="text-secondary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Dependency Scanner (SCA)</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Real-time OSV vulnerability matching across npm and PyPI dependency trees.</p>
        </div>
        <div className="flex items-center gap-1 bg-surface-container-highest p-1 rounded-lg border border-outline-variant/30 w-full sm:w-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-md flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-surface shadow-sm text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            <List className="w-4 h-4 shrink-0" /> List
          </button>
          <button
            onClick={() => setViewMode('graph')}
            className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-md flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${viewMode === 'graph' ? 'bg-surface shadow-sm text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            <GitMerge className="w-4 h-4 shrink-0" /> Graph
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="glass-panel p-4 sm:p-5 rounded-xl border border-outline-variant/30 flex items-center justify-between col-span-1">
          <div>
            <h3 className="text-on-surface font-semibold mb-1 text-sm sm:text-base">Automated Fixes</h3>
            <p className="text-xs sm:text-sm text-on-surface-variant mb-3 sm:mb-4">RepoGuard can automatically generate Pull Requests.</p>
            <button
              onClick={() => {
                const next = !autoPREnabled;
                setAutoPREnabled(next);
                showToast(
                  next ? 'Auto-PRs Enabled' : 'Auto-PRs Disabled',
                  next ? 'RepoGuard will propose automated patches for new dependency CVEs.' : 'Automated Pull Requests paused.',
                  next ? 'success' : 'info'
                );
              }}
              className={`${autoPREnabled ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-primary-container text-white hover:bg-primary-container/90'} px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer flex items-center gap-2`}
            >
              {autoPREnabled ? "Auto-PRs Enabled" : "Enable Auto-PRs"}
            </button>
          </div>
        </div>
        <div className="glass-panel p-4 sm:p-5 rounded-xl border border-outline-variant/30 flex flex-col justify-center">
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Total Vulnerabilities</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-on-surface">{dependencies.length}</span>
          <span className="text-xs text-warning mt-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3 shrink-0" /> {dependencies.filter(d => d.status === 'vulnerable').length} active issues</span>
        </div>
        <div className="glass-panel p-4 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-10 text-critical">
            <ShieldAlert className="w-10 h-10 sm:w-14 sm:h-14" />
          </div>
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Critical Severity</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-critical">{criticalCount}</span>
          <span className="text-xs text-on-surface-variant mt-2">Requires immediate patch</span>
        </div>
        <div className="glass-panel p-4 sm:p-6 rounded-xl border border-outline-variant/30 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 sm:p-4 opacity-10 text-success">
            <CheckCircle2 className="w-10 h-10 sm:w-14 sm:h-14" />
          </div>
          <span className="font-label-caps text-[11px] sm:text-xs text-on-surface-variant uppercase tracking-wider mb-1.5 sm:mb-2">Patched</span>
          <span className="font-display-lg text-3xl sm:text-4xl font-bold text-success">{patchedCount}</span>
          <span className="text-xs text-success mt-2">PRs created / resolved</span>
        </div>
      </div>

      {viewMode === 'graph' ? (
        <DependencyGraph dependencies={filteredDependencies} onFixPR={handleFixPR} />
      ) : (
        <div className="glass-panel rounded-xl flex flex-col overflow-hidden shadow-lg border border-outline-variant/30 flex-1">
          <div className="p-3 sm:p-4 border-b border-outline-variant/30 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 sm:items-center justify-between bg-surface-container-lowest/30">
            <div className="relative w-full sm:flex-1 sm:min-w-[240px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by package, CVE, or repository..."
                className="w-full bg-surface-container-highest border border-outline-variant/30 rounded-lg pl-9 sm:pl-10 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-on-surface"
              />
            </div>
            <div className="relative flex items-center w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 absolute left-3 text-on-surface-variant pointer-events-none" />
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as any)}
                className="w-full sm:w-auto appearance-none pl-9 pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-xs sm:text-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
              >
                <option value="all">Severity: All</option>
                <option value="critical">Severity: Critical</option>
                <option value="high">Severity: High</option>
                <option value="medium">Severity: Medium</option>
              </select>
              <ChevronDown size={14} className="absolute right-3 text-on-surface-variant pointer-events-none" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-highest/20 text-xs uppercase font-label-caps tracking-wider text-on-surface-variant">
                  <th className="p-4 font-medium">Package & Version</th>
                  <th className="p-4 font-medium">Repository & CVE</th>
                  <th className="p-4 font-medium">Severity</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-on-surface-variant">Loading dependencies...</td>
                  </tr>
                ) : filteredDependencies.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-on-surface-variant">
                      {dependencies.length === 0 ? 'No dependency vulnerabilities found in recent scans.' : 'No dependencies match your search or severity filter.'}
                    </td>
                  </tr>
                ) : filteredDependencies.map((dep) => (
                  <tr key={dep.id} className="hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-on-surface mb-1">{dep.package}</div>
                      <div className="text-xs text-on-surface-variant">
                        Current: <span className="font-code-sm text-amber-300">{dep.version}</span> • Fixed: <span className="font-code-sm text-success">{dep.fixedIn}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-on-surface mb-1">{dep.repo}</div>
                      <div className="text-xs text-on-surface-variant font-code-sm max-w-[300px] truncate" title={dep.cve}>{dep.cve !== 'None' ? dep.cve : 'No CVE'}</div>
                    </td>
                    <td className="p-4">
                      {dep.severity === 'critical' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-critical-subtle text-critical border border-critical/20">CRITICAL</span>
                      ) : dep.severity === 'high' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-warning-subtle text-warning border border-warning/20">HIGH</span>
                      ) : dep.severity === 'medium' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/20">MEDIUM</span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-success-subtle text-success border border-success/20">LOW</span>
                      )}
                    </td>
                    <td className="p-4">
                      {dep.status === 'vulnerable' && (
                        <span className="inline-flex items-center gap-1.5 text-warning font-medium text-xs">
                          <AlertTriangle size={14} /> Vulnerable
                        </span>
                      )}
                      {dep.status === 'patched' && (
                        <span className="inline-flex items-center gap-1.5 text-success font-medium text-xs">
                          <CheckCircle2 size={14} /> Patched
                        </span>
                      )}
                      {dep.status === 'ignored' && (
                        <span className="inline-flex items-center gap-1.5 text-on-surface-variant font-medium text-xs">
                          <Ban size={14} /> Ignored
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        {dep.status === 'vulnerable' && (
                          <button
                            onClick={() => handleFixPR(dep.id, dep.finding, dep.repoUrl)}
                            disabled={fixing[dep.id]}
                            className="px-3 py-1.5 bg-primary-container hover:bg-primary-container/90 text-white text-xs font-medium rounded transition-colors flex items-center gap-1 shadow-[0_0_10px_rgba(37,99,235,0.2)] disabled:opacity-50 cursor-pointer"
                          >
                            {fixing[dep.id] ? 'Fixing...' : 'Fix PR'} {fixing[dep.id] ? null : <ArrowUpRight size={14} />}
                          </button>
                        )}
                        <button
                          onClick={() => setDependencies(prev => prev.map(d => d.id === dep.id ? { ...d, status: d.status === 'ignored' ? 'vulnerable' : 'ignored' } : d))}
                          title={dep.status === 'ignored' ? 'Restore vulnerability' : 'Dismiss'}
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
      )}
    </div>
  );
}
