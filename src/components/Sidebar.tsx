import { useState, useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  FolderGit2,
  ScanSearch,
  Activity,
  Key,
  Workflow,
  Sparkles,
  AreaChart,
  Blocks,
  Users,
  Bell,
  Settings,
  HelpCircle,
  ShieldCheck,
  Shield,
  X,
  ClipboardList
} from 'lucide-react';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavItemConfig {
  view: View;
  label: string;
  icon: LucideIcon;
  iconColor: string;
  badgeClass: string;
  activeBadgeClass: string;
  tag?: 'LIVE' | 'AI';
}

const OVERVIEW_ITEMS: NavItemConfig[] = [
  {
    view: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    iconColor: 'text-blue-400',
    badgeClass: 'bg-blue-500/10 border-blue-500/20 group-hover:border-blue-400/40 group-hover:bg-blue-500/15',
    activeBadgeClass: 'bg-blue-500/20 border-blue-400/50 shadow-sm shadow-blue-500/25',
  },
  {
    view: 'repositories',
    label: 'Repositories',
    icon: FolderGit2,
    iconColor: 'text-indigo-400',
    badgeClass: 'bg-indigo-500/10 border-indigo-500/20 group-hover:border-indigo-400/40 group-hover:bg-indigo-500/15',
    activeBadgeClass: 'bg-indigo-500/20 border-indigo-400/50 shadow-sm shadow-indigo-500/25',
  },
  {
    view: 'new_scan',
    label: 'New Scan',
    icon: ScanSearch,
    iconColor: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/10 border-emerald-500/25 group-hover:border-emerald-400/50 group-hover:bg-emerald-500/20',
    activeBadgeClass: 'bg-emerald-500/20 border-emerald-400/60 shadow-sm shadow-emerald-500/30',
    tag: 'LIVE',
  },
  {
    view: 'scan_history',
    label: 'Scan History',
    icon: Activity,
    iconColor: 'text-cyan-400',
    badgeClass: 'bg-cyan-500/10 border-cyan-500/20 group-hover:border-cyan-400/40 group-hover:bg-cyan-500/15',
    activeBadgeClass: 'bg-cyan-500/20 border-cyan-400/50 shadow-sm shadow-cyan-500/25',
  },
];

const SCANNER_ITEMS: NavItemConfig[] = [
  {
    view: 'secret_scanner',
    label: 'Secret Scanner',
    icon: Key,
    iconColor: 'text-amber-400',
    badgeClass: 'bg-amber-500/10 border-amber-500/20 group-hover:border-amber-400/40 group-hover:bg-amber-500/15',
    activeBadgeClass: 'bg-amber-500/20 border-amber-400/50 shadow-sm shadow-amber-500/25',
  },
  {
    view: 'dependency_scanner',
    label: 'Dependency Scanner',
    icon: Workflow,
    iconColor: 'text-sky-400',
    badgeClass: 'bg-sky-500/10 border-sky-500/20 group-hover:border-sky-400/40 group-hover:bg-sky-500/15',
    activeBadgeClass: 'bg-sky-500/20 border-sky-400/50 shadow-sm shadow-sky-500/25',
  },
  {
    view: 'ai_security_review',
    label: 'AI Security Review',
    icon: Sparkles,
    iconColor: 'text-purple-400',
    badgeClass: 'bg-purple-500/10 border-purple-500/20 group-hover:border-purple-400/40 group-hover:bg-purple-500/15',
    activeBadgeClass: 'bg-purple-500/20 border-purple-400/50 shadow-sm shadow-purple-500/25',
    tag: 'AI',
  },
  {
    view: 'compliance',
    label: 'Compliance',
    icon: Shield,
    iconColor: 'text-teal-400',
    badgeClass: 'bg-teal-500/10 border-teal-500/20 group-hover:border-teal-400/40 group-hover:bg-teal-500/15',
    activeBadgeClass: 'bg-teal-500/20 border-teal-400/50 shadow-sm shadow-teal-500/25',
  },
];

