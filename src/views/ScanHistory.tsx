import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, Download, ChevronDown, CheckCircle2, XCircle, History } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function ScanHistory() {
  const [scans, setScans] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_scans');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [isLoading, setIsLoading] = useState(() => !localStorage.getItem('rg_cached_scans'));
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'critical' | 'failed'>('all');
  const [daysFilter, setDaysFilter] = useState<number>(30);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { token } = useAuth();

  const fetchScans = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/scans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch scans");
      const data = await res.json();
      const safe = Array.isArray(data) ? data.slice(0, 50) : [];
      setScans(safe);
      try {
        localStorage.setItem('rg_cached_scans', JSON.stringify(safe));
      } catch {}
    } catch (error) {
      console.error('Failed to fetch scans:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchScans();
    const handleScanUpdate = () => fetchScans();
    window.addEventListener('scan_update', handleScanUpdate);
    return () => window.removeEventListener('scan_update', handleScanUpdate);
  }, [token, fetchScans]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, daysFilter]);

  const now = Date.now();
  const filteredScans = scans.filter((scan) => {
    const q = searchQuery.trim().toLowerCase();
    const scnCode = `scn-${scan.id.toString().padStart(4, '0')}`;
    const matchesSearch = !q ||
      scnCode.includes(q) ||
      scan.repository?.name?.toLowerCase().includes(q) ||
      scan.status?.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'completed' && scan.status === 'completed') ||
      (statusFilter === 'critical' && scan.critical > 0) ||
      (statusFilter === 'failed' && scan.status !== 'completed');

    const matchesDate =
      daysFilter === 0 ||
      (now - new Date(scan.createdAt).getTime()) <= daysFilter * 86400000;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filteredScans.length / pageSize));
  const paginatedScans = filteredScans.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold">Scan History</h2>
          <p className="font-body-lg text-sm sm:text-body-lg text-on-surface-variant mt-1">Review past security audits and export compliance reports.</p>
        </div>
        <a
          href="/api/scans/export/csv"
          download
          className="flex items-center gap-2 bg-surface-variant text-on-surface px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-body-sm font-medium hover:bg-surface-variant/80 transition-colors border border-outline-variant/30 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          Export All (CSV)
        </a>
      </div>

      <div className="glass-panel rounded-xl flex flex-col overflow-hidden shadow-lg border border-outline-variant/30">
        <div className="p-4 border-b border-outline-variant/30 flex flex-wrap gap-4 items-center justify-between bg-surface-container-lowest/30">
          <div className="relative flex-1 w-full md:min-w-[250px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by repository, scan ID, or status..."
              className="w-full bg-surface-container-highest border border-outline-variant/30 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-on-surface"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex items-center">
              <Filter size={15} className="absolute left-3 text-on-surface-variant pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="appearance-none pl-9 pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="critical">Has Critical</option>
                <option value="failed">Failed</option>
              </select>
              <ChevronDown size={14} className="absolute right-3 text-on-surface-variant pointer-events-none" />
            </div>

            <div className="relative flex items-center">
              <select
                value={daysFilter}
                onChange={(e) => setDaysFilter(Number(e.target.value))}
                className="appearance-none pl-4 pr-8 py-2 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-sm text-on-surface hover:border-outline-variant transition-colors cursor-pointer outline-none"
              >
                <option value={7}>Date: Last 7 Days</option>
                <option value={30}>Date: Last 30 Days</option>
                <option value={0}>Date: All Time</option>
              </select>
              <ChevronDown size={14} className="absolute right-3 text-on-surface-variant pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse md:min-w-full">
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-outline-variant/30 bg-surface-container-highest/20 text-xs uppercase font-label-caps tracking-wider text-on-surface-variant">
                <th className="p-4 font-medium">Scan ID / Date</th>
                <th className="p-4 font-medium">Repository</th>
                <th className="p-4 font-medium">Branch/Ref</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Findings</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-sm flex flex-col md:table-row-group">
              {isLoading ? (
                <tr className="flex flex-col md:table-row p-4 md:p-0">
                  <td colSpan={6} className="p-4 md:p-8 text-center text-on-surface-variant">
                    Loading scan history...
                  </td>
                </tr>
              ) : paginatedScans.length === 0 ? (
                <tr className="flex flex-col md:table-row p-4 md:p-0">
                  <td colSpan={6} className="p-6 sm:p-8 md:p-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-surface-variant/50 flex items-center justify-center mb-3 sm:mb-4">
                        <History className="text-on-surface-variant opacity-70 w-6 h-6 sm:w-7 sm:h-7" />
                      </div>
                      <h4 className="text-lg font-bold text-on-surface mb-2">No matching scans found</h4>
                      <p className="text-sm text-on-surface-variant max-w-sm">
                        {scans.length === 0
                          ? 'Once you connect a repository and run a scan, your security audit history will appear here.'
                          : 'Try adjusting your search or filter criteria.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : paginatedScans.map((scan) => {
                const date = new Date(scan.createdAt);

                return (
                  <tr key={scan.id} className="hover:bg-surface-variant/20 transition-colors flex flex-col md:table-row p-4 md:p-0 gap-2 md:gap-0">
                    <td className="px-2 py-1 md:p-4 flex justify-between md:table-cell border-b border-outline-variant/10 md:border-none">
                      <span className="md:hidden text-xs font-bold text-on-surface-variant uppercase">Scan ID / Date</span>
                      <div className="text-right md:text-left">
                        <div className="font-code-sm text-primary">SCN-{scan.id.toString().padStart(4, '0')}</div>
                        <div className="text-xs text-on-surface-variant mt-1">{date.toLocaleString()}</div>
                      </div>
                    </td>
                    <td className="px-2 py-1 md:p-4 font-medium text-on-surface flex justify-between md:table-cell items-center">
                      <span className="md:hidden text-xs font-bold text-on-surface-variant uppercase">Repository</span>
                      {scan.repository?.name || 'Unknown'}
                    </td>
                    <td className="px-2 py-1 md:p-4 flex justify-between md:table-cell items-center">
                      <span className="md:hidden text-xs font-bold text-on-surface-variant uppercase">Branch</span>
                      <span className="font-code-sm px-2 py-1 bg-surface-variant rounded text-xs text-on-surface-variant">main</span>
                    </td>
                    <td className="px-2 py-1 md:p-4 flex justify-between md:table-cell items-center">
                      <span className="md:hidden text-xs font-bold text-on-surface-variant uppercase">Status</span>
                      {scan.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 text-success text-xs font-medium border border-success/20">
                          <CheckCircle2 size={14} />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-critical/10 text-critical text-xs font-medium border border-critical/20">
                          <XCircle size={14} />
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1 md:p-4 flex justify-between md:table-cell items-center">
                      <span className="md:hidden text-xs font-bold text-on-surface-variant uppercase">Findings</span>
                      <div className="flex gap-2 justify-end md:justify-start">
                        {scan.critical > 0 && <span className="text-xs font-bold text-critical bg-critical/10 px-2 py-0.5 rounded border border-critical/20">{scan.critical} C</span>}
                        {scan.high > 0 && <span className="text-xs font-bold text-warning bg-warning/10 px-2 py-0.5 rounded border border-warning/20">{scan.high} H</span>}
                        {scan.critical === 0 && scan.high === 0 && <span className="text-xs text-on-surface-variant">Clean</span>}
                      </div>
                    </td>
                    <td className="px-2 py-3 md:p-4 text-right flex justify-end gap-1 mt-2 md:mt-0 border-t border-outline-variant/10 md:border-none">
                      <a
                        href={`/api/scans/${scan.id}/export/json`}
                        download
                        className="p-2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-full hover:bg-surface-variant inline-block"
                        title="Download JSON Report"
                      >
                        <Download size={16} />
                      </a>
                      <a
                        href={`/api/scans/${scan.id}/export/csv`}
                        download
                        className="p-2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-full hover:bg-surface-variant inline-block"
                        title="Download CSV Report"
                      >
                        <span className="text-[10px] font-bold">CSV</span>
                      </a>
                      <a
                        href={`/api/scans/${scan.id}/export/pdf`}
                        download
                        className="p-2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-full hover:bg-surface-variant inline-block"
                        title="Download PDF Report"
                      >
                        <span className="text-[10px] font-bold">PDF</span>
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-outline-variant/30 flex flex-col sm:flex-row gap-4 items-center justify-between bg-surface-container-lowest/30 text-sm text-on-surface-variant">
          <div>
            Showing {filteredScans.length === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredScans.length)} of {filteredScans.length} results
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1 rounded border border-outline-variant/30 hover:bg-surface-variant transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-xs px-2">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1 rounded border border-outline-variant/30 hover:bg-surface-variant transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
