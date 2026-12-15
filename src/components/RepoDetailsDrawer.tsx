import { useState, useEffect } from 'react';
import { X, ShieldAlert, Code, ExternalLink, GitBranch, Download, Loader2, Sparkles, CheckCircle2, GitPullRequest, Search, Bot, Copy, Check } from 'lucide-react';
import PdfReportTemplate from './PdfReportTemplate';
import { AIChatPanel } from './AIChatPanel';
import { useAuth } from '../contexts/AuthContext';

function getScoreStrokeClass(scoreColor?: string, score?: number) {
  const key = scoreColor?.split('-')[0] || (score !== undefined ? (score > 80 ? 'green' : score > 50 ? 'yellow' : 'red') : 'green');
  if (key === 'red') return 'text-red-500';
  if (key === 'yellow') return 'text-amber-400';
  return 'text-emerald-400';
}

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function RepoDetailsDrawer({
  repo,
  onClose,
  onFindingsChanged,
}: {
  repo: any;
  onClose: () => void;
  onFindingsChanged?: () => void;
}) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [aiReviews, setAiReviews] = useState<Record<number, any>>({});
  const [aiLoading, setAiLoading] = useState<Record<number, boolean>>({});
  const [prLoading, setPrLoading] = useState<Record<number, boolean>>({});
  const [prSuccess, setPrSuccess] = useState<Record<number, string>>({});
  const [jiraLoading, setJiraLoading] = useState<Record<number, boolean>>({});
  const [jiraSuccess, setJiraSuccess] = useState<Record<number, string>>({});
  const [showIgnored, setShowIgnored] = useState(false);
  const [findingSearch, setFindingSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'CRITICAL' | 'HIGH' | 'SECRET'>('all');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatFinding, setChatFinding] = useState<any>(null);
  const [copiedFixIdx, setCopiedFixIdx] = useState<number | null>(null);
  const { token } = useAuth();

  const [localFindings, setLocalFindings] = useState<any[]>([]);

  useEffect(() => {
    if (repo?.findings?.detail) {
      setLocalFindings(repo.findings.detail);
    } else {
      setLocalFindings([]);
    }
    setAiReviews({});
    setAiLoading({});
    setPrLoading({});
    setPrSuccess({});
    setJiraLoading({});
    setJiraSuccess({});
  }, [repo?.id, repo?.findings?.detail]);

  if (!repo) return null;

  const scoreColorClass = getScoreStrokeClass(repo.scoreColor, repo.score);

  const handleCreatePR = async (idx: number, finding: any) => {
    setPrLoading(prev => ({ ...prev, [idx]: true }));
    try {
      const response = await fetch('/api/remediate/pr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          finding,
          repo_url: repo.url
        })
      });
      const data = await response.json();

      if (response.ok) {
        setPrSuccess(prev => ({ ...prev, [idx]: data.url }));
        showToast('Pull Request Created', 'Auto-fix Pull Request opened on GitHub.', 'success');
      } else {
        showToast('PR Creation Failed', data.detail || 'Make sure GitHub is linked in Settings.', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('PR Creation Error', err.message || 'Failed to create PR.', 'error');
    } finally {
      setPrLoading(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleCreateJira = async (idx: number, finding: any) => {
    setJiraLoading(prev => ({ ...prev, [idx]: true }));
    try {
      const res = await fetch('/api/remediate/jira', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          repo_url: repo.url,
          finding
        })
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || 'Failed to create Jira Issue');
      }
      const data = await res.json();
      setJiraSuccess(prev => ({ ...prev, [idx]: data.url }));
      showToast('Jira Issue Created', 'Vulnerability exported to Jira.', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Jira Failed', err.message || 'Configure Jira Webhook in Settings first.', 'error');
    } finally {
      setJiraLoading(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleAiReview = async (idx: number, finding: any) => {
    const codeSnippet = finding.snippet || finding.match || finding.type;
    if (!codeSnippet) return;

    setAiLoading(prev => ({ ...prev, [idx]: true }));
    try {
      const response = await fetch('/api/ai-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code: codeSnippet })
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();

      if (data && data.vulns && data.vulns.length > 0) {
        setAiReviews(prev => ({ ...prev, [idx]: data.vulns[0] }));
      } else {
        setAiReviews(prev => ({ ...prev, [idx]: { error: "AI could not definitively identify a vulnerability in this snippet." } }));
      }
    } catch (error) {
      console.error("AI Review failed:", error);
      setAiReviews(prev => ({ ...prev, [idx]: { error: "AI review failed. Check API key or try again." } }));
    } finally {
      setAiLoading(prev => ({ ...prev, [idx]: false }));
    }
  };

  const handleIgnore = async (idx: number, finding: any, reason: string) => {
    try {
      const response = await fetch(`/api/repos/${repo.id}/findings/ignore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ findingHash: finding.hash, reason })
      });
      if (response.ok) {
        setLocalFindings(prev => prev.map((f, i) => i === idx ? { ...f, isIgnored: true } : f));
        onFindingsChanged?.();
      }
    } catch (e) {
      console.error("Failed to ignore finding", e);
    }
  };

  const handleUnignore = async (idx: number, finding: any) => {
    try {
      const response = await fetch(`/api/repos/${repo.id}/findings/unignore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ findingHash: finding.hash, reason: "unignore" })
      });
      if (response.ok) {
        setLocalFindings(prev => prev.map((f, i) => i === idx ? { ...f, isIgnored: false } : f));
        onFindingsChanged?.();
      }
    } catch (e) {
      console.error("Failed to unignore finding", e);
    }
  };

  const handleDownloadPdf = async () => {
    const element = document.getElementById('hidden-pdf-template');
    if (!element) return;

    setIsGeneratingPdf(true);
    try {
      // @ts-ignore
      const html2pdf = (await import('html2pdf.js')).default;

      const opt = {
        margin: 0,
        filename: `RepoGuard-Report-${repo.name}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'in' as const, format: 'letter' as const, orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('Error generating PDF:', err);
      showToast('PDF Error', 'Could not generate PDF report.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const visibleFindings = localFindings.filter((f) => {
    if (f.isIgnored && !showIgnored) return false;
    const q = findingSearch.trim().toLowerCase();
    const matchesSearch = !q ||
      String(f.file || '').toLowerCase().includes(q) ||
      String(f.type || '').toLowerCase().includes(q) ||
      String(f.match || '').toLowerCase().includes(q);
    const sev = String(f.severity || '').toUpperCase();
    const isSec = String(f.type || '').toLowerCase().includes('secret');
    const matchesFilter =
      severityFilter === 'all' ||
      (severityFilter === 'SECRET' ? isSec : sev === severityFilter);
    return matchesSearch && matchesFilter;
  });

  return (
    <>
      <div className="fixed inset-0 bg-background/60 z-[100] backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="fixed top-0 right-0 h-full w-full sm:w-[600px] max-w-[100vw] bg-surface-container-highest border-l border-outline-variant/30 shadow-2xl z-[101] flex flex-col overflow-y-auto animate-view-in">

        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-outline-variant/30 bg-surface/80 backdrop-blur-md sticky top-0 z-10 gap-2">
          <div className="min-w-0">
            <h2 className="font-title-md font-bold text-on-surface text-lg sm:text-xl truncate">{repo.name}</h2>
            <div className="flex items-center gap-2.5 sm:gap-3 mt-1 sm:mt-2 text-xs sm:text-sm text-on-surface-variant">
              <span className="flex items-center gap-1"><GitBranch className="w-3.5 h-3.5 shrink-0" /> main</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Code className="w-3.5 h-3.5 shrink-0" /> {repo.lang || 'Unknown'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 sm:gap-2 bg-primary-container text-white rounded text-xs sm:text-sm hover:bg-primary-container/90 transition-colors disabled:opacity-50 cursor-pointer"
              title="Download PDF Report"
            >
              {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span className="hidden sm:inline">{isGeneratingPdf ? 'Generating...' : 'PDF Report'}</span>
            </button>
            <button onClick={onClose} aria-label="Close drawer" className="p-1.5 sm:p-2 rounded-full text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors cursor-pointer">
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        {/* HIDDEN PDF TEMPLATE CONTAINER */}
        <div style={{ position: 'absolute', top: '-9999px', left: '-9999px', opacity: 0, zIndex: -1 }}>
          <div id="hidden-pdf-template">
            <PdfReportTemplate repo={repo} />
          </div>
        </div>

        <div id="pdf-report-content" className="p-4 sm:p-6 flex flex-col gap-5 sm:gap-8 bg-surface-container-highest">
          {/* Overview Score */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 p-4 sm:p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-center sm:text-left">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-surface-variant" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                <path className={`${scoreColorClass} score-circle`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${repo.score}, 100`} strokeLinecap="round" strokeWidth="3"></path>
              </svg>
              <span className={`absolute text-2xl sm:text-3xl font-bold ${scoreColorClass}`}>{repo.score}</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-on-surface mb-1">Security Posture</h3>
              <p className="text-sm text-on-surface-variant mb-4">
                This repository is currently in a <span className="font-semibold text-on-surface">{repo.status}</span> state.
              </p>
              <div className="flex gap-4">
                <div className="flex flex-col">
                  <span className="text-xs text-outline uppercase font-label-caps mb-1">Critical</span>
                  <span className="text-xl font-bold text-critical">{repo.findings?.crit || 0}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-outline uppercase font-label-caps mb-1">High</span>
                  <span className="text-xl font-bold text-warning">{repo.findings?.high || 0}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-outline uppercase font-label-caps mb-1">Secrets</span>
                  <span className="text-xl font-bold text-orange-400">{repo.findings?.secrets || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Finding Details */}
          <div>
            <h3 className="font-title-md font-semibold text-on-surface mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShieldAlert className="text-critical" size={20} />
                Findings ({visibleFindings.length})
              </span>
              <button
                onClick={() => setShowIgnored(!showIgnored)}
                className="text-sm font-medium text-primary hover:underline cursor-pointer"
              >
                {showIgnored ? "Hide Ignored" : "Show Ignored"}
              </button>
            </h3>

            <div className="flex flex-wrap gap-2 mb-4">
              <div className="relative flex-1 min-w-[160px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
                <input
                  type="text"
                  value={findingSearch}
                  onChange={(e) => setFindingSearch(e.target.value)}
                  placeholder="Filter by file or vulnerability..."
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg pl-8 pr-3 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex gap-1">
                {(['all', 'CRITICAL', 'HIGH', 'SECRET'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setSeverityFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                      severityFilter === f
                        ? 'bg-primary-container text-white'
                        : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant/30 hover:text-on-surface'
                    }`}
                  >
                    {f === 'all' ? 'All' : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {visibleFindings.length > 0 ? (
                localFindings.map((finding: any, idx: number) => {
                  if (!visibleFindings.includes(finding)) return null;

                  const sev = String(finding.severity || 'HIGH').toUpperCase();
                  const isSecret = String(finding.type || '').toLowerCase().includes('secret');
                  const titleText = finding.description || finding.type || 'Security Issue';

                  return (
                    <div key={idx} className={`rounded-xl border ${finding.isIgnored ? 'border-outline-variant/30 bg-surface-container/50 opacity-60' : isSecret ? 'border-orange-500/30 bg-orange-500/5' : sev === 'CRITICAL' ? 'border-critical/30 bg-critical-subtle/5' : 'border-warning/30 bg-warning-subtle/5'} overflow-hidden transition-all`}>
                      <div className={`p-4 border-b ${finding.isIgnored ? 'border-outline-variant/20 bg-surface-container' : isSecret ? 'border-orange-500/20 bg-orange-500/5' : sev === 'CRITICAL' ? 'border-critical/20 bg-critical/5' : 'border-warning/20 bg-warning/5'} flex flex-wrap gap-2 justify-between items-start`}>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={`${isSecret ? 'bg-orange-500 text-background' : sev === 'CRITICAL' ? 'bg-critical text-background' : 'bg-warning text-background'} text-[10px] uppercase font-bold px-1.5 py-0.5 rounded`}>
                              {isSecret ? 'Secret' : sev}
                            </span>
                            <span className={`font-code-sm text-sm ${isSecret ? 'text-orange-400' : sev === 'CRITICAL' ? 'text-critical' : 'text-warning'} font-semibold break-words`}>
                              {titleText}
                            </span>
                          </div>
                          <h4 className="font-medium text-xs text-on-surface-variant">{finding.isIgnored ? "Ignored Finding" : "Security Issue Detected"}</h4>
                        </div>
                        {finding.isIgnored ? (
                          <button onClick={() => handleUnignore(idx, finding)} className="text-xs text-primary hover:underline font-medium cursor-pointer">Unignore</button>
                        ) : (
                          <div className="flex gap-2 shrink-0">
                            <button onClick={() => handleIgnore(idx, finding, 'accept_risk')} className="text-xs border border-outline-variant/50 hover:bg-surface-variant px-2 py-1 rounded text-on-surface-variant font-medium transition-colors cursor-pointer">Accept Risk</button>
                            <button onClick={() => handleIgnore(idx, finding, 'false_positive')} className="text-xs border border-outline-variant/50 hover:bg-surface-variant px-2 py-1 rounded text-on-surface-variant font-medium transition-colors cursor-pointer">False Positive</button>
                          </div>
                        )}
                      </div>
                      <div className="p-4 bg-surface-container-lowest flex flex-col gap-4">
                        <div className="rounded-md overflow-hidden border border-outline-variant/30 font-code-sm text-xs">
                          <div className="bg-surface-variant px-3 py-1 text-on-surface-variant border-b border-outline-variant/30 flex justify-between gap-2">
                            <span className="truncate">{finding.file}</span>
                            <span className="shrink-0">Line {finding.line}</span>
                          </div>
                          <div className="p-3 bg-surface-container-lowest overflow-x-auto text-on-surface whitespace-pre">
                            <div className={`${isSecret ? 'bg-orange-500/20 border-orange-500 text-orange-400' : sev === 'CRITICAL' ? 'bg-critical/20 border-critical text-critical' : 'bg-warning/20 border-warning text-warning'} -mx-3 px-3 py-0.5 border-l-2`}>
                              {finding.line}: {finding.snippet || finding.match}
                            </div>
                          </div>
                        </div>

                        {!finding.isIgnored && (
                          <div className="mt-2">
                            {!aiReviews[idx] && !aiLoading[idx] && (
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() => handleAiReview(idx, finding)}
                                  className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm bg-primary/10 text-primary hover:bg-primary/20 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg transition-colors font-medium border border-primary/20 cursor-pointer"
                                >
                                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Analyze with AI
                                </button>
                                <button
                                  onClick={() => {
                                    setChatFinding({
                                      file: finding.file || 'unknown',
                                      line: finding.line || 1,
                                      type: finding.type || 'Vulnerability',
                                      match: finding.snippet || finding.match || '',
                                      repoUrl: repo.url
                                    });
                                    setChatOpen(true);
                                  }}
                                  className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg transition-colors font-medium border border-emerald-500/30 cursor-pointer"
                                >
                                  <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Ask AI Architect
                                </button>
                                {prSuccess[idx] ? (
                                  <a href={prSuccess[idx]} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm bg-surface-variant text-on-surface px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg font-medium hover:opacity-90">
                                    <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> View PR
                                  </a>
                                ) : (
                                  <button
                                    onClick={() => handleCreatePR(idx, finding)}
                                    disabled={prLoading[idx]}
                                    className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm bg-[#2ea043] hover:bg-[#2c974b] text-white px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg transition-colors font-medium disabled:opacity-50 cursor-pointer"
                                  >
                                    {prLoading[idx] ? (
                                      <><Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0" /> Generating Fix...</>
                                    ) : (
                                      <><GitPullRequest className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> 1-Click Auto-Fix PR</>
                                    )}
                                  </button>
                                )}

                                {jiraSuccess[idx] ? (
                                  <a href={jiraSuccess[idx]} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm bg-[#0052CC]/15 text-blue-400 px-3.5 py-2 rounded-lg font-medium">
                                    <ExternalLink size={16} /> View Ticket
                                  </a>
                                ) : (
                                  <button
                                    onClick={() => handleCreateJira(idx, finding)}
                                    disabled={jiraLoading[idx]}
                                    className="flex items-center gap-2 text-sm bg-surface-variant text-on-surface hover:bg-surface-variant/80 px-3.5 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 cursor-pointer"
                                  >
                                    {jiraLoading[idx] ? (
                                      <><Loader2 size={16} className="animate-spin" /> Creating...</>
                                    ) : (
                                      <><span className="font-bold">J</span> Create Jira Issue</>
                                    )}
                                  </button>
                                )}
                              </div>
                            )}

                            {prSuccess[idx] && (
                              <div className="flex items-center gap-2 text-success text-sm font-medium p-3 bg-success/10 border border-success/20 rounded-lg mt-2">
                                <CheckCircle2 size={16} />
                                Pull Request created successfully!
                              </div>
                            )}
                            {jiraSuccess[idx] && (
                              <div className="flex items-center gap-2 text-blue-400 text-sm font-medium p-3 bg-[#0052CC]/10 border border-[#0052CC]/20 rounded-lg mt-2">
                                <CheckCircle2 size={16} />
                                Jira Issue created successfully!
                              </div>
                            )}

                            {aiLoading[idx] && (
                              <div className="flex items-center gap-3 text-primary text-sm p-3 bg-primary/5 rounded-lg border border-primary/10">
                                <Loader2 size={16} className="animate-spin" />
                                <span>Gemini is analyzing this code snippet...</span>
                              </div>
                            )}

                            {aiReviews[idx] && !aiReviews[idx].error && (
                              <div className="bg-surface-variant/30 border border-primary/30 rounded-xl overflow-hidden mt-2">
                                <div className="bg-primary/10 px-4 py-2.5 border-b border-primary/20 flex items-center gap-2 text-primary font-medium text-sm">
                                  <Sparkles size={16} /> Gemini AI Insights
                                </div>
                                <div className="p-4 space-y-4">
                                  <div>
                                    <h5 className="text-xs text-outline uppercase font-bold tracking-wider mb-1">Vulnerability Analysis</h5>
                                    <p className="text-sm text-on-surface-variant">{aiReviews[idx].description}</p>
                                  </div>
                                  <div>
                                    <h5 className="text-xs text-outline uppercase font-bold tracking-wider mb-1">Recommendation</h5>
                                    <p className="text-sm text-on-surface-variant flex items-start gap-2">
                                      <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" />
                                      <span>{aiReviews[idx].recommendation}</span>
                                    </p>
                                  </div>

                                  {aiReviews[idx].fixedCode && (
                                    <div className="mt-4">
                                      <div className="flex items-center justify-between mb-2">
                                        <h5 className="text-xs text-outline uppercase font-bold tracking-wider">Suggested Fix</h5>
                                        <button
                                          onClick={() => {
                                            navigator.clipboard.writeText(aiReviews[idx].fixedCode);
                                            setCopiedFixIdx(idx);
                                            setTimeout(() => setCopiedFixIdx(null), 1500);
                                          }}
                                          className="text-xs text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                        >
                                          {copiedFixIdx === idx ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy Fix</>}
                                        </button>
                                      </div>
                                      <div className="rounded-md border border-outline-variant/30 bg-[#0d1117] overflow-x-auto p-3">
                                        <pre className="text-[13px] text-green-400 font-code-sm m-0">
                                          {aiReviews[idx].fixedCode}
                                        </pre>
                                      </div>
                                    </div>
                                  )}

                                  <div className="mt-4 pt-4 border-t border-primary/20 flex items-center justify-end">
                                    {!prSuccess[idx] && (
                                      <button
                                        onClick={() => handleCreatePR(idx, finding)}
                                        disabled={prLoading[idx]}
                                        className="flex items-center gap-2 text-sm bg-[#2ea043] hover:bg-[#2c974b] text-white px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 cursor-pointer"
                                      >
                                        {prLoading[idx] ? (
                                          <><Loader2 size={16} className="animate-spin" /> Generating Fix...</>
                                        ) : (
                                          <><GitPullRequest size={16} /> 1-Click Auto-Fix PR</>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {aiReviews[idx] && aiReviews[idx].error && (
                              <div className="text-sm text-warning p-3 bg-warning-subtle/10 border border-warning/20 rounded-lg">
                                {aiReviews[idx].error}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-on-surface-variant text-sm p-6 text-center border border-outline-variant/30 rounded-xl border-dashed">
                  No critical findings or secrets detected in this scan.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AIChatPanel
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        finding={chatFinding}
      />
    </>
  );
}