const SYSTEM_ITEMS: NavItemConfig[] = [
  {
    view: 'audit_logs',
    label: 'Audit Logs',
    icon: ClipboardList,
    iconColor: 'text-orange-400',
    badgeClass: 'bg-orange-500/10 border-orange-500/20 group-hover:border-orange-400/40 group-hover:bg-orange-500/15',
    activeBadgeClass: 'bg-orange-500/20 border-orange-400/50 shadow-sm shadow-orange-500/25',
  },
  {
    view: 'reports',
    label: 'Reports',
    icon: AreaChart,
    iconColor: 'text-pink-400',
    badgeClass: 'bg-pink-500/10 border-pink-500/20 group-hover:border-pink-400/40 group-hover:bg-pink-500/15',
    activeBadgeClass: 'bg-pink-500/20 border-pink-400/50 shadow-sm shadow-pink-500/25',
  },
  {
    view: 'integrations',
    label: 'Integrations',
    icon: Blocks,
    iconColor: 'text-violet-400',
    badgeClass: 'bg-violet-500/10 border-violet-500/20 group-hover:border-violet-400/40 group-hover:bg-violet-500/15',
    activeBadgeClass: 'bg-violet-500/20 border-violet-400/50 shadow-sm shadow-violet-500/25',
  },
  {
    view: 'team',
    label: 'Team',
    icon: Users,
    iconColor: 'text-lime-400',
    badgeClass: 'bg-lime-500/10 border-lime-500/20 group-hover:border-lime-400/40 group-hover:bg-lime-500/15',
    activeBadgeClass: 'bg-lime-500/20 border-lime-400/50 shadow-sm shadow-lime-500/25',
  },
];

const UTILITY_ITEMS: NavItemConfig[] = [
  {
    view: 'notifications',
    label: 'Notifications',
    icon: Bell,
    iconColor: 'text-rose-400',
    badgeClass: 'bg-rose-500/10 border-rose-500/20 group-hover:border-rose-400/40 group-hover:bg-rose-500/15',
    activeBadgeClass: 'bg-rose-500/20 border-rose-400/50 shadow-sm shadow-rose-500/25',
  },
  {
    view: 'settings',
    label: 'Settings',
    icon: Settings,
    iconColor: 'text-slate-300',
    badgeClass: 'bg-slate-400/10 border-slate-400/20 group-hover:border-slate-300/40 group-hover:bg-slate-400/15',
    activeBadgeClass: 'bg-slate-400/20 border-slate-300/50 shadow-sm shadow-slate-400/25',
  },
  {
    view: 'help',
    label: 'Help & Docs',
    icon: HelpCircle,
    iconColor: 'text-cyan-300',
    badgeClass: 'bg-cyan-400/10 border-cyan-400/20 group-hover:border-cyan-300/40 group-hover:bg-cyan-400/15',
    activeBadgeClass: 'bg-cyan-400/20 border-cyan-300/50 shadow-sm shadow-cyan-400/25',
  },
];

