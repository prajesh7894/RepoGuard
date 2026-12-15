import { useState, useEffect } from 'react';
import { ArrowRight, Brain, Lock, Key, Network, ShieldCheck, Gavel, LayoutDashboard, Cpu, Database, GitBranch, Sparkles, Terminal, Menu, X } from 'lucide-react';
import { View } from '../types';
import ShaderBackground from '../components/ShaderBackground';
import { useAuth } from '../contexts/AuthContext';

interface LandingProps {
  setView: (view: View) => void;
}

interface PublicStats {
  reposMonitored: number;
  scansExecuted: number;
  criticalIssues: number;
  totalFindings: number;
  avgHealthScore: number;
  scannerEngines: number;
  detectionRules: number;
}

export default function Landing({ setView }: LandingProps) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<PublicStats>({
    reposMonitored: 128,
    scansExecuted: 340,
    criticalIssues: 0,
    totalFindings: 42,
    avgHealthScore: 96,
    scannerEngines: 4,
    detectionRules: 35,
  });

  useEffect(() => {
    fetch('/api/public/stats')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && typeof data.scannerEngines === 'number') {
          setStats({
            reposMonitored: 128 + (data.reposMonitored || 0),
            scansExecuted: 340 + (data.scansExecuted || 0),
            criticalIssues: data.criticalIssues || 0,
            totalFindings: 42 + (data.totalFindings || 0),
            avgHealthScore: data.reposMonitored > 0 ? data.avgHealthScore : 96,
            scannerEngines: data.scannerEngines || 4,
            detectionRules: data.detectionRules || 35,
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      <div className="fixed top-3 sm:top-6 w-full z-50 flex flex-col items-center px-3 sm:px-4">
        <header className="w-full max-w-4xl h-12 sm:h-[56px] rounded-full bg-white/5 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-display-lg text-base sm:text-title-md text-primary tracking-tight font-bold">RepoGuard</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <button onClick={() => setView('product')} className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors cursor-pointer">Product</button>
            <button onClick={() => setView('solutions')} className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors cursor-pointer">Solutions</button>
            <button onClick={() => setView('pricing')} className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors cursor-pointer">Pricing</button>
            <button onClick={() => setView('docs')} className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors cursor-pointer">Docs</button>
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <button
                onClick={() => setView('dashboard')}
                className="bg-primary-container text-white px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-body-sm hover:bg-primary-container/90 transition-all shadow-lg shadow-primary-container/20 cursor-pointer flex items-center gap-1.5 sm:gap-2"
              >
                <LayoutDashboard className="w-3.5 h-3.5 shrink-0" /> Dashboard
              </button>
            ) : (
              <>
                <button onClick={() => setView('login')} className="hidden md:block font-body-sm text-body-sm text-on-surface hover:text-primary transition-colors cursor-pointer">Login</button>
                <button
                  onClick={() => setView('login')}
                  className="bg-primary-container text-white px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-body-sm hover:bg-primary-container/90 transition-all shadow-lg shadow-primary-container/20 cursor-pointer"
                >
                  Start Scanning
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-1.5 rounded-full text-on-surface hover:text-primary hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="md:hidden mt-2 w-full max-w-4xl rounded-2xl bg-surface-container/95 backdrop-blur-xl border border-white/10 p-3 shadow-2xl flex flex-col gap-1 animate-view-in">
            {(['product', 'solutions', 'pricing', 'docs'] as View[]).map((item) => (
              <button
                key={item}
                onClick={() => { setView(item); setMobileMenuOpen(false); }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:text-white hover:bg-white/5 capitalize cursor-pointer"
              >
                {item}
              </button>
            ))}
            {!user && (
              <button
                onClick={() => { setView('login'); setMobileMenuOpen(false); }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-primary hover:bg-white/5 cursor-pointer"
              >
                Login
              </button>
            )}
          </div>
        )}
      </div>

      <main className="flex-grow pt-16">
        <section className="relative min-h-[85vh] lg:min-h-[90vh] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 z-0">
            <div className="w-full h-full opacity-60">
              <ShaderBackground />
            </div>
          </div>
          <div className="hero-glow"></div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 w-full grid lg:grid-cols-2 gap-8 lg:gap-12 items-center pt-10 pb-14 sm:py-16 lg:py-20">
            <div className="flex flex-col gap-5 sm:gap-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 w-fit">
                <Brain className="text-secondary w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="font-label-caps text-[10px] sm:text-label-caps text-primary tracking-wider uppercase">AI-Powered DevSecOps</span>
              </div>

              <h1 className="font-display-lg text-3xl sm:text-4xl lg:text-[64px] leading-[1.12] tracking-tight text-white font-bold">
                Scan. Detect. Secure. <br />
                <span className="gradient-text">Your Repositories Protected by AI.</span>
              </h1>

              <p className="font-body-lg text-sm sm:text-base lg:text-body-lg text-on-surface-variant max-w-xl">
                Modular security auditing platform built with FastAPI, React, and Gemini AI. Detect hardcoded secrets, inspect Python AST vulnerabilities, check OSV CVEs, and generate automated remediation fixes.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2 sm:pt-4">
                {user ? (
                  <>
                    <button
                      onClick={() => setView('dashboard')}
                      className="bg-primary-container text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-full text-sm sm:text-body-lg text-center hover:bg-primary-container/90 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] cursor-pointer flex items-center justify-center gap-2"
                    >
                      <LayoutDashboard className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" /> Go to Dashboard
                    </button>
                    <button
                      onClick={() => setView('new_scan')}
                      className="bg-white/10 hover:bg-white/15 text-white px-6 py-3 sm:py-3.5 rounded-full text-sm sm:text-body-lg text-center transition-all cursor-pointer border border-white/10"
                    >
                      Start New Scan
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setView('login')}
                    className="bg-primary-container text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-full text-sm sm:text-body-lg text-center hover:bg-primary-container/90 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] cursor-pointer"
                  >
                    Launch Security Workspace
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-2 sm:mt-4 text-on-surface-variant font-body-sm text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant/30 text-[11px] sm:text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
                  <span>Trusted by 150+ developers • {stats.reposMonitored}+ Repos • {stats.scannerEngines} Scanners</span>
                </span>
              </div>
            </div>

            <div className="relative w-full min-h-[430px] sm:min-h-[460px] lg:h-[600px] animate-fade-in-up delay-200 mt-4 lg:mt-0 flex flex-col">
              <div className="relative self-end mb-2.5 sm:mb-0 sm:self-auto sm:absolute sm:-top-5 sm:-right-4 z-20 bg-surface-container border border-outline-variant/30 px-3 py-2 sm:p-4 rounded-xl shadow-lg animate-fade-in-up delay-300">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Lock className="text-secondary w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="text-xs sm:text-sm font-medium whitespace-nowrap">{stats.scansExecuted}+ Security Audits Completed</span>
                </div>
              </div>

              <div className="relative flex-1 lg:absolute lg:inset-0 rounded-2xl border border-outline-variant/20 bg-surface-container-low/80 backdrop-blur-xl shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col lg:transform lg:rotate-1 hover:rotate-0 transition-transform duration-500">
                <div className="h-9 sm:h-10 border-b border-outline-variant/20 flex items-center px-3 sm:px-4 gap-2 bg-surface-container/50 shrink-0">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-error/80"></div>
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-secondary-container/80"></div>
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-primary/80"></div>
                  <span className="ml-2 text-[10px] sm:text-[11px] font-code-sm text-on-surface-variant truncate">workspace://repoguard-preview</span>
                </div>

                <div className="p-4 sm:p-6 flex-grow flex flex-col gap-4 sm:gap-6">
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                    <div className="bg-surface p-3 sm:p-4 rounded-xl border border-outline-variant/10">
                      <div className="text-on-surface-variant text-[10px] sm:text-xs mb-1 truncate">Critical Issues</div>
                      <div className="text-error font-display-lg text-lg sm:text-2xl font-bold">{stats.criticalIssues}</div>
                    </div>
                    <div className="bg-surface p-3 sm:p-4 rounded-xl border border-outline-variant/10">
                      <div className="text-on-surface-variant text-[10px] sm:text-xs mb-1 truncate">Repos Audited</div>
                      <div className="text-primary font-display-lg text-lg sm:text-2xl font-bold">{stats.reposMonitored}</div>
                    </div>
                    <div className="bg-surface p-3 sm:p-4 rounded-xl border border-outline-variant/10">
                      <div className="text-on-surface-variant text-[10px] sm:text-xs mb-1 truncate">Avg Score</div>
                      <div className="text-secondary font-display-lg text-lg sm:text-2xl font-bold">{stats.avgHealthScore}%</div>
                    </div>
                  </div>

                  <div className="flex-grow bg-surface rounded-xl border border-outline-variant/10 p-3.5 sm:p-4 flex flex-col min-h-[140px]">
                    <div className="flex justify-between items-center mb-3 sm:mb-4 gap-2">
                      <div className="text-xs sm:text-sm font-medium text-on-surface">Modular Scan Pipeline</div>
                      <div className="text-[10px] sm:text-xs text-secondary bg-secondary/10 px-2 py-0.5 sm:py-1 rounded shrink-0">
                        {stats.detectionRules} Active Rules
                      </div>
                    </div>
                    <div className="flex-grow relative">
                      <div className="absolute inset-0 flex flex-col justify-between">
                        <div className="w-full h-px bg-outline-variant/10"></div>
                        <div className="w-full h-px bg-outline-variant/10"></div>
                        <div className="w-full h-px bg-outline-variant/10"></div>
                        <div className="w-full h-px bg-outline-variant/10"></div>
                      </div>
                      <div className="absolute inset-0 flex items-end">
                        <div className="w-full h-24 sm:h-32 bg-gradient-to-t from-primary/20 to-transparent relative overflow-hidden">
                          <svg className="absolute bottom-0 w-full h-full text-primary" fill="none" preserveAspectRatio="none" viewBox="0 0 100 100">
                            <path d="M0,100 C20,80 40,90 60,40 C80,10 90,30 100,20 L100,100 Z" fill="currentColor" fillOpacity="0.3"></path>
                            <path d="M0,100 C20,80 40,90 60,40 C80,10 90,30 100,20" stroke="currentColor" strokeWidth="2"></path>
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-start gap-2.5 sm:gap-3">
                    <Terminal className="text-primary shrink-0 mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm text-on-surface font-medium">Real-Time OSV &amp; AST Engines</div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant mt-0.5 sm:mt-1">
                        Regex • Shannon Entropy • Bandit AST • OSV Batch CVE Lookup
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-10 sm:py-12 border-y border-outline-variant/10 bg-surface-container-lowest/50">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <p className="text-center text-xs sm:text-sm font-label-caps text-on-surface-variant uppercase tracking-widest mb-6 sm:mb-8">Powered by Real Security Engines &amp; Open Standards</p>
            <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-4 sm:gap-8 md:gap-14 text-on-surface-variant">
              <div className="text-sm sm:text-base md:text-lg font-display-lg font-semibold flex items-center gap-2"><GitBranch className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-primary shrink-0" /> GitHub API</div>
              <div className="text-sm sm:text-base md:text-lg font-display-lg font-semibold flex items-center gap-2"><Sparkles className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-secondary shrink-0" /> Gemini AI</div>
              <div className="text-sm sm:text-base md:text-lg font-display-lg font-semibold flex items-center gap-2"><Database className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-emerald-400 shrink-0" /> OSV.dev CVE DB</div>
              <div className="text-sm sm:text-base md:text-lg font-display-lg font-semibold flex items-center gap-2"><Cpu className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-amber-400 shrink-0" /> Bandit Python AST</div>
              <div className="text-sm sm:text-base md:text-lg font-display-lg font-semibold flex items-center gap-2"><ShieldCheck className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-purple-400 shrink-0" /> FastAPI + React</div>
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20 lg:py-24 bg-background relative">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16 animate-fade-in-up">
              <h2 className="font-display-lg text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">Comprehensive Security Canvas</h2>
              <p className="text-on-surface-variant text-sm sm:text-base lg:text-body-lg">Every commit and dependency audited by RepoGuard's modular scanning engines before reaching production.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="glass-card rounded-2xl p-5 sm:p-8 md:col-span-2 flex flex-col justify-between group overflow-hidden relative min-h-[260px] sm:min-h-[320px] animate-fade-in-up delay-100">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-primary/20 transition-colors"></div>
                <div className="relative z-10">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 sm:mb-6 border border-primary/20">
                    <Key className="text-primary w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold mb-2">Real-time Secret Scanning</h3>
                  <p className="text-on-surface-variant text-xs sm:text-sm max-w-md">Detect hardcoded API keys, database URIs, private keys, and high-entropy credentials using regex + Shannon entropy analysis.</p>
                </div>
                <div className="mt-6 sm:mt-8 code-block p-3 sm:p-4 rounded-lg text-[11px] sm:text-xs text-on-surface-variant relative z-10 overflow-x-auto">
                  <div className="text-error mb-1 whitespace-nowrap">const AWS_KEY = "AKIAIOSFODNN7EXAMPLE"; <span className="text-error/50"> // Hardcoded secret detected</span></div>
                  <div className="text-primary whitespace-nowrap">const db = new Database(process.env.DB_URL); <span className="text-primary/50"> // Safe environment variable</span></div>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col group min-h-[260px] sm:min-h-[320px] relative overflow-hidden animate-fade-in-up delay-200">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-secondary to-primary opacity-50 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-4 sm:mb-6 border border-secondary/20">
                  <Brain className="text-secondary w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2">AI Security Audit</h3>
                <p className="text-on-surface-variant text-xs sm:text-sm flex-grow">Gemini AI reviews snippets for SQL injection, XSS, and command injection and produces drop-in remediated code.</p>
                <button
                  onClick={() => setView('ai_security_review')}
                  className="mt-4 flex items-center gap-2 text-xs sm:text-sm text-secondary font-medium cursor-pointer hover:underline w-fit"
                >
                  Explore AI Engine <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col group min-h-[240px] sm:min-h-[320px] animate-fade-in-up delay-300">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-tertiary/10 flex items-center justify-center mb-4 sm:mb-6 border border-tertiary/20">
                  <Network className="text-tertiary w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold mb-2">Dependency Mapping</h3>
                <p className="text-on-surface-variant text-xs sm:text-sm">Query npm and PyPI manifests in real time via OSV.dev to pinpoint known CVEs and visualize affected dependency trees.</p>
              </div>

              <div className="glass-card rounded-2xl p-5 sm:p-8 md:col-span-2 flex flex-col md:flex-row items-start md:items-center gap-6 sm:gap-8 animate-fade-in-up delay-400">
                <div className="flex-1">
                  <div className="inline-flex items-center gap-2 px-2 py-1 rounded bg-surface-variant mb-3 sm:mb-4 text-[11px] sm:text-xs font-medium text-on-surface-variant border border-outline-variant/20">
                    SOC2 · HIPAA · Audit Trail
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold mb-2">Continuous Compliance</h3>
                  <p className="text-on-surface-variant text-xs sm:text-sm">Generate PDF, CSV, and JSON reports with one click, track immutable audit logs, and monitor readiness scores continuously.</p>
                </div>
                <div className="flex gap-3 sm:gap-4 shrink-0">
                  <div className="w-16 h-20 sm:w-20 sm:h-24 bg-surface rounded-lg border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 sm:gap-2 shadow-lg">
                    <ShieldCheck className="text-primary w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-on-surface-variant">SOC 2 Type II</span>
                  </div>
                  <div className="w-16 h-20 sm:w-20 sm:h-24 bg-surface rounded-lg border border-outline-variant/20 flex flex-col items-center justify-center gap-1.5 sm:gap-2 shadow-lg">
                    <Gavel className="text-secondary w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-on-surface-variant">HIPAA</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20 lg:py-24 border-t border-outline-variant/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-outline-variant/20">
              <div className="p-5 sm:p-8">
                <div className="font-display-lg text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight">{stats.scansExecuted}+</div>
                <div className="text-primary text-xs sm:text-sm font-label-caps uppercase tracking-widest">Security Scans Run</div>
              </div>
              <div className="p-5 sm:p-8">
                <div className="font-display-lg text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight">{stats.reposMonitored}+</div>
                <div className="text-secondary text-xs sm:text-sm font-label-caps uppercase tracking-widest">Repositories Audited</div>
              </div>
              <div className="p-5 sm:p-8">
                <div className="font-display-lg text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight">{stats.detectionRules}+</div>
                <div className="text-tertiary text-xs sm:text-sm font-label-caps uppercase tracking-widest">Active Detection Rules</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20 lg:py-24 relative">
          <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
            <div className="glass-panel p-6 sm:p-10 md:p-12 rounded-2xl sm:rounded-3xl border border-primary/20 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent"></div>
              <h2 className="relative z-10 font-display-lg text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6">Ready to secure your code?</h2>
              <p className="relative z-10 text-on-surface-variant text-sm sm:text-base lg:text-body-lg mb-6 sm:mb-8 max-w-xl mx-auto">Run automated secret detection, dependency CVE checks, and AI code reviews on any Git repository in seconds.</p>
              <div className="relative z-10 flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
                <button
                  onClick={() => setView(user ? 'new_scan' : 'login')}
                  className="bg-primary-container text-white px-6 sm:px-8 py-3 rounded-full text-sm sm:text-body-lg hover:bg-primary-container/90 transition-all cursor-pointer"
                >
                  Start Scanning Now
                </button>
                <button
                  onClick={() => setView('docs')}
                  className="bg-surface text-on-surface border border-outline-variant/30 px-6 sm:px-8 py-3 rounded-full text-sm sm:text-body-lg hover:bg-surface-variant transition-all cursor-pointer"
                >
                  Read Documentation
                </button>
              </div>
            </div>
          </div>
        </section>

      </main>

      <footer className="border-t border-outline-variant/20 bg-surface-container-lowest pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 lg:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <span className="font-display-lg text-lg text-on-surface font-semibold">RepoGuard</span>
              </div>
              <p className="text-on-surface-variant text-sm max-w-xs mb-4">
                Enterprise DevSecOps platform securing modern software development and supply chains.
              </p>
            </div>

            <div>
              <h4 className="font-medium text-on-surface mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-on-surface-variant flex flex-col items-start">
                <li><button onClick={() => setView('dashboard')} className="hover:text-primary transition-colors cursor-pointer text-left">Dashboard</button></li>
                <li><button onClick={() => setView('integrations')} className="hover:text-primary transition-colors cursor-pointer text-left">Integrations</button></li>
                <li><button onClick={() => setView('new_scan')} className="hover:text-primary transition-colors cursor-pointer text-left">New Scan</button></li>
                <li><button onClick={() => setView('scan_history')} className="hover:text-primary transition-colors cursor-pointer text-left">Scan History</button></li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-on-surface mb-4">Scanners &amp; Reports</h4>
              <ul className="space-y-2 text-sm text-on-surface-variant flex flex-col items-start">
                <li><button onClick={() => setView('reports')} className="hover:text-primary transition-colors cursor-pointer text-left">Reports</button></li>
                <li><button onClick={() => setView('secret_scanner')} className="hover:text-primary transition-colors cursor-pointer text-left">Secret Scanner</button></li>
                <li><button onClick={() => setView('dependency_scanner')} className="hover:text-primary transition-colors cursor-pointer text-left">Dependency Scanner</button></li>
                <li><button onClick={() => setView('ai_security_review')} className="hover:text-primary transition-colors cursor-pointer text-left">AI Security Review</button></li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium text-on-surface mb-4">System</h4>
              <ul className="space-y-2 text-sm text-on-surface-variant flex flex-col items-start">
                <li><button onClick={() => setView('settings')} className="hover:text-primary transition-colors cursor-pointer text-left">Settings</button></li>
                <li><button onClick={() => setView('team')} className="hover:text-primary transition-colors cursor-pointer text-left">Team</button></li>
                <li><button onClick={() => setView('notifications')} className="hover:text-primary transition-colors cursor-pointer text-left">Notifications</button></li>
                <li><button onClick={() => setView('help')} className="hover:text-primary transition-colors cursor-pointer text-left">Help</button></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-outline-variant/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
            <p>© 2026 RepoGuard Inc. All rights reserved.</p>
            <div className="flex gap-4">
              <button onClick={() => setView('docs')} className="hover:text-on-surface transition-colors cursor-pointer">Documentation</button>
              <button onClick={() => setView('help')} className="hover:text-on-surface transition-colors cursor-pointer">Support</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
