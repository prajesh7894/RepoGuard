import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  LayoutDashboard,
  ScanSearch,
  FolderGit2,
  Key,
  Workflow,
  Sparkles,
  Activity,
  Shield,
  ClipboardList,
  AreaChart,
  Blocks,
  Users,
  Settings,
  HelpCircle,
  Palette,
  Rocket,
  X,
  CornerDownLeft
} from 'lucide-react';
import { View } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  setView: (view: View) => void;
  onOpenAiAssistant: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  category: string;
  keywords: string;
  icon: any;
  action: () => void;
}

export default function CommandPalette({ isOpen, onClose, setView, onOpenAiAssistant }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const items: CommandItem[] = useMemo(() => {
    const applyTheme = (theme: string) => {
      localStorage.setItem('theme', theme);
      if (theme === 'default') document.body.removeAttribute('data-theme');
      else document.body.setAttribute('data-theme', theme);
    };

    const navItems: CommandItem[] = [
      { id: 'nav-dash', label: 'Go to Dashboard', category: 'Navigation', keywords: 'home overview score stats', icon: LayoutDashboard, action: () => setView('dashboard') },
      { id: 'nav-scan', label: 'Start New Security Scan', category: 'Navigation', keywords: 'scan target url launch', icon: ScanSearch, action: () => setView('new_scan') },
      { id: 'nav-repos', label: 'Open Repositories', category: 'Navigation', keywords: 'repos github codebase', icon: FolderGit2, action: () => setView('repositories') },
      { id: 'nav-secrets', label: 'Open Secret Scanner', category: 'Navigation', keywords: 'keys passwords tokens entropy', icon: Key, action: () => setView('secret_scanner') },
      { id: 'nav-deps', label: 'Open Dependency Scanner (SCA)', category: 'Navigation', keywords: 'cve packages graph npm python', icon: Workflow, action: () => setView('dependency_scanner') },
      { id: 'nav-ai', label: 'Open AI Security Review', category: 'Navigation', keywords: 'gemini code review analyze fix', icon: Sparkles, action: () => setView('ai_security_review') },
      { id: 'nav-hist', label: 'Open Scan History', category: 'Navigation', keywords: 'past reports csv pdf json', icon: Activity, action: () => setView('scan_history') },
      { id: 'nav-comp', label: 'Open Compliance Center', category: 'Navigation', keywords: 'soc2 hipaa controls audit', icon: Shield, action: () => setView('compliance') },
      { id: 'nav-audit', label: 'Open Live Audit Logs', category: 'Navigation', keywords: 'events trail ledger', icon: ClipboardList, action: () => setView('audit_logs') },
      { id: 'nav-rep', label: 'Open Reports & Analytics', category: 'Navigation', keywords: 'export builder pdf charts', icon: AreaChart, action: () => setView('reports') },
      { id: 'nav-int', label: 'Open Integrations Hub', category: 'Navigation', keywords: 'slack jira github webhooks', icon: Blocks, action: () => setView('integrations') },
      { id: 'nav-team', label: 'Open Team Management', category: 'Navigation', keywords: 'members invite roles org', icon: Users, action: () => setView('team') },
      { id: 'nav-set', label: 'Open Settings', category: 'Navigation', keywords: 'theme rules tokens alerts', icon: Settings, action: () => setView('settings') },
      { id: 'nav-help', label: 'Open Help & Docs', category: 'Navigation', keywords: 'faq support guide', icon: HelpCircle, action: () => setView('help') },
    ];

    const quickActions: CommandItem[] = [
      {
        id: 'act-demo',
        label: 'Quick Scan: OWASP/NodeGoat Demo',
        category: 'Quick Actions',
        keywords: 'demo test owasp nodegoat',
        icon: Rocket,
        action: () => {
          try { sessionStorage.setItem('rg_quick_scan_url', 'https://github.com/OWASP/NodeGoat.git'); } catch {}
          setView('new_scan');
        }
      },
      {
        id: 'act-ai',
        label: 'Ask AI Security Assistant',
        category: 'Quick Actions',
        keywords: 'chat gemini assistant help',
        icon: Sparkles,
        action: () => onOpenAiAssistant()
      },
      { id: 'thm-blue', label: 'Switch Theme: Cobalt Blue', category: 'Appearance', keywords: 'theme color blue', icon: Palette, action: () => applyTheme('default') },
      { id: 'thm-emerald', label: 'Switch Theme: Emerald', category: 'Appearance', keywords: 'theme color green emerald', icon: Palette, action: () => applyTheme('emerald') },
      { id: 'thm-purple', label: 'Switch Theme: Royal Purple', category: 'Appearance', keywords: 'theme color purple violet', icon: Palette, action: () => applyTheme('purple') },
      { id: 'thm-rose', label: 'Switch Theme: Crimson Rose', category: 'Appearance', keywords: 'theme color red rose', icon: Palette, action: () => applyTheme('rose') },
    ];

    let repoItems: CommandItem[] = [];
    try {
      const cachedRepos = JSON.parse(localStorage.getItem('rg_cached_repos') || '[]');
      if (Array.isArray(cachedRepos)) {
        repoItems = cachedRepos.slice(0, 8).map((r: any) => ({
          id: `repo-${r.id}`,
          label: `Inspect Repo: ${r.name}`,
          category: 'Repositories',
          keywords: `${r.name} ${r.url || ''} ${r.lang || ''}`,
          icon: FolderGit2,
          action: () => {
            try { sessionStorage.setItem('rg_open_repo_id', String(r.id)); } catch {}
            setView('repositories');
          }
        }));
      }
    } catch {}

    return [...quickActions, ...repoItems, ...navItems];
  }, [isOpen, setView, onOpenAiAssistant]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items.filter(
      item => item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [query, items]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIdx(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx(prev => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx(prev => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, selectedIdx, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 sm:px-4 bg-background/75 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-xl bg-[#0d172a] border border-white/15 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden animate-view-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 border-b border-white/10">
          <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-primary shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, repository, scan preset..."
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
          />
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface p-1 rounded cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] sm:max-h-[360px] overflow-y-auto p-1.5 sm:p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              No commands found for "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    active ? 'bg-primary-container/25 text-white border border-primary/40' : 'text-on-surface-variant hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon size={17} className={active ? 'text-primary shrink-0' : 'text-on-surface-variant shrink-0'} />
                    <span className="text-sm font-medium truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-on-surface-variant">
                      {item.category}
                    </span>
                    {active && <CornerDownLeft size={13} className="text-primary" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/10 bg-black/20 flex items-center justify-between text-[11px] text-on-surface-variant">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span>RepoGuard Command Palette</span>
        </div>
      </div>
    </div>
  );
}
