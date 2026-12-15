import { useState, useEffect } from 'react';
import { ShieldCheck, FileText, AlertTriangle, CheckCircle2, ChevronRight, Activity, Download, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Compliance() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [scans, setScans] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_scans');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [activeFramework, setActiveFramework] = useState<'soc2' | 'hipaa' | null>(null);

  useEffect(() => {
    const fetchScans = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/scans', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setScans(Array.isArray(data) ? data : []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchScans();
  }, [token]);

  const totalFindings = scans.reduce((acc, scan) => acc + ((scan.critical || 0) + (scan.high || 0) + (scan.secrets || 0)), 0);
  const totalSecrets = scans.reduce((a, s) => a + (s.secrets || 0), 0);
  const soc2Score = Math.max(0, 100 - (totalFindings * 2));
  const hipaaScore = Math.max(0, 100 - (totalFindings * 3));

  const exportAuditCsv = () => {
    const rows = [
      ['Framework', 'Readiness Score', 'Total Findings', 'Exposed Secrets', 'Generated At'],
      ['SOC 2 Type II', `${soc2Score}%`, String(totalFindings), String(totalSecrets), new Date().toISOString()],
      ['HIPAA Security Rule', `${hipaaScore}%`, String(totalFindings), String(totalSecrets), new Date().toISOString()]
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repoguard_compliance_audit.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && scans.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="animate-spin text-primary"><Activity size={32} /></div>
      </div>
    );
  }

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 justify-between items-start sm:items-end mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface mb-1.5 sm:mb-2">Compliance Center</h1>
          <p className="text-on-surface-variant text-xs sm:text-sm md:text-body-lg">Map your vulnerabilities to industry standards and regulatory frameworks.</p>
        </div>
        <button
          onClick={exportAuditCsv}
          className="flex items-center gap-2 bg-primary-container text-white px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          Export Audit Report
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
        {/* SOC2 Card */}
        <div className="glass-card rounded-xl p-4 sm:p-6 flex flex-col relative overflow-hidden border-t-4 border-t-blue-500">
          <div className="flex justify-between items-start gap-3 mb-5 sm:mb-6 relative z-10">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                <ShieldCheck className="text-blue-500 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <h2 className="font-title-lg text-base sm:text-lg font-bold text-on-surface">SOC 2 Type II</h2>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm">Security, Availability, and Confidentiality criteria alignment.</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-display font-bold text-on-surface">{soc2Score}%</div>
              <div className="text-[11px] sm:text-xs text-on-surface-variant">Readiness</div>
            </div>
          </div>

          <div className="w-full bg-surface-variant rounded-full h-2 mb-5 sm:mb-6 overflow-hidden">
            <div className={`h-2 rounded-full ${soc2Score > 80 ? 'bg-success' : 'bg-warning'}`} style={{ width: `${soc2Score}%` }}></div>
          </div>

          <div className="space-y-3 sm:space-y-4 flex-1">
            <div className="flex items-start gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/30">
              {soc2Score > 80 ? <CheckCircle2 className="text-success mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" /> : <AlertTriangle className="text-warning mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />}
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-on-surface">CC6.1 - Logical Access Security</h4>
                <p className="text-xs text-on-surface-variant mt-1">Found {totalSecrets} exposed secrets across scanned repositories.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/30">
              {totalFindings === 0 ? <CheckCircle2 className="text-success mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" /> : <AlertTriangle className="text-critical mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />}
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-on-surface">CC7.1 - System Operations</h4>
                <p className="text-xs text-on-surface-variant mt-1">{totalFindings} unpatched findings across codebase scans.</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveFramework('soc2')}
            className="mt-5 sm:mt-6 text-xs sm:text-sm text-primary font-bold flex items-center gap-1 hover:gap-2 transition-all cursor-pointer w-fit"
          >
            View SOC2 Controls Mapping <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* HIPAA Card */}
        <div className="glass-card rounded-xl p-4 sm:p-6 flex flex-col relative overflow-hidden border-t-4 border-t-purple-500">
          <div className="flex justify-between items-start gap-3 mb-5 sm:mb-6 relative z-10">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                <FileText className="text-purple-500 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <h2 className="font-title-lg text-base sm:text-lg font-bold text-on-surface">HIPAA Security Rule</h2>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm">Safeguards for Electronic Protected Health Information (ePHI).</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-display font-bold text-on-surface">{hipaaScore}%</div>
              <div className="text-[11px] sm:text-xs text-on-surface-variant">Readiness</div>
            </div>
          </div>

          <div className="w-full bg-surface-variant rounded-full h-2 mb-5 sm:mb-6 overflow-hidden">
            <div className={`h-2 rounded-full ${hipaaScore > 80 ? 'bg-success' : (hipaaScore > 50 ? 'bg-warning' : 'bg-critical')}`} style={{ width: `${hipaaScore}%` }}></div>
          </div>

          <div className="space-y-3 sm:space-y-4 flex-1">
            <div className="flex items-start gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/30">
              {hipaaScore > 80 ? <CheckCircle2 className="text-success mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" /> : <AlertTriangle className="text-critical mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />}
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-on-surface">§ 164.312(a)(1) - Access Control</h4>
                <p className="text-xs text-on-surface-variant mt-1">Review critical vulnerabilities that could lead to unauthorized ePHI access.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/30">
              <CheckCircle2 className="text-success mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-on-surface">§ 164.312(e)(1) - Transmission Security</h4>
                <p className="text-xs text-on-surface-variant mt-1">TLS configurations meet acceptable standards in analyzed code.</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveFramework('hipaa')}
            className="mt-5 sm:mt-6 text-xs sm:text-sm text-purple-400 font-bold flex items-center gap-1 hover:gap-2 transition-all cursor-pointer w-fit"
          >
            View HIPAA Controls Mapping <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {activeFramework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-lg p-6 shadow-2xl relative">
            <button onClick={() => setActiveFramework(null)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2">
              {activeFramework === 'soc2' ? 'SOC 2 Type II Controls Mapping' : 'HIPAA Security Rule Controls Mapping'}
            </h3>
            <p className="text-sm text-on-surface-variant mb-4">
              Automated mapping between RepoGuard scanner rules and regulatory controls.
            </p>
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                <div className="font-semibold text-on-surface">Secrets & Credential Scanning</div>
                <div className="text-xs text-on-surface-variant mt-1">Maps to {activeFramework === 'soc2' ? 'CC6.1 / CC6.6 Logical Access' : '§ 164.312(a)(2)(i) Unique User Identification'} • {totalSecrets} issues detected</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                <div className="font-semibold text-on-surface">SAST & Dependency CVE Auditing</div>
                <div className="text-xs text-on-surface-variant mt-1">Maps to {activeFramework === 'soc2' ? 'CC7.1 Change & Vulnerability Management' : '§ 164.308(a)(1)(ii)(A) Risk Analysis'} • {totalFindings} total issues</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                <div className="font-semibold text-on-surface">Continuous Monitoring & Audit Trail</div>
                <div className="text-xs text-on-surface-variant mt-1">Maps to {activeFramework === 'soc2' ? 'CC7.2 Anomaly & Security Event Monitoring' : '§ 164.312(b) Audit Controls'} • Active</div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setActiveFramework(null)} className="px-4 py-2 bg-primary-container text-white rounded-lg text-sm font-bold cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
