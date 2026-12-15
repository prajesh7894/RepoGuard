import { useState, useEffect, useCallback } from 'react';
import { Shield, Radar, AlertTriangle, Puzzle, MoreVertical, FolderCode, TrendingUp, RefreshCw, ScanSearch, Rocket } from 'lucide-react';
import Tooltip from '../components/Tooltip';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { View } from '../types';

function getScoreClasses(scoreColor?: string, score?: number) {
  const key = scoreColor?.split('-')[0] || (score !== undefined ? (score > 80 ? 'green' : score > 50 ? 'yellow' : 'red') : 'green');
  if (key === 'red') {
    return { badge: 'bg-critical-subtle text-critical', text: 'text-critical' };
  }
  if (key === 'yellow') {
    return { badge: 'bg-warning-subtle text-warning', text: 'text-warning' };
  }
  return { badge: 'bg-success-subtle text-success', text: 'text-success' };
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard({ setView }: { setView?: (view: View) => void }) {
  const [repos, setRepos] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_repos');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [scans, setScans] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_scans');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [analytics, setAnalytics] = useState<any>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_analytics');
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });
  const [days, setDays] = useState(7);
  const [isLoading, setIsLoading] = useState(() => !localStorage.getItem('rg_cached_repos'));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickUrl, setQuickUrl] = useState('');

  const { user, token, logout } = useAuth();
  const userName = user?.name ? user.name.split(' ')[0] : (user?.email?.split('@')[0] || 'User');

  const fetchData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [reposRes, scansRes, analyticsRes] = await Promise.all([
        fetch('/api/repos', { headers }),
        fetch('/api/scans', { headers }),
        fetch(`/api/reports/analytics?days=${days}`, { headers })
      ]);

      if (reposRes.status === 401 || scansRes.status === 401) {
        logout();
        return;
      }
      if (!reposRes.ok || !scansRes.ok || !analyticsRes.ok) throw new Error("Failed to fetch data");

      const [reposData, scansData, analyticsData] = await Promise.all([
        reposRes.json(),
        scansRes.json(),
        analyticsRes.json()
      ]);

      const safeRepos = Array.isArray(reposData) ? reposData : [];
      const safeScans = Array.isArray(scansData) ? scansData : [];

      setRepos(safeRepos);
      setScans(safeScans);
      setAnalytics(analyticsData);

      try {
        localStorage.setItem('rg_cached_repos', JSON.stringify(safeRepos));
        localStorage.setItem('rg_cached_scans', JSON.stringify(safeScans));
        localStorage.setItem('rg_cached_analytics', JSON.stringify(analyticsData));
      } catch {}
    } catch (error) {
      console.warn('Dashboard fetch issue (cold start / offline):', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token, days]);

  useEffect(() => {
    if (token) fetchData();
    const handleScanUpdate = () => fetchData(false);
    window.addEventListener('scan_update', handleScanUpdate);
    return () => window.removeEventListener('scan_update', handleScanUpdate);
  }, [token, fetchData]);

  const totalCritical = analytics?.severity?.critical || 0;
  const totalHigh = analytics?.severity?.high || 0;
  const totalSecrets = analytics?.severity?.secrets || 0;

  const avgScore = repos.length > 0
    ? Math.round(repos.reduce((sum, repo) => sum + (repo.score ?? 100), 0) / repos.length)
    : 100;

  const scanningCount = repos.filter(r => r.isScanning).length;
  const totalFindings = totalCritical + totalHigh + totalSecrets;
  const critPct = totalFindings > 0 ? Math.round((totalCritical / totalFindings) * 100) : 0;
  const highPct = totalFindings > 0 ? Math.round((totalHigh / totalFindings) * 100) : 0;
  const secretsPct = totalFindings > 0 ? Math.round((totalSecrets / totalFindings) * 100) : 0;

  const pieData = [
    { name: 'Critical', value: totalCritical, color: '#f87171' },
    { name: 'High', value: totalHigh, color: '#fbbf24' },
    { name: 'Secrets', value: totalSecrets, color: '#f97316' },
  ].filter(d => d.value > 0);

  const dynamicVulnerabilityData = analytics?.trend || [];
  const topRiskyRepos = analytics?.top_risky_repos || [];

  if (isLoading) {
    return (
      <div className="py-6 px-4 md:px-8 w-full h-full flex flex-col">
        <div className="mb-8 mt-2 animate-pulse">
          <div className="h-8 bg-surface-variant rounded w-64 mb-2"></div>
          <div className="h-4 bg-surface-variant rounded w-48"></div>
        </div>
        <div className="dashboard-grid mb-8">
          <div className="col-span-12 md:col-span-6 lg:col-span-3 glass-card p-6 h-[190px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
          <div className="col-span-12 md:col-span-6 lg:col-span-3 glass-card p-6 h-[190px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
          <div className="col-span-12 md:col-span-6 lg:col-span-3 glass-card p-6 h-[190px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
          <div className="col-span-12 md:col-span-6 lg:col-span-3 glass-card p-6 h-[190px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
        </div>
        <div className="dashboard-grid mb-8">
          <div className="col-span-12 md:col-span-8 glass-card p-6 h-[300px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
          <div className="col-span-12 md:col-span-4 glass-card p-6 h-[300px] animate-pulse bg-surface-variant/50 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col">
      <div className="flex flex-wrap gap-3 sm:gap-4 justify-between items-start sm:items-end mb-5 sm:mb-6 mt-1 sm:mt-2">
        <div className="min-w-0">
          <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg mb-1 sm:mb-2 font-bold gradient-text pb-0.5 sm:pb-1">
            {getGreeting()}, {userName}.
          </h2>
          <p className="text-on-surface-variant text-sm sm:text-body-lg">
            {avgScore >= 80 ? 'Your security posture is looking strong.' : 'Some repositories need security attention.'}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={() => setView && setView('new_scan')}
            className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold py-2 px-3.5 sm:px-4 rounded-lg shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
            title="Start New Security Scan"
          >
            <ScanSearch className="w-4 h-4 shrink-0" />
            <span>New Scan</span>
          </button>
          <button
            onClick={() => fetchData(true)}
            disabled={isRefreshing}
            className="flex items-center justify-center gap-2 bg-surface-variant hover:bg-surface-container-highest text-on-surface text-xs sm:text-sm font-medium py-2 px-3.5 sm:px-4 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Interactive 1-Click Quick Scan Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const target = quickUrl.trim() || 'https://github.com/OWASP/NodeGoat.git';
          try { sessionStorage.setItem('rg_quick_scan_url', target); } catch {}
          setView?.('new_scan');
        }}
        className="glass-panel rounded-xl p-3 sm:p-3.5 mb-6 sm:mb-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 border border-outline-variant/30"
      >
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary px-1 sm:px-2 shrink-0">
          <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Quick Scan
        </div>
        <input
          type="text"
          value={quickUrl}
          onChange={(e) => setQuickUrl(e.target.value)}
          placeholder="Paste public GitHub URL..."
          className="w-full sm:flex-1 sm:min-w-[200px] bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-xs sm:text-sm font-code-sm text-on-surface focus:outline-none focus:border-primary"
        />
        <div className="hidden lg:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setQuickUrl('https://github.com/OWASP/NodeGoat.git')}
            className="px-2.5 py-1.5 rounded-md bg-surface-container-highest border border-outline-variant/30 text-xs text-on-surface-variant hover:text-primary hover:border-primary/40 cursor-pointer"
          >
            NodeGoat Demo
          </button>
          <button
            type="button"
            onClick={() => setQuickUrl('https://github.com/prajesh7894/RepoGuard.git')}
            className="px-2.5 py-1.5 rounded-md bg-surface-container-highest border border-outline-variant/30 text-xs text-on-surface-variant hover:text-primary hover:border-primary/40 cursor-pointer"
          >
            RepoGuard
          </button>
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto justify-center px-4 py-2 bg-primary-container hover:bg-primary-container/90 text-white rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
        >
          <ScanSearch className="w-4 h-4 shrink-0" />
          Launch Scan
        </button>
      </form>

      {repos.length === 0 ? (
        <div className="w-full glass-card rounded-2xl p-6 sm:p-12 flex flex-col items-center justify-center text-center mt-2 sm:mt-4 border border-dashed border-outline-variant/50 relative overflow-hidden">
          <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-surface-container-highest/50 flex items-center justify-center mb-4 sm:mb-6 relative z-10 border border-outline-variant/30">
            <Radar className="w-8 h-8 sm:w-12 sm:h-12 text-primary" />
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-on-surface mb-2 sm:mb-3 relative z-10">Your Dashboard is Waiting</h3>
          <p className="text-xs sm:text-sm md:text-base text-on-surface-variant max-w-lg mb-6 sm:mb-8 relative z-10">
            Connect your first repository to unlock AI-powered security insights, vulnerability tracking, and compliance reporting.
          </p>
          <button
            onClick={() => setView && setView('new_scan')}
            className="bg-primary-container text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl text-sm sm:text-base font-bold hover:bg-primary-container/90 transition-all flex items-center gap-2 relative z-10 shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 cursor-pointer"
          >
            <ScanSearch className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
            Start First Scan
          </button>
        </div>
      ) : (
        <>
          <div className="dashboard-grid mb-6 sm:mb-8">
            <div className={`col-span-12 sm:col-span-6 lg:col-span-3 glass-card rounded-xl p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden ${avgScore >= 80 ? 'bg-success-subtle/5' : (avgScore > 50 ? 'bg-warning-subtle/5' : 'bg-critical-subtle/5')} cursor-default`}>
              <div>
                <h3 className="text-on-surface-variant font-medium text-xs sm:text-sm flex items-center gap-2 mb-3 sm:mb-4">
                  <Shield className={`w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 ${avgScore >= 80 ? "text-success" : (avgScore > 50 ? "text-warning" : "text-critical")}`} />
                  Security Score
                </h3>
                <Tooltip content={`Average security score across ${repos.length} repositories`}>
                  <div className="flex items-end gap-2 sm:gap-3 cursor-help">
                    <span className="font-display-lg text-3xl sm:text-4xl lg:text-[44px] font-bold text-on-surface leading-none">{avgScore}</span>
                    <span className="text-on-surface-variant text-xs sm:text-sm mb-0.5 sm:mb-1">/100</span>
                  </div>
                </Tooltip>
              </div>
              <div className="mt-4 sm:mt-6">
                <Tooltip content="Organization-wide average security posture">
                  <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden cursor-help">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${avgScore >= 80 ? 'bg-emerald-400' : (avgScore > 50 ? 'bg-amber-400' : 'bg-red-400')}`}
                      style={{ width: `${avgScore}%` }}
                    ></div>
                  </div>
                </Tooltip>
                <p className={`${avgScore >= 80 ? 'text-success' : (avgScore > 50 ? 'text-warning' : 'text-critical')} text-xs mt-2 font-medium flex items-center gap-1`}>
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  {avgScore >= 80 ? 'Looking healthy' : 'Action required'}
                </p>
              </div>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 glass-card rounded-xl p-4 sm:p-6 flex flex-col justify-between cursor-default">
              <h3 className="text-on-surface-variant font-medium text-xs sm:text-sm flex items-center gap-2 mb-3 sm:mb-4">
                <Radar className="text-primary w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                Active Scans
              </h3>
              <Tooltip content="Active background & live scans">
                <div className="cursor-help">
                  <span className="font-display-lg text-3xl sm:text-4xl lg:text-[40px] font-bold text-on-surface leading-none">{scanningCount}</span>
                  <div className="flex items-center gap-2 mt-3 sm:mt-4">
                    {scanningCount > 0 ? (
                      <>
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                        <span className="text-xs text-on-surface-variant">Scanning...</span>
                      </>
                    ) : (
                      <span className="text-xs text-on-surface-variant">All scans completed</span>
                    )}
                  </div>
                </div>
              </Tooltip>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 glass-card rounded-xl p-4 sm:p-6 flex flex-col justify-between border-l-4 border-l-error shadow-critical-glow cursor-default">
              <h3 className="text-on-surface-variant font-medium text-xs sm:text-sm flex items-center gap-2 mb-3 sm:mb-4">
                <AlertTriangle className="text-critical w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                Critical Findings
              </h3>
              <div>
                <div className="flex items-end gap-3">
                  <span className="font-display-lg text-3xl sm:text-4xl lg:text-[40px] font-bold text-critical leading-none">{totalCritical}</span>
                </div>
                <div className="mt-3 sm:mt-4 flex gap-2 flex-wrap">
                  {repos.filter(r => r.findings?.crit > 0).slice(0, 3).map(repo => (
                    <Tooltip key={repo.id} content={`${repo.findings.crit} critical findings in ${repo.name}`}>
                      <span
                        onClick={() => setView && setView('repositories')}
                        className="bg-critical-subtle text-critical text-xs px-2 py-1 rounded border border-error/20 flex items-center gap-1 cursor-pointer hover:opacity-80"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-critical"></span> {repo.name}
                      </span>
                    </Tooltip>
                  ))}
                  {totalCritical === 0 && <span className="text-xs text-on-surface-variant">No critical findings</span>}
                </div>
              </div>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 glass-card rounded-xl p-4 sm:p-6 flex flex-col justify-between cursor-default">
              <h3 className="text-on-surface-variant font-medium text-xs sm:text-sm flex items-center gap-2 mb-3 sm:mb-4">
                <Puzzle className="text-warning w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                Dependency & Secret Risks
              </h3>
              <div>
                <div className="flex items-end gap-3">
                  <span className="font-display-lg text-3xl sm:text-4xl lg:text-[40px] font-bold text-warning leading-none">{totalHigh + totalSecrets}</span>
                </div>
                <div className="mt-3 sm:mt-4">
                  <div className="flex justify-between text-xs text-on-surface-variant mb-1">
                    <span>High: {totalHigh}</span>
                    <span>Secrets: {totalSecrets}</span>
                  </div>
                  <div className="w-full flex h-1.5 rounded-full overflow-hidden gap-0.5 bg-surface-variant">
                    <div className="bg-amber-400 h-full" style={{ width: `${totalHigh / Math.max(1, totalHigh + totalSecrets) * 100}%` }}></div>
                    <div className="bg-orange-500 h-full" style={{ width: `${totalSecrets / Math.max(1, totalHigh + totalSecrets) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid mb-8">
            <div className="col-span-12 md:col-span-8 glass-card rounded-xl p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-title-md text-on-surface font-semibold">Vulnerabilities Over Time</h3>
                <select
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="bg-surface-variant border border-outline-variant/30 text-sm text-on-surface rounded-md py-1 pl-3 pr-8 focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                >
                  <option value={7}>Last 7 Days</option>
                  <option value={30}>Last 30 Days</option>
                </select>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dynamicVulnerabilityData} margin={{ top: 5, right: 20, bottom: 5, left: -20 }}>
                    <defs>
                      <linearGradient id="colorCrit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f87171" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorWarn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-outline-variant)" strokeOpacity={0.2} vertical={false} />
                    <XAxis dataKey="name" stroke="var(--color-on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-on-surface-variant)" fontSize={12} tickLine={false} axisLine={false} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: 'var(--color-surface-container-highest)', borderColor: 'var(--color-outline-variant)', borderRadius: '12px', color: 'var(--color-on-surface)' }}
                      itemStyle={{ color: 'var(--color-on-surface)' }}
                      labelStyle={{ fontWeight: 'bold', color: 'var(--color-on-surface)', marginBottom: '8px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Area type="monotone" name="Critical Issues" dataKey="critical" stroke="#f87171" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCrit)" />
                    <Area type="monotone" name="High & Secrets" dataKey="highAndSecrets" stroke="#fbbf24" strokeWidth={2.5} fillOpacity={1} fill="url(#colorWarn)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="col-span-12 md:col-span-4 glass-card rounded-xl p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-title-md text-on-surface font-semibold">Distribution</h3>
                <button
                  onClick={() => setView && setView('reports')}
                  className="text-on-surface-variant hover:text-primary cursor-pointer"
                  title="View Analytics Reports"
                >
                  <MoreVertical size={18} />
                </button>
              </div>
              <div className="flex-1 flex items-center justify-center relative min-h-[160px]">
                {totalFindings > 0 ? (
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={72}
                        paddingAngle={2}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'var(--color-surface-container-highest)', borderColor: 'var(--color-outline-variant)', borderRadius: '8px', color: 'var(--color-on-surface)' }}
                        itemStyle={{ color: 'var(--color-on-surface)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-36 h-36 rounded-full border-[14px] border-surface-variant relative flex items-center justify-center"></div>
                )}
                <div className="absolute inset-0 flex items-center justify-center flex-col z-10 pointer-events-none">
                  <span className="text-2xl font-bold text-on-surface">{totalFindings}</span>
                  <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">Total</span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-400"></span> <span className="text-on-surface-variant">Critical</span></div>
                  <span className="font-medium">{totalCritical} ({critPct}%)</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-400"></span> <span className="text-on-surface-variant">High</span></div>
                  <span className="font-medium">{totalHigh} ({highPct}%)</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-500"></span> <span className="text-on-surface-variant">Secrets</span></div>
                  <span className="font-medium">{totalSecrets} ({secretsPct}%)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid mb-8">
            <div className="col-span-12 glass-card rounded-xl p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-title-md text-on-surface font-semibold">Top Risky Repositories</h3>
                <button
                  onClick={() => setView && setView('reports')}
                  className="text-sm text-primary hover:underline cursor-pointer"
                >
                  View Full Report
                </button>
              </div>
              <div className="w-full h-[220px] sm:h-[240px]">
                {topRiskyRepos.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topRiskyRepos} layout="vertical" margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-outline-variant)" strokeOpacity={0.3} horizontal={true} vertical={false} />
                      <XAxis type="number" stroke="var(--color-on-surface-variant)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis dataKey="name" type="category" stroke="var(--color-on-surface-variant)" fontSize={11} tickLine={false} axisLine={false} width={96} />
                      <RechartsTooltip
                        cursor={{ fill: 'var(--color-surface-variant)', opacity: 0.2 }}
                        contentStyle={{ backgroundColor: 'var(--color-surface-container-highest)', borderColor: 'var(--color-outline-variant)', borderRadius: '8px', color: 'var(--color-on-surface)' }}
                        itemStyle={{ color: 'var(--color-on-surface)' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="critical" name="Critical" stackId="a" fill="#f87171" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="high" name="High" stackId="a" fill="#fbbf24" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="secrets" name="Secrets" stackId="a" fill="#f97316" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-on-surface-variant text-sm">
                    No risky repositories found. You're completely secure!
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-grid pb-12">
            <div className="col-span-12 md:col-span-6 glass-card rounded-xl p-6 cursor-default">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-title-md text-on-surface font-semibold">Recent Activity</h3>
                <button
                  onClick={() => setView && setView('scan_history')}
                  className="text-sm text-primary hover:underline cursor-pointer"
                >
                  Scan History
                </button>
              </div>
              <div className="relative border-l border-outline-variant/30 ml-3 space-y-6 pb-2">
                {scans.slice(0, 4).map((scan) => {
                  const date = new Date(scan.createdAt);
                  const isCrit = scan.critical > 0;
                  const isWarning = scan.high > 0;

                  return (
                    <div key={scan.id} className="relative pl-6">
                      <span className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full ${isCrit ? 'bg-red-400' : isWarning ? 'bg-amber-400' : 'bg-emerald-400'} ring-4 ring-surface-container`}></span>
                      <p className="text-sm font-medium text-on-surface">
                        {scan.status === 'failed'
                          ? 'Scan Failed'
                          : isCrit
                            ? 'Critical Vulnerabilities Detected'
                            : isWarning
                              ? 'Risks Detected'
                              : 'Scan Completed Cleanly'}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-1 font-code-sm">
                        {scan.repository?.name || 'Unknown Repo'} • {scan.critical} Crit, {scan.high} High
                      </p>
                      <span className="text-[10px] text-outline mt-2 block">{date.toLocaleTimeString()} - {date.toLocaleDateString()}</span>
                    </div>
                  );
                })}
                {scans.length === 0 && <div className="pl-6 text-on-surface-variant text-sm">No recent activity.</div>}
              </div>
            </div>

            <div className="col-span-12 md:col-span-6 glass-card rounded-xl p-6 cursor-default">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-title-md text-on-surface font-semibold">Repository Health</h3>
                <button
                  onClick={() => setView && setView('repositories')}
                  className="text-sm text-primary hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="space-y-3">
                {repos.slice(0, 4).map(repo => {
                  const sc = getScoreClasses(repo.scoreColor, repo.score);
                  return (
                    <div
                      key={repo.id}
                      onClick={() => {
                        try { sessionStorage.setItem('rg_open_repo_id', String(repo.id)); } catch {}
                        setView && setView('repositories');
                      }}
                      className="group flex items-center justify-between p-3 rounded-lg hover:bg-surface-variant/30 transition-colors border border-transparent hover:border-outline-variant/20 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded bg-surface-variant flex items-center justify-center text-on-surface shrink-0">
                          <FolderCode size={16} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-on-surface group-hover:text-primary transition-colors truncate">{repo.name}</h4>
                          <p className="text-xs text-on-surface-variant font-code-sm truncate">{repo.visibility || 'Public'} • {repo.lang || 'Unknown'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`${sc.badge} text-[10px] uppercase font-bold px-2 py-0.5 rounded`}>{repo.status}</span>
                        <div className={`text-sm font-bold ${sc.text}`}>{repo.score}/100</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
