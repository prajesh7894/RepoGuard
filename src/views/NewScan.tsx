import { useState, useEffect, useRef } from 'react';
import { Package, Link as LinkIcon, Lock, Unlock, Network, Brain, History, Check, Info, Rocket, FolderCode, CheckCircle2, XCircle, Terminal, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { View } from '../types';

function normalizeUrl(url: string) {
  return url.trim().replace(/\/+$/, '').replace(/\.git$/i, '').toLowerCase();
}

export default function NewScan({ setView }: { setView?: (view: View) => void }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanLogs, setScanLogs] = useState<string[]>([]);
  const [scanResult, setScanResult] = useState<{ findings: any[]; score: number; repoId?: number } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [repoSearch, setRepoSearch] = useState('');
  const [repoUrl, setRepoUrl] = useState(() => {
    try {
      const quick = sessionStorage.getItem('rg_quick_scan_url');
      if (quick) {
        sessionStorage.removeItem('rg_quick_scan_url');
        return quick;
      }
    } catch {}
    return '';
  });
  const [urlError, setUrlError] = useState('');
  const { token, logout } = useAuth();
  const [scanModules, setScanModules] = useState({
    secret: true,
    dependency: true,
    history: false,
    ai: true
  });
  const logsEndRef = useRef<HTMLDivElement>(null);

  const [repos, setRepos] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('rg_cached_repos');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });

  useEffect(() => {
    if (token) {
      fetch('/api/repos', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setRepos(data);
        })
        .catch(err => console.error("Failed to fetch repos", err));
    }
  }, [token]);

  const totalSteps = 3;

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [scanLogs]);

  useEffect(() => {
    if (!isScanning) return;

    setScanLogs([]);
    setScanResult(null);
    setScanError(null);
    setScanProgress(5);

    const url = repoUrl.trim();
    if (!url) {
      setIsScanning(false);
      return;
    }

    let eventSource: EventSource | null = null;
    let finished = false;

    const timestamp = () => new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const startScan = async () => {
      try {
        // Reuse existing repo if URL already connected, otherwise create once
        const normTarget = normalizeUrl(url);
        let repo = repos.find(r => normalizeUrl(r.url || '') === normTarget);

        if (!repo) {
          const res = await fetch('/api/repos', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ url })
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            if (res.status === 401) {
              logout();
              throw new Error('Session expired on server — please sign in again.');
            }
            throw new Error(errData.detail || `Failed to register repository (HTTP ${res.status})`);
          }
          repo = await res.json();
        }

        const sseUrl = `/api/scans/stream?url=${encodeURIComponent(url)}&ai=${scanModules.ai}&secret=${scanModules.secret}&dep=${scanModules.dependency}&history=${scanModules.history}&repoId=${repo.id}&token=${encodeURIComponent(token || '')}`;
        eventSource = new EventSource(sseUrl);

        eventSource.onmessage = (e) => {
          try {
            const data = JSON.parse(e.data);
            if (data.type === 'log') {
              setScanLogs(prev => [...prev, `[${timestamp()}] > ${data.message}`]);
              setScanProgress(prev => Math.min(prev + 12, 92));
            } else if (data.type === 'done') {
              finished = true;
              setScanProgress(100);
              setScanResult({ findings: Array.isArray(data.findings) ? data.findings : [], score: data.score ?? 100, repoId: repo.id });
              setScanLogs(prev => [...prev, `[${timestamp()}] > Scan finished. Found ${data.findings.length} issues. Score: ${data.score}/100.`]);
              eventSource?.close();
              window.dispatchEvent(new CustomEvent('scan_update', {
                detail: { type: 'SCAN_COMPLETED', repoId: repo.id, score: data.score, critical: 0, high: 0 }
              }));
            } else if (data.type === 'error') {
              finished = true;
              setScanError(data.message);
              setScanProgress(100);
              setScanLogs(prev => [...prev, `[${timestamp()}] > [FATAL ERROR] ${data.message}`]);
              eventSource?.close();
            }
          } catch (err) {
            console.error('SSE parsing error', err);
          }
        };

        eventSource.onerror = () => {
          if (!finished) {
            setScanError('Connection to scanner stream lost.');
            setScanLogs(prev => [...prev, `[${timestamp()}] > [ERROR] Connection lost while scanning. Check URL or try again.`]);
            setScanProgress(100);
          }
          eventSource?.close();
        };
      } catch (err: any) {
        console.error('Failed to initiate scan', err);
        setScanError(err.message || 'Failed to connect to server.');
        setScanLogs(prev => [...prev, `[${timestamp()}] > [FATAL ERROR] ${err.message || 'Failed to connect to server.'}`]);
        setScanProgress(100);
      }
    };

    startScan();

    return () => {
      finished = true;
      eventSource?.close();
    };
  }, [isScanning]);

  const nextStep = () => {
    if (currentStep === 1 && !repoUrl.trim()) {
      setUrlError('Please select a repository or enter a Git repository URL.');
      return;
    }
    setUrlError('');
    if (currentStep < totalSteps) setCurrentStep(prev => prev + 1);
  };

  const prevStep = () => {
    setUrlError('');
    if (currentStep > 1) setCurrentStep(prev => prev - 1);
  };

  const goToStep = (step: number) => {
    if (isScanning) return;
    if (step > 1 && !repoUrl.trim()) {
      setUrlError('Please select a repository or enter a Git repository URL.');
      return;
    }
    if (step <= currentStep || step === currentStep + 1) setCurrentStep(step);
  };

  const handleLaunchScan = () => {
    if (!repoUrl.trim()) {
      setUrlError('Please provide a valid Git repository URL.');
      setCurrentStep(1);
      return;
    }
    setIsScanning(true);
  };

  const handleReset = () => {
    setIsScanning(false);
    setScanProgress(0);
    setScanLogs([]);
    setScanError(null);
    setCurrentStep(1);
  };

  const progressWidth = currentStep === 1 ? '15%' : currentStep === 2 ? '50%' : '100%';

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full flex flex-col min-h-full">
      <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col">

        <div className="mb-6 sm:mb-8 mt-1 sm:mt-2">
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-semibold text-on-surface mb-1.5 sm:mb-2">Initiate Security Scan</h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant">Configure and launch a comprehensive security analysis for your codebase.</p>
        </div>

        <div className="mb-6 sm:mb-10 relative">
          <div className="absolute top-3.5 sm:top-4 left-0 w-full h-0.5 bg-surface-container-highest z-0"></div>
          <div className="absolute top-3.5 sm:top-4 left-0 h-0.5 bg-primary z-0 transition-all duration-300" style={{ width: progressWidth }}></div>
          <ul className="relative z-10 flex justify-between w-full">
            {[
              { id: 1, label: 'Select Target' },
              { id: 2, label: 'Configure' },
              { id: 3, label: 'Review' }
            ].map(step => {
              const isCompleted = step.id < currentStep;
              const isActive = step.id === currentStep;

              return (
                <li key={step.id} className="flex flex-col items-center gap-1.5 sm:gap-2 cursor-pointer" onClick={() => goToStep(step.id)}>
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-base font-bold font-title-md transition-colors border-4 border-background shadow-[0_0_0_2px_rgba(255,255,255,0.1)] ${isCompleted || isActive ? 'bg-primary text-background' : 'bg-surface-container-highest text-on-surface-variant'}`}>
                    {isCompleted ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : step.id}
                  </div>
                  <span className={`font-label-caps text-[10px] sm:text-label-caps uppercase ${isCompleted || isActive ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="glass-panel rounded-xl p-4 sm:p-6 md:p-8 flex-1 flex flex-col shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          {!isScanning ? (
            <>
              {currentStep === 1 && (
                <div className="flex-1 flex flex-col">
                  <h3 className="font-title-md text-title-md font-medium text-on-surface mb-6">Select Repository to Scan</h3>
                  {urlError && (
                    <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                      {urlError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

                    <div className="surface-1 rounded-lg p-5 hover:border-primary/50 transition-colors">
                      <div className="flex items-center gap-3 mb-4">
                        <Package className="text-secondary" size={24} />
                        <h4 className="font-body-lg font-medium">Connected Repositories</h4>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">Choose from repositories already linked to your RepoGuard workspace.</p>
                      <input
                        type="text"
                        value={repoSearch}
                        onChange={(e) => setRepoSearch(e.target.value)}
                        placeholder="Filter connected repos..."
                        className="w-full mb-3 bg-surface-container-lowest/60 border border-outline-variant/30 rounded px-3 py-1.5 text-xs text-on-surface focus:outline-none focus:border-primary"
                      />
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-2 custom-scrollbar">
                        {repos.length === 0 ? (
                          <div className="text-sm text-on-surface-variant p-2">No connected repositories yet. Enter an external URL on the right.</div>
                        ) : (
                          repos
                            .filter(r => !repoSearch.trim() || r.name?.toLowerCase().includes(repoSearch.toLowerCase()))
                            .map(repo => (
                            <label key={repo.id} className={`flex items-center p-3 rounded border cursor-pointer transition-colors ${repoUrl === repo.url ? 'bg-primary/10 border-primary/50' : 'bg-surface-container-lowest border-outline-variant/20 hover:bg-surface-variant/30'}`}>
                              <input
                                className="form-radio text-primary bg-transparent border-outline-variant mr-3 focus:ring-primary focus:ring-offset-0"
                                name="repo_select"
                                type="radio"
                                checked={repoUrl === repo.url}
                                onChange={() => { setRepoUrl(repo.url); setUrlError(''); }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-code-sm text-code-sm font-medium truncate">{repo.name}</div>
                                <div className="text-[11px] text-on-surface-variant truncate">{repo.url}</div>
                              </div>
                              {repo.visibility === 'Private' ? <Lock className="text-outline-variant shrink-0 ml-2" size={14} /> : <Unlock className="text-outline-variant shrink-0 ml-2" size={14} />}
                            </label>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="surface-1 rounded-lg p-5 hover:border-primary/50 transition-colors flex flex-col">
                      <div className="flex items-center gap-3 mb-4">
                        <LinkIcon className="text-secondary" size={24} />
                        <h4 className="font-body-lg font-medium">External URL</h4>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Provide a direct public Git URL (e.g. from GitHub).</p>
                      <div className="mt-auto">
                        <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Git Repository URL</label>
                        <input
                          className="w-full bg-surface-container-lowest/50 border border-outline-variant/30 rounded p-3 font-code-sm text-code-sm text-on-surface input-glow focus:outline-none"
                          placeholder="https://github.com/OWASP/NodeGoat.git"
                          type="text"
                          value={repoUrl}
                          onChange={(e) => { setRepoUrl(e.target.value); setUrlError(''); }}
                        />
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <span className="text-[11px] text-on-surface-variant">Presets:</span>
                          <button
                            type="button"
                            onClick={() => { setRepoUrl('https://github.com/OWASP/NodeGoat.git'); setUrlError(''); }}
                            className="text-xs px-2.5 py-1 rounded-md bg-surface-variant text-on-surface hover:text-primary cursor-pointer"
                          >
                            OWASP/NodeGoat
                          </button>
                          <button
                            type="button"
                            onClick={() => { setRepoUrl('https://github.com/prajesh7894/RepoGuard.git'); setUrlError(''); }}
                            className="text-xs px-2.5 py-1 rounded-md bg-surface-variant text-on-surface hover:text-primary cursor-pointer"
                          >
                            RepoGuard
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="flex-1 flex flex-col">
                  <h3 className="font-title-md text-title-md font-medium text-on-surface mb-2">Configure Scan Modules</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mb-6">Select the security analysis engines to run on the target repository.</p>

                  <div className="space-y-4">
                    <div className="surface-1 rounded-lg p-4 flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded bg-primary-container/20 flex items-center justify-center text-primary mt-1">
                          <Unlock size={20} />
                        </div>
                        <div>
                          <h4 className="font-body-lg font-medium text-on-surface">Secret Scanner</h4>
                          <p className="font-body-sm text-on-surface-variant mt-1">Detect hardcoded passwords, API keys, and tokens across the codebase.</p>
                        </div>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in mt-2 shrink-0">
                        <input type="checkbox" name="toggle" id="toggle-secret" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-on-surface border-4 appearance-none cursor-pointer border-surface-variant z-10" checked={scanModules.secret} onChange={(e) => setScanModules({ ...scanModules, secret: e.target.checked })} />
                        <label htmlFor="toggle-secret" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-variant cursor-pointer"></label>
                      </div>
                    </div>

                    <div className="surface-1 rounded-lg p-4 flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded bg-secondary-container/20 flex items-center justify-center text-secondary mt-1">
                          <Network size={20} />
                        </div>
                        <div>
                          <h4 className="font-body-lg font-medium text-on-surface">Dependency Scanner</h4>
                          <p className="font-body-sm text-on-surface-variant mt-1">Identify known vulnerabilities (CVEs) in open-source dependencies (SCA).</p>
                        </div>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in mt-2 shrink-0">
                        <input type="checkbox" name="toggle" id="toggle-dep" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-on-surface border-4 appearance-none cursor-pointer border-surface-variant z-10" checked={scanModules.dependency} onChange={(e) => setScanModules({ ...scanModules, dependency: e.target.checked })} />
                        <label htmlFor="toggle-dep" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-variant cursor-pointer"></label>
                      </div>
                    </div>

                    <div className="surface-1 rounded-lg p-4 flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded bg-tertiary-container/20 flex items-center justify-center text-tertiary mt-1">
                          <History size={20} />
                        </div>
                        <div>
                          <h4 className="font-body-lg font-medium text-on-surface">Deep Git History</h4>
                          <p className="font-body-sm text-on-surface-variant mt-1">Clone full commit history (slower on large repositories).</p>
                        </div>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in mt-2 shrink-0">
                        <input type="checkbox" name="toggle" id="toggle-history" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-on-surface border-4 appearance-none cursor-pointer border-surface-variant z-10" checked={scanModules.history} onChange={(e) => setScanModules({ ...scanModules, history: e.target.checked })} />
                        <label htmlFor="toggle-history" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-variant cursor-pointer"></label>
                      </div>
                    </div>

                    <div className="surface-1 rounded-lg p-4 flex items-start justify-between border-l-2 border-primary">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded bg-primary-container/20 flex items-center justify-center text-primary mt-1">
                          <Brain size={20} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-body-lg font-medium text-on-surface">AI Security Review</h4>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/20 text-primary uppercase tracking-wider">Pro</span>
                          </div>
                          <p className="font-body-sm text-on-surface-variant mt-1">Utilize LLMs to detect complex logic flaws and zero-day patterns.</p>
                        </div>
                      </div>
                      <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in mt-2 shrink-0">
                        <input type="checkbox" name="toggle" id="toggle-ai" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-on-surface border-4 appearance-none cursor-pointer border-surface-variant z-10" checked={scanModules.ai} onChange={(e) => setScanModules({ ...scanModules, ai: e.target.checked })} />
                        <label htmlFor="toggle-ai" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-variant cursor-pointer"></label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="flex-1 flex flex-col">
                  <h3 className="font-title-md text-title-md font-medium text-on-surface mb-6">Review Configuration</h3>
                  <div className="surface-1 rounded-lg p-6 mb-8 flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                        <h4 className="font-label-caps text-label-caps text-on-surface-variant mb-4 uppercase">Target Information</h4>
                        <div className="bg-surface-container-lowest/50 rounded p-4 border border-outline-variant/20 mb-6">
                          <div className="flex items-center gap-3">
                            <FolderCode className="text-outline shrink-0" size={24} />
                            <div className="overflow-hidden">
                              <div className="font-code-sm text-on-surface truncate" title={repoUrl}>
                                {repoUrl.replace('https://github.com/', '').replace('.git', '')}
                              </div>
                              <div className="text-xs text-on-surface-variant mt-1">Branch: <span className="font-code-sm">HEAD</span></div>
                            </div>
                          </div>
                        </div>

                        <h4 className="font-label-caps text-label-caps text-on-surface-variant mb-4 uppercase">Scan Profile</h4>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-3 py-1 rounded-full bg-surface-variant text-body-sm text-on-surface border border-outline-variant/30 flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-secondary"></div> High Sensitivity
                          </span>
                          <span className="px-3 py-1 rounded-full bg-surface-variant text-body-sm text-on-surface border border-outline-variant/30">
                            {scanModules.history ? 'Full Clone' : 'Fast Shallow Clone'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-label-caps text-label-caps text-on-surface-variant mb-4 uppercase">Enabled Modules</h4>
                        <ul className="space-y-3">
                          <li className={`flex items-center gap-3 text-body-sm ${!scanModules.secret && 'text-on-surface-variant'}`}>
                            {scanModules.secret ? <CheckCircle2 className="text-primary" size={16} /> : <XCircle className="text-outline-variant" size={16} />}
                            Secret Scanner
                          </li>
                          <li className={`flex items-center gap-3 text-body-sm ${!scanModules.dependency && 'text-on-surface-variant'}`}>
                            {scanModules.dependency ? <CheckCircle2 className="text-primary" size={16} /> : <XCircle className="text-outline-variant" size={16} />}
                            Dependency Scanner (SCA)
                          </li>
                          <li className={`flex items-center gap-3 text-body-sm ${!scanModules.history && 'text-on-surface-variant'}`}>
                            {scanModules.history ? <CheckCircle2 className="text-primary" size={16} /> : <XCircle className="text-outline-variant" size={16} />}
                            Deep Git History
                          </li>
                          <li className={`flex items-center gap-3 text-body-sm ${!scanModules.ai && 'text-on-surface-variant'}`}>
                            {scanModules.ai ? <CheckCircle2 className="text-primary" size={16} /> : <XCircle className="text-outline-variant" size={16} />}
                            AI Security Review
                          </li>
                        </ul>

                        <div className="mt-6 p-4 rounded bg-primary-container/10 border border-primary/20">
                          <div className="flex items-start gap-3">
                            <Info className="text-primary mt-0.5 shrink-0" size={20} />
                            <p className="font-body-sm text-on-surface-variant text-sm">Shallow scanning completes typically in <span className="text-on-surface font-medium">5-20 seconds</span> depending on repository size.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-auto pt-5 sm:pt-6 border-t border-outline-variant/20 flex justify-between items-center gap-3">
                <button
                  className={`px-4 sm:px-6 py-2 rounded-lg text-sm sm:text-title-md font-title-md text-on-surface-variant border border-outline-variant/30 hover:bg-surface-variant/50 transition-colors cursor-pointer ${currentStep === 1 ? 'invisible' : ''}`}
                  onClick={prevStep}
                >
                  Back
                </button>

                {currentStep < 3 ? (
                  <button
                    className="px-5 sm:px-6 py-2 rounded-lg text-sm sm:text-title-md font-title-md bg-primary-container text-white hover:bg-primary-container/90 transition-colors cursor-pointer"
                    onClick={nextStep}
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    className="px-4 sm:px-8 py-2.5 sm:py-3 rounded-lg text-sm sm:text-title-md font-title-md bg-primary-container text-white hover:bg-primary-container/90 transition-colors shadow-[0_0_15px_rgba(37,99,235,0.4)] flex items-center gap-2 cursor-pointer"
                    onClick={handleLaunchScan}
                  >
                    <Rocket className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span>Launch Security Scan</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col h-full">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-title-md text-title-md font-medium text-on-surface flex items-center gap-2">
                  <Terminal size={20} className="text-primary" />
                  Live Scan Progress
                </h3>
                <span className={`font-code-sm ${scanError ? 'text-red-400' : 'text-primary'}`}>{Math.round(scanProgress)}%</span>
              </div>

              <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden mb-6">
                <div className={`h-full transition-all duration-300 ease-out ${scanError ? 'bg-red-500' : 'bg-primary'}`} style={{ width: `${scanProgress}%` }}></div>
              </div>

              <div className="flex-1 code-block rounded-lg p-4 font-code-sm text-sm overflow-y-auto min-h-[260px] max-h-[340px] flex flex-col gap-2 shadow-inner">
                {scanLogs.map((log, i) => (
                  <div key={i} className={
                    log.includes('[FATAL ERROR]') || log.includes('[ERROR]')
                      ? 'text-red-400'
                      : log.includes('[WARN]')
                        ? 'text-amber-400'
                        : 'text-on-surface-variant'
                  }>
                    {log}
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>

              {scanResult && (
                <div className="mt-6 p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase font-bold text-on-surface-variant tracking-wider">Live Security Summary</div>
                      <div className="text-lg font-bold text-on-surface mt-0.5">
                        Detected {scanResult.findings.length} total findings
                      </div>
                    </div>
                    <div className={`px-4 py-2 rounded-xl border font-bold text-lg ${
                      scanResult.score >= 80
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : scanResult.score >= 50
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-red-500/10 border-red-500/30 text-red-400'
                    }`}>
                      Score: {scanResult.score}/100
                    </div>
                  </div>
                  {scanResult.findings.length > 0 && (
                    <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                      {scanResult.findings.slice(0, 6).map((f, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-surface-container border border-outline-variant/20 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <span className={`inline-block font-bold px-1.5 py-0.5 rounded mr-2 uppercase ${
                              String(f.severity).toUpperCase() === 'CRITICAL' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {f.severity}
                            </span>
                            <span className="text-on-surface font-medium">{f.type}</span>
                            <span className="text-on-surface-variant font-code-sm ml-2">({f.file}:{f.line})</span>
                          </div>
                        </div>
                      ))}
                      {scanResult.findings.length > 6 && (
                        <div className="text-xs text-primary text-center pt-1">
                          +{scanResult.findings.length - 6} more findings available in Report
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {scanProgress >= 100 && (
                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  <button
                    className="px-5 py-2 rounded-lg text-sm font-medium border border-outline-variant/40 text-on-surface hover:bg-surface-variant transition-colors cursor-pointer flex items-center gap-2"
                    onClick={handleReset}
                  >
                    <RotateCcw size={16} /> Scan Another
                  </button>
                  <button
                    className="px-6 py-2 rounded-lg font-title-md text-title-md bg-primary-container text-white hover:bg-primary-container/90 transition-colors cursor-pointer"
                    onClick={() => {
                      if (scanResult?.repoId) {
                        try { sessionStorage.setItem('rg_open_repo_id', String(scanResult.repoId)); } catch {}
                      }
                      if (setView) setView('repositories');
                      else window.location.reload();
                    }}
                  >
                    Inspect Full Repo Report
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
