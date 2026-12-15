import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  Search,
  Filter,
  Download,
  User,
  Settings,
  Key,
  ShieldCheck,
  GitMerge,
  Activity,
  AlertCircle,
  ChevronDown,
  RefreshCw,
  FolderGit2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function AuditLogs() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_audit_logs');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [loading, setLoading] = useState(() => !localStorage.getItem('rg_cached_audit_logs'));
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failure'>('all');

  const fetchLogs = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/audit-logs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const safe = Array.isArray(data) ? data : [];
        setLogs(safe);
        try { localStorage.setItem('rg_cached_audit_logs', JSON.stringify(safe)); } catch {}
      }
    } catch (e) {
      console.error('Failed to fetch audit logs', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLogs();
    const onUpdate = () => fetchLogs();
    window.addEventListener('scan_update', onUpdate);
    return () => window.removeEventListener('scan_update', onUpdate);
  }, [fetchLogs]);

  const getEventIcon = (event: string) => {
    if (event.includes('secrets')) return <Key size={16} className="text-primary" />;
    if (event.includes('scan')) return <Activity size={16} className="text-secondary" />;
    if (event.includes('repo')) return <FolderGit2 size={16} className="text-blue-400" />;
    if (event.includes('settings')) return <Settings size={16} className="text-on-surface-variant" />;
    if (event.includes('pr')) return <GitMerge size={16} className="text-primary" />;
    if (event.includes('auth')) return <User size={16} className="text-warning" />;
    return <ShieldCheck size={16} className="text-primary" />;
  };

  const filteredLogs = logs.filter(log => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      String(log.event || '').toLowerCase().includes(q) ||
      String(log.actor || '').toLowerCase().includes(q) ||
      String(log.resource || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleExportCsv = () => {
    const header = ['Timestamp', 'Event', 'Actor', 'Resource', 'IP Address', 'Status'];
    const rows = filteredLogs.map(l => [l.timestamp, l.event, l.actor, `"${l.resource}"`, l.ipAddress, l.status]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repoguard_audit_logs.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 max-w-7xl mx-auto space-y-4 sm:space-y-6 flex-1 flex flex-col h-full w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface flex items-center gap-2.5 sm:gap-3">
            <ClipboardList className="text-primary w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <span>Live Audit Logs</span>
          </h1>
          <p className="text-on-surface-variant text-xs sm:text-sm mt-1">
            Real-time immutable database ledger of user logins, repository changes, secret rotations, and security scans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={fetchLogs}
            className="flex items-center gap-1.5 sm:gap-2 px-3 py-2 bg-surface-container rounded-lg border border-outline-variant/30 text-on-surface text-xs sm:text-sm font-medium hover:bg-surface-variant transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
            Refresh
          </button>
          <div className="relative flex items-center">
            <Filter className="w-3.5 h-3.5 absolute left-3 text-on-surface-variant pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="appearance-none pl-9 pr-8 py-2 bg-surface-container rounded-lg border border-outline-variant/30 text-on-surface text-xs sm:text-sm font-medium hover:bg-surface-variant transition-colors cursor-pointer outline-none"
            >
              <option value="all">Filter: All</option>
              <option value="success">Filter: Success</option>
              <option value="failure">Filter: Failed</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 text-on-surface-variant pointer-events-none" />
          </div>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 bg-primary-container text-white rounded-lg border border-primary text-xs sm:text-sm font-bold shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="glass-panel p-3 sm:p-4 rounded-xl border border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-4 h-4" />
          <input
            type="text"
            placeholder="Search logs by event, actor, or resource..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-surface-container border border-outline-variant/30 rounded-lg pl-9 sm:pl-10 pr-4 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>
        <div className="text-xs sm:text-sm font-code-sm text-on-surface-variant bg-surface-variant px-3 py-1.5 rounded-lg border border-outline-variant/30">
          Showing: {filteredLogs.length} / {logs.length}
        </div>
      </div>

      <div className="glass-panel rounded-xl border border-outline-variant/30 overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container/50">
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Event</th>
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Actor</th>
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Resource</th>
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Source</th>
                <th className="px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading && logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant">Loading live audit trail...</td>
                </tr>
              ) : filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-surface-variant/30 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="font-code-sm text-sm text-on-surface-variant group-hover:text-on-surface transition-colors">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded bg-surface-container border border-outline-variant/30 flex items-center justify-center">
                        {getEventIcon(log.event)}
                      </div>
                      <span className="font-code-sm text-sm text-on-surface">{log.event}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-surface-variant border border-outline-variant flex items-center justify-center">
                        <User size={12} className="text-on-surface-variant" />
                      </div>
                      <span className="text-sm font-medium text-on-surface">{log.actor}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-on-surface-variant truncate max-w-[240px]" title={log.resource}>
                    {log.resource}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-code-sm text-xs text-on-surface-variant bg-surface-container px-2 py-1 rounded border border-outline-variant/30">
                      {log.ipAddress}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {log.status === 'success' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-secondary/10 text-secondary border border-secondary/20">
                        Success
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-critical/10 text-critical border border-critical/20">
                        <AlertCircle size={12} />
                        Failed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant">
                    {logs.length === 0
                      ? 'No audit events recorded yet. Log in, connect a repo, or run a scan to populate live logs.'
                      : `No logs found matching "${searchTerm}"`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
