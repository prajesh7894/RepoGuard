import { useEffect, useState } from 'react';
import { BarChart, Download, FileText, Calendar, Filter, ChevronDown } from 'lucide-react';
import Tooltip from '../components/Tooltip';
import { useAuth } from '../contexts/AuthContext';
import ReportBuilderModal from '../components/ReportBuilderModal';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function Reports() {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState<any>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_analytics');
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });
  const [reports, setReports] = useState<any[]>([]);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'critical' | 'clean'>('all');

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!token) return;
      try {
        const [res, scanRes] = await Promise.all([
          fetch('/api/reports/analytics', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/scans', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
        if (scanRes.ok) {
          const scanData = await scanRes.json();
          const generatedReports = (Array.isArray(scanData) ? scanData : []).slice(0, 20).map((scan: any) => ({
            id: `rep-${scan.id}`,
            name: `Scan Report - ${scan.repository?.name || 'Unknown'}`,
            date: new Date(scan.createdAt).toLocaleDateString(),
            type: 'PDF',
            size: '14 KB',
            critical: scan.critical || 0,
            scan
          }));
          setReports(generatedReports);
        }
      } catch (e) {
        console.error("Failed to load reports", e);
      }
    };
    fetchAnalytics();
  }, [token]);

  const filteredReports = reports.filter(r => {
    if (filterType === 'critical') return r.critical > 0;
    if (filterType === 'clean') return r.critical === 0;
    return true;
  });

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-6xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3">
            <BarChart className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Reports & Analytics</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Generate, schedule, and export security compliance reports.</p>
        </div>
        <button
          onClick={() => {
            if (reports.length > 0) {
              setIsBuilderOpen(true);
            } else {
              showToast('No Scans Available', 'Run a security scan first to generate a custom report.', 'info');
            }
          }}
          className="px-4 sm:px-5 py-2 bg-primary-container text-white text-xs sm:text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          Generate New Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="glass-card p-4 sm:p-6 rounded-xl border border-outline-variant/30 cursor-default">
          <h3 className="font-semibold text-on-surface mb-4">Vulnerability Trend (7 Days)</h3>
          <div className="h-32 flex items-end gap-2">
            {analytics?.trend ? analytics.trend.map((item: any, i: number) => {
              const totalIssues = item.critical + item.highAndSecrets;
              return (
                <Tooltip key={i} content={`${item.fullDate}: ${totalIssues} issues`}>
                  <div className="flex-1 w-full bg-primary/30 rounded-t-sm hover:bg-primary/60 transition-colors cursor-crosshair" style={{ height: `${Math.min(100, Math.max(12, totalIssues * 8))}%`, minWidth: '16px' }}></div>
                </Tooltip>
              );
            }) : (
              <div className="flex-1 w-full flex items-center justify-center text-sm text-on-surface-variant">Loading...</div>
            )}
          </div>
          <div className="flex justify-between mt-2 text-xs text-on-surface-variant">
            <span>Past Scans</span>
            <span>Recent</span>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl border border-outline-variant/30 cursor-default">
          <h3 className="font-semibold text-on-surface mb-4">Severity Distribution</h3>
          <div className="flex h-32 items-center justify-center gap-6">
            <Tooltip content={analytics ? `Critical: ${analytics.severity.critical}, High: ${analytics.severity.high}, Secrets: ${analytics.severity.secrets}` : "Loading"}>
              <div className="relative w-24 h-24 rounded-full border-[8px] border-critical flex items-center justify-center cursor-help">
                <span className="text-xl font-bold text-on-surface">{analytics?.severity?.critical || 0}</span>
              </div>
            </Tooltip>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-critical"></div> Critical ({analytics?.severity?.critical || 0})</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-warning"></div> High ({analytics?.severity?.high || 0})</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-secondary"></div> Secrets ({analytics?.severity?.secrets || 0})</div>
            </div>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl border border-outline-variant/30 flex flex-col justify-center cursor-default">
          <h3 className="font-semibold text-on-surface mb-2">Scheduled Reports</h3>
          <p className="text-sm text-on-surface-variant mb-4">Nightly automated scan active</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-surface-variant/20 rounded border border-outline-variant/20">
              <span className="text-sm font-medium">Weekly Executive</span>
              <span className="text-xs text-on-surface-variant flex items-center gap-1"><Calendar size={12} /> Mondays</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-xl flex flex-col overflow-hidden shadow-lg border border-outline-variant/30 flex-1">
        <div className="p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-lowest/30">
          <h3 className="font-semibold text-on-surface">Recent Reports</h3>
          <div className="relative flex items-center">
            <Filter size={15} className="absolute left-3 text-on-surface-variant pointer-events-none" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="appearance-none pl-9 pr-8 py-1.5 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-sm text-on-surface cursor-pointer outline-none"
            >
              <option value="all">Filter: All</option>
              <option value="critical">Filter: With Critical</option>
              <option value="clean">Filter: Clean</option>
            </select>
            <ChevronDown size={14} className="absolute right-2.5 text-on-surface-variant pointer-events-none" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container-highest/20 text-xs uppercase font-label-caps tracking-wider text-on-surface-variant">
                <th className="p-4 font-medium">Report Name</th>
                <th className="p-4 font-medium">Date Generated</th>
                <th className="p-4 font-medium">Format</th>
                <th className="p-4 font-medium">Size</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20 text-sm">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-on-surface-variant">No reports found.</td>
                </tr>
              ) : filteredReports.map((report) => (
                <tr key={report.id} className="hover:bg-surface-variant/20 transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-on-surface flex items-center gap-2">
                      <FileText size={16} className="text-primary" />
                      {report.name}
                    </div>
                  </td>
                  <td className="p-4 text-on-surface-variant">{report.date}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded bg-surface-variant/50 text-xs font-medium border border-outline-variant/20">{report.type}</span>
                  </td>
                  <td className="p-4 text-on-surface-variant">{report.size}</td>
                  <td className="p-4 text-right">
                    <a href={`/api/scans/${report.scan.id}/export/pdf`} download className="p-2 hover:bg-surface-variant text-on-surface-variant hover:text-primary rounded transition-colors cursor-pointer inline-flex" title="Download PDF Report">
                      <Download size={18} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isBuilderOpen && reports.length > 0 && (
        <ReportBuilderModal
          scanId={reports[0].scan.id}
          onClose={() => setIsBuilderOpen(false)}
        />
      )}
    </div>
  );
}
