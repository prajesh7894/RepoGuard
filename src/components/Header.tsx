import { Search, Sparkles, LogOut, FolderCode, History, Menu, ScanSearch } from 'lucide-react';
import NotificationCenter from './NotificationCenter';
import { useAuth } from '../contexts/AuthContext';
import { View } from '../types';
import { useState, useEffect } from 'react';

interface HeaderProps {
  onOpenAiAssistant: () => void;
  onOpenCommandPalette?: () => void;
  setView: (view: View) => void;
  onOpenSidebar?: () => void;
}

export default function Header({ onOpenAiAssistant, onOpenCommandPalette, setView, onOpenSidebar }: HeaderProps) {
  const { user, token, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<{ repos: any[]; scans: any[] }>({ repos: [], scans: [] });

  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !token) {
      setSearchResults({ repos: [], scans: [] });
      return;
    }

    // Filter immediately from cached data for zero-lag responsiveness
    try {
      const cachedRepos = JSON.parse(localStorage.getItem('rg_cached_repos') || '[]');
      const cachedScans = JSON.parse(localStorage.getItem('rg_cached_scans') || '[]');
      if (Array.isArray(cachedRepos) || Array.isArray(cachedScans)) {
        setSearchResults({
          repos: (Array.isArray(cachedRepos) ? cachedRepos : []).filter((r: any) => r.name?.toLowerCase().includes(q)).slice(0, 3),
          scans: (Array.isArray(cachedScans) ? cachedScans : []).filter((s: any) => s.repository?.name?.toLowerCase().includes(q)).slice(0, 3),
        });
      }
    } catch {}

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const [reposRes, scansRes] = await Promise.all([
          fetch('/api/repos', { headers: { 'Authorization': `Bearer ${token}` }, signal: controller.signal }),
          fetch('/api/scans', { headers: { 'Authorization': `Bearer ${token}` }, signal: controller.signal })
        ]);
        if (!reposRes.ok || !scansRes.ok) return;
        const repos = await reposRes.json();
        const scans = await scansRes.json();

        setSearchResults({
          repos: Array.isArray(repos) ? repos.filter((r: any) => r.name?.toLowerCase().includes(q)).slice(0, 3) : [],
          scans: Array.isArray(scans) ? scans.filter((s: any) => s.repository?.name?.toLowerCase().includes(q)).slice(0, 3) : []
        });
      } catch (e: any) {
        if (e?.name !== 'AbortError') console.error(e);
      }
    }, 350);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchQuery, token]);

  return (
    <div className="sticky top-2.5 sm:top-4 mx-3 sm:mx-4 md:mx-6 z-40 mb-4 sm:mb-6">
      <header className="glass-panel text-primary font-body-sm text-body-sm h-12 sm:h-14 rounded-2xl sm:rounded-full flex items-center justify-between px-3 sm:px-4 md:px-6 gap-2">
        <div className="flex items-center gap-2 sm:gap-4 md:gap-6 min-w-0">
          <button
            className="md:hidden p-1.5 -ml-1 rounded-lg text-on-surface hover:text-primary hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            onClick={() => onOpenSidebar && onOpenSidebar()}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Search commands and repositories"
              className="sm:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          <div className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
            <input
              className="bg-surface-container-highest border border-outline-variant/30 rounded-full pl-10 pr-16 py-1 text-body-sm font-body-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-on-surface placeholder:text-on-surface-variant/50 w-44 lg:w-56 xl:w-72 input-glow"
              placeholder="Search repos, scans..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchOpen(true)}
              onBlur={() => setTimeout(() => setIsSearchOpen(false), 180)}
            />
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Command Palette (Ctrl+K)"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-code-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full border border-outline-variant/40 hover:text-primary hover:border-primary/40 cursor-pointer"
              >
                Ctrl+K
              </button>
            )}

            {isSearchOpen && searchQuery.trim() && (
              <div className="absolute top-full left-0 mt-2 w-80 bg-surface-container-high border border-outline-variant/30 rounded-xl shadow-lg overflow-hidden py-2 z-50">
                {searchResults.repos.length > 0 && (
                  <div className="px-4 py-2">
                    <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Repositories</h4>
                    {searchResults.repos.map((r: any) => (
                      <div
                        key={r.id}
                        onMouseDown={() => {
                          setView('repositories');
                          setIsSearchOpen(false);
                        }}
                        className="cursor-pointer py-1.5 px-2 hover:bg-surface-variant/50 rounded flex items-center gap-2"
                      >
                        <FolderCode size={14} className="text-primary shrink-0" />
                        <span className="text-sm font-medium truncate">{r.name}</span>
                      </div>
                    ))}
                  </div>
                )}
                {searchResults.scans.length > 0 && (
                  <div className="px-4 py-2">
                    <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Recent Scans</h4>
                    {searchResults.scans.map((s: any) => (
                      <div
                        key={s.id}
                        onMouseDown={() => {
                          setView('scan_history');
                          setIsSearchOpen(false);
                        }}
                        className="cursor-pointer py-1.5 px-2 hover:bg-surface-variant/50 rounded flex items-center gap-2"
                      >
                        <History size={14} className="text-secondary shrink-0" />
                        <span className="text-sm truncate">Scan on {s.repository?.name || 'Unknown'}</span>
                      </div>
                    ))}
                  </div>
                )}
                {searchResults.repos.length === 0 && searchResults.scans.length === 0 && (
                  <div className="px-4 py-3 text-sm text-on-surface-variant">No results found for "{searchQuery}"</div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-4 shrink-0">
          <nav className="hidden xl:flex gap-6">
            <button onClick={() => setView('product')} className="text-on-surface-variant hover:text-primary transition-all text-sm font-medium cursor-pointer">Product</button>
            <button onClick={() => setView('solutions')} className="text-on-surface-variant hover:text-primary transition-all text-sm font-medium cursor-pointer">Solutions</button>
            <button onClick={() => setView('pricing')} className="text-on-surface-variant hover:text-primary transition-all text-sm font-medium cursor-pointer">Pricing</button>
            <button onClick={() => setView('docs')} className="text-on-surface-variant hover:text-primary transition-all text-sm font-medium cursor-pointer">Docs</button>
          </nav>
          <div className="h-6 w-px bg-outline-variant/30 hidden xl:block"></div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setView('new_scan')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 sm:px-3.5 py-1.5 rounded-full font-bold transition-all shadow-[0_0_10px_rgba(16,185,129,0.3)] hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer hover:-translate-y-0.5 shrink-0"
              title="Start a new security scan"
            >
              <ScanSearch className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
              <span className="font-semibold">Scan</span>
            </button>
            <button onClick={onOpenAiAssistant} aria-label="Open AI Assistant" className="bg-primary-container text-white hover:bg-primary-container/90 px-2.5 sm:px-3.5 py-1.5 rounded-full font-bold transition-all shadow-[0_0_10px_rgba(37,99,235,0.4)] hover:shadow-[0_0_15px_rgba(37,99,235,0.6)] flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm cursor-pointer hover:-translate-y-0.5 shrink-0">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white shrink-0" />
              <span className="hidden sm:inline">AI Assistant</span>
            </button>
            <NotificationCenter />
            <button onClick={logout} title="Log out" aria-label="Log out" className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-red-400 hover:bg-surface-variant/50 transition-colors cursor-pointer shrink-0">
              <LogOut className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>
            <button
              onClick={() => setView('settings')}
              title={user?.email || 'Settings'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-background font-bold text-xs sm:text-sm cursor-pointer uppercase shrink-0"
            >
              {user?.name ? user.name.charAt(0) : (user?.email ? user.email.charAt(0) : 'U')}
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}
