import { useState } from 'react';
import { Brain, Code, Play, ShieldAlert, CheckCircle2, Zap, RefreshCw, Copy, Check, Wand2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import TypewriterText from '../components/TypewriterText';

const SAMPLE_SNIPPETS = [
  {
    label: 'SQL Injection',
    code: `app.post('/api/users', (req, res) => {
  const { username, email, role } = req.body;
  const query = \`INSERT INTO users (username, email, role) VALUES ('\${username}', '\${email}', '\${role}')\`;
  db.execute(query, (err, result) => {
    if (err) return res.status(500).send('Error creating user');
    res.status(201).json({ id: result.insertId });
  });
});`
  },
  {
    label: 'Command Injection',
    code: `import subprocess
from flask import request

def ping_host():
    host = request.args.get('host', 'localhost')
    output = subprocess.check_output(f"ping -c 1 {host}", shell=True)
    return output`
  },
  {
    label: 'DOM XSS',
    code: `function renderComment(userInput) {
  const container = document.getElementById('comments');
  container.innerHTML = "<div class='comment'>" + userInput + "</div>";
}`
  },
  {
    label: 'Hardcoded Secret',
    code: `import boto3

AWS_ACCESS_KEY = "AKIAIOSFODNN7EXAMPLE"
AWS_SECRET_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
s3 = boto3.client('s3', aws_access_key_id=AWS_ACCESS_KEY, aws_secret_access_key=AWS_SECRET_KEY)`
  }
];

export default function AiSecurityReview() {
  const [code, setCode] = useState(SAMPLE_SNIPPETS[0].code);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<any | null>(null);
  const [fixingId, setFixingId] = useState<number | null>(null);
  const [fixedId, setFixedId] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const { token } = useAuth();

  const handleAutoFix = (idx: number, fixedCode?: string) => {
    setFixingId(idx);
    setTimeout(() => {
      setFixingId(null);
      setFixedId(idx);
      if (fixedCode) {
        setCode(fixedCode);
      }
      window.dispatchEvent(new CustomEvent('add_toast', {
        detail: {
          title: 'Fix Applied to Editor',
          message: 'Secure remediated code has been applied to the editor. Run AI Analysis again to verify!',
          type: 'success'
        }
      }));
    }, 600);
  };

  const handleCopyFix = (idx: number, fixedCode: string) => {
    navigator.clipboard.writeText(fixedCode);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const analyzeCode = async () => {
    setIsAnalyzing(true);
    setResults(null);
    setFixedId(null);

    try {
      const res = await fetch('/api/ai-review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code })
      });

      if (!res.ok) {
        throw new Error('Failed to fetch AI analysis');
      }

      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      window.dispatchEvent(new CustomEvent('add_toast', {
        detail: {
          title: 'AI Analysis Unavailable',
          message: 'Could not reach the AI review endpoint right now. Please try again.',
          type: 'error'
        }
      }));
      setResults({ vulns: [] });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-7xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-5 sm:mb-6 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <Brain className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>AI Security Review</span>
            <span className="px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-primary/20 text-primary uppercase tracking-wider">Pro</span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Paste code or pick a sample below to detect vulnerabilities and generate instant secure patches.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-[11px] sm:text-xs text-on-surface-variant uppercase font-bold tracking-wider mr-1">Samples:</span>
          {SAMPLE_SNIPPETS.map((sample) => (
            <button
              key={sample.label}
              onClick={() => { setCode(sample.code); setResults(null); setFixedId(null); }}
              className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-surface-container-highest border border-outline-variant/30 text-[11px] sm:text-xs font-medium text-on-surface hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-h-0 lg:min-h-[580px]">
        <div className="glass-panel rounded-xl flex flex-col overflow-hidden border border-outline-variant/30 shadow-lg">
          <div className="p-3 sm:p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-lowest/30 gap-2">
            <div className="flex items-center gap-2 font-medium text-on-surface text-xs sm:text-sm">
              <Code className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-secondary shrink-0" />
              Source Code
            </div>
            <button
              className="flex items-center gap-1.5 sm:gap-2 bg-primary-container text-white px-3 sm:px-4 py-1.5 rounded text-xs sm:text-sm font-medium hover:bg-primary-container/90 transition-colors disabled:opacity-50 cursor-pointer shadow-[0_0_10px_rgba(37,99,235,0.3)] shrink-0"
              onClick={analyzeCode}
              disabled={isAnalyzing || !code.trim()}
            >
              {isAnalyzing ? (
                <><RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" /> Analyzing...</>
              ) : (
                <><Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor" /> Run AI Analysis</>
              )}
            </button>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 w-full bg-surface-container-lowest p-3.5 sm:p-4 font-code-sm text-xs sm:text-sm text-on-surface resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 min-h-[260px] sm:min-h-[380px] lg:min-h-[420px]"
            spellCheck="false"
            placeholder="Paste your code here..."
          ></textarea>
        </div>

        <div className="glass-panel rounded-xl flex flex-col overflow-hidden border border-outline-variant/30 shadow-lg">
          <div className="p-3 sm:p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-lowest/30">
            <div className="flex items-center gap-2 font-medium text-on-surface text-xs sm:text-sm">
              <Zap className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-primary shrink-0" />
              Analysis Results
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-surface-container-lowest/50 p-4 sm:p-6 min-h-[220px]">
            {!isAnalyzing && !results && (
              <div className="h-full flex flex-col items-center justify-center text-on-surface-variant opacity-60 text-center py-6">
                <Brain className="w-9 h-9 sm:w-12 sm:h-12 mb-3 sm:mb-4" />
                <p className="text-xs sm:text-sm">Select a sample or paste code and click Run AI Analysis.</p>
              </div>
            )}

            {isAnalyzing && (
              <div className="h-full flex flex-col items-center justify-center text-on-surface-variant animate-pulse text-center py-6">
                <Brain className="w-9 h-9 sm:w-12 sm:h-12 mb-3 sm:mb-4 text-primary" />
                <p className="text-xs sm:text-sm">Analyzing code structure and data flow with Gemini...</p>
              </div>
            )}

            {results && results.vulns?.map((vuln: any, idx: number) => {
              const isSafe = String(vuln.title || '').toLowerCase().includes('safe') || String(vuln.title || '').toLowerCase().includes('false positive');
              return (
                <div key={idx} className="animate-fade-in-up">
                  <div className="flex items-start gap-3 mb-4">
                    <div className={`mt-1 p-2 rounded-full ${isSafe ? 'bg-success/20 text-success' : 'bg-critical/20 text-critical'}`}>
                      {isSafe ? <CheckCircle2 size={20} /> : <ShieldAlert size={20} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`text-lg font-semibold ${isSafe ? 'text-success' : 'text-critical'}`}>{vuln.title}</h3>
                        {vuln.severity && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-surface-variant text-on-surface">{vuln.severity}</span>
                        )}
                      </div>
                      <p className="text-sm text-on-surface-variant mt-1">Line {vuln.line || 1}</p>
                    </div>
                  </div>

                  <p className="text-sm text-on-surface mb-6 leading-relaxed">
                    <TypewriterText text={vuln.description || ''} delay={8} />
                  </p>

                  <div className="mb-6">
                    <h4 className="font-label-caps text-xs uppercase text-on-surface-variant mb-2">Recommendation</h4>
                    <div className="flex items-start gap-2 bg-surface-variant/30 p-3 rounded-lg border border-outline-variant/20">
                      <CheckCircle2 size={16} className="text-success mt-0.5 shrink-0" />
                      <p className="text-sm text-on-surface">
                        <TypewriterText text={vuln.recommendation || ''} delay={10} />
                      </p>
                    </div>
                  </div>

                  {vuln.fixedCode && (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <h4 className="font-label-caps text-xs uppercase text-on-surface-variant">Suggested Fix</h4>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyFix(idx, vuln.fixedCode)}
                            className="text-on-surface bg-surface-variant hover:bg-surface-container-highest px-2.5 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            {copiedIdx === idx ? <><Check size={12} className="text-success" /> Copied</> : <><Copy size={12} /> Copy</>}
                          </button>
                          {fixedId === idx ? (
                            <span className="text-success text-xs font-bold flex items-center gap-1"><CheckCircle2 size={14} /> Applied</span>
                          ) : (
                            <button
                              onClick={() => handleAutoFix(idx, vuln.fixedCode)}
                              disabled={fixingId === idx}
                              className="text-white bg-primary-container px-3 py-1 rounded text-xs font-bold hover:bg-primary-container/90 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {fixingId === idx ? <><RefreshCw size={12} className="animate-spin" /> Applying...</> : <><Wand2 size={12} /> Apply Fix to Editor</>}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg overflow-hidden border border-success/30 bg-success/5 font-code-sm text-xs relative">
                        <div className="p-4 overflow-x-auto text-emerald-300 whitespace-pre">
                          {vuln.fixedCode}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {results && (!results.vulns || results.vulns.length === 0) && (
              <div className="h-full flex flex-col items-center justify-center text-success text-center py-6">
                <CheckCircle2 className="w-9 h-9 sm:w-12 sm:h-12 mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-semibold">No critical vulnerabilities found</h3>
                <p className="text-xs sm:text-sm opacity-80 mt-1">The code appears to be secure based on current patterns.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