export default function Sidebar({ currentView, setView, isOpen, onClose }: SidebarProps) {
  const [engineStatus, setEngineStatus] = useState<'checking' | 'online' | 'waking'>('checking');
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isOpen && navRef.current) {
      navRef.current.scrollTop = 0;
    }
  }, [isOpen]);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 4500);
        const res = await fetch('/api/health', { signal: controller.signal });
        clearTimeout(tid);
        if (active) setEngineStatus(res.ok ? 'online' : 'waking');
      } catch {
        if (active) setEngineStatus('waking');
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 45000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleNavigate = (view: View) => {
    setView(view);
    onClose?.();
  };

  const renderNavButton = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = currentView === item.view;

    return (
      <button
        key={item.view}
        type="button"
        onClick={() => handleNavigate(item.view)}
        className={`group relative w-full flex items-center gap-2.5 sm:gap-3 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-[13px] sm:text-sm transition-all duration-200 border ${
          isActive
            ? 'bg-gradient-to-r from-blue-500/15 via-blue-500/5 to-transparent border-blue-500/30 text-white font-semibold shadow-sm'
            : 'border-transparent text-slate-300 hover:bg-white/[0.04] hover:text-white font-medium'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 sm:h-5 rounded-r-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.85)]"
          />
        )}
        <span
          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center shrink-0 border transition-all duration-200 group-hover:scale-105 ${
            isActive ? item.activeBadgeClass : item.badgeClass
          }`}
        >
          <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${item.iconColor} transition-transform duration-200`} />
        </span>
        <span className="text-left truncate flex-1">{item.label}</span>
        {item.tag === 'LIVE' && (
          <span className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            GO
          </span>
        )}
        {item.tag === 'AI' && (
          <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30">
            AI
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-background/90 backdrop-blur-md z-50 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`w-[min(272px,calc(100vw-1.5rem))] sm:w-[260px] fixed left-3 sm:left-4 top-3 sm:top-4 bottom-3 sm:bottom-4 rounded-2xl sm:rounded-3xl glass-panel flex flex-col py-4 sm:py-5 z-[60] transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-[120%]'
        } md:translate-x-0`}
      >
        {/* Brand Header */}
        <div className="px-4 sm:px-5 pb-3.5 sm:pb-4 mb-2 border-b border-white/[0.07] flex items-center justify-between">
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group min-w-0"
            onClick={() => handleNavigate('landing')}
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-gradient-to-b from-blue-600 to-blue-700 flex items-center justify-center shadow-[0_4px_14px_rgba(37,99,235,0.4)] ring-1 ring-white/20 group-hover:brightness-110 transition-all shrink-0">
              <ShieldCheck className="text-white w-[17px] h-[17px] sm:w-[19px] sm:h-[19px]" strokeWidth={2.25} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-[17px] font-bold text-white truncate tracking-tight leading-tight">
                RepoGuard
              </h1>
              <p className="text-[9px] sm:text-[10px] text-cyan-400/85 uppercase tracking-[0.14em] font-semibold mt-0.5 truncate">
                Enterprise Security
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="md:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/40 transition-colors"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Navigation */}
        <nav ref={navRef} className="flex-1 overflow-y-auto px-3 space-y-5 py-1">
          <div>
            <p className="px-2.5 pb-1.5 text-[10px] font-bold text-on-surface-variant/75 uppercase tracking-widest">
              Workspace
            </p>
            <ul className="space-y-1">
              {OVERVIEW_ITEMS.map((item) => (
                <li key={item.view}>{renderNavButton(item)}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="px-2.5 pb-1.5 text-[10px] font-bold text-on-surface-variant/75 uppercase tracking-widest">
              Scanners
            </p>
            <ul className="space-y-1">
              {SCANNER_ITEMS.map((item) => (
                <li key={item.view}>{renderNavButton(item)}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="px-2.5 pb-1.5 text-[10px] font-bold text-on-surface-variant/75 uppercase tracking-widest">
              System
            </p>
            <ul className="space-y-1">
              {SYSTEM_ITEMS.map((item) => (
                <li key={item.view}>{renderNavButton(item)}</li>
              ))}
            </ul>
          </div>
        </nav>

        {/* Bottom Utilities & Engine Status */}
        <div className="px-3 pt-3 mt-2 border-t border-outline-variant/15 flex flex-col gap-1">
          {UTILITY_ITEMS.map((item) => renderNavButton(item))}

          <div className="mt-2 px-3 py-2 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/20 flex items-center justify-between text-xs">
            <span className="text-on-surface-variant font-medium">Scanner Engine</span>
            <span
              className={`flex items-center gap-1.5 font-semibold ${
                engineStatus === 'online'
                  ? 'text-emerald-400'
                  : engineStatus === 'waking'
                  ? 'text-amber-400'
                  : 'text-on-surface-variant'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  engineStatus === 'online'
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                    : engineStatus === 'waking'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-outline animate-pulse'
                }`}
              />
              {engineStatus === 'online' ? 'Online' : engineStatus === 'waking' ? 'Waking...' : 'Checking'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
