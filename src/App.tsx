import { Component, ReactNode, useState, useEffect, useRef, lazy, Suspense, useCallback } from 'react';

import { LayoutDashboard, FolderGit2, ScanSearch, Key, Brain } from 'lucide-react';
import { View } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import AiAssistantDrawer from './components/AiAssistantDrawer';
import CommandPalette from './components/CommandPalette';
import ToastContainer from './components/ToastContainer';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Lazy-loaded views for dramatic bundle size reduction & faster first load
const Landing = lazy(() => import('./views/Landing'));
const Login = lazy(() => import('./views/Login'));
const Register = lazy(() => import('./views/Register'));
const Onboarding = lazy(() => import('./views/Onboarding'));
const Dashboard = lazy(() => import('./views/Dashboard'));
const Repositories = lazy(() => import('./views/Repositories'));
const NewScan = lazy(() => import('./views/NewScan'));
const ScanHistory = lazy(() => import('./views/ScanHistory'));
const AiSecurityReview = lazy(() => import('./views/AiSecurityReview'));
const SecretScanner = lazy(() => import('./views/SecretScanner'));
const DependencyScanner = lazy(() => import('./views/DependencyScanner'));
const Notifications = lazy(() => import('./views/Notifications'));
const Settings = lazy(() => import('./views/Settings'));
const Help = lazy(() => import('./views/Help'));
const Reports = lazy(() => import('./views/Reports'));
const Compliance = lazy(() => import('./views/Compliance'));
const AuditLogs = lazy(() => import('./views/AuditLogs'));
const Integrations = lazy(() => import('./views/Integrations'));
const Team = lazy(() => import('./views/Team'));
const Product = lazy(() => import('./views/Product'));
const Solutions = lazy(() => import('./views/Solutions'));
const Pricing = lazy(() => import('./views/Pricing'));
const Docs = lazy(() => import('./views/Docs'));

const PUBLIC_VIEWS: View[] = ['landing', 'login', 'register', 'onboarding', 'product', 'solutions', 'pricing', 'docs'];
const AUTH_CHROME_HIDDEN: View[] = ['landing', 'login', 'register', 'onboarding'];

function ViewLoader() {
  return (
    <div className="flex-1 flex items-center justify-center p-12 min-h-[300px]">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

class ViewErrorBoundary extends Component<{ children: ReactNode; resetKey: string; onRecover: () => void }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; resetKey: string; onRecover: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center min-h-[320px]">
          <div className="glass-panel rounded-2xl p-6 sm:p-8 max-w-md border border-outline-variant/30">
            <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-2">Unable to load this view</h3>
            <p className="text-xs sm:text-sm text-on-surface-variant mb-5">
              A temporary network or rendering hiccup occurred. Retry or return to the dashboard.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 rounded-lg bg-primary-container text-white text-xs sm:text-sm font-semibold hover:bg-primary-container/90 cursor-pointer"
              >
                Retry View
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onRecover();
                }}
                className="px-4 py-2 rounded-lg bg-surface-variant text-on-surface text-xs sm:text-sm font-medium hover:bg-surface-container-highest cursor-pointer"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MainApp() {
  const getInitialView = (): View => {
    const path = window.location.pathname.replace('/', '');
    const validViews: View[] = [
      'landing', 'login', 'register', 'onboarding', 'dashboard', 'repositories',
      'new_scan', 'scan_history', 'ai_security_review', 'secret_scanner',
      'dependency_scanner', 'notifications', 'settings', 'help',
      'reports', 'compliance', 'audit_logs', 'integrations', 'team', 'product', 'solutions', 'pricing', 'docs'
    ];
    if (validViews.includes(path as View)) return path as View;

    try {
      const token = localStorage.getItem('token');
      const lastView = localStorage.getItem('last_view') as View;
      if (token) {
        if (lastView && validViews.includes(lastView) && !AUTH_CHROME_HIDDEN.includes(lastView)) {
          return lastView;
        }
        return 'dashboard';
      }
    } catch {}

    return 'landing';
  };

  const [currentView, setCurrentView] = useState<View>(getInitialView());
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const handleSetView = useCallback((view: View) => {
    setCurrentView(view);
    try {
      if (!AUTH_CHROME_HIDDEN.includes(view)) {
        localStorage.setItem('last_view', view);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme && savedTheme !== 'default') {
      document.body.setAttribute('data-theme', savedTheme);
    }
  }, []);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0 });
    }
    setIsSidebarOpen(false);
  }, [currentView]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (user) {
          setIsCommandPaletteOpen(prev => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  // WebSocket Connection (handles both local dev proxy and Render production directly)
  useEffect(() => {
    if (!user) return;
    let ws: WebSocket | null = null;

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const wsUrl = isLocal
      ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
      : 'wss://repoguard-65au.onrender.com/ws';

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'SCAN_COMPLETED' || data.type === 'SCAN_STARTED') {
            window.dispatchEvent(new CustomEvent('scan_update', { detail: data }));
          }
        } catch (err) {
          console.error('Failed to parse WS message', err);
        }
      };
      ws.onerror = () => {};
    } catch {}

    return () => {
      ws?.close();
    };
  }, [user]);

  // Route Guard
  useEffect(() => {
    if (!user && !PUBLIC_VIEWS.includes(currentView)) {
      setCurrentView('login');
    } else if (user && (currentView === 'login' || currentView === 'register')) {
      setCurrentView('dashboard');
    }
  }, [currentView, user]);

  const showChrome = !AUTH_CHROME_HIDDEN.includes(currentView);

  return (
    <div className="h-[100dvh] overflow-hidden bg-background flex">
      {showChrome && (
        <Sidebar
          currentView={currentView}
          setView={handleSetView}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      )}

      <div
        ref={scrollContainerRef}
        className={`w-full h-full relative overflow-y-auto overflow-x-hidden ${showChrome ? 'md:pl-[272px]' : ''}`}
      >
        {showChrome && (
          <Header
            onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            setView={handleSetView}
            onOpenSidebar={() => setIsSidebarOpen(true)}
          />
        )}

        <div key={currentView} className={`w-full min-h-full flex flex-col animate-view-in ${showChrome && user ? 'pb-20 md:pb-0' : ''}`}>
          <ViewErrorBoundary resetKey={currentView} onRecover={() => handleSetView(user ? 'dashboard' : 'landing')}>
          <Suspense fallback={<ViewLoader />}>
            {currentView === 'landing' && <Landing setView={handleSetView} />}
            {currentView === 'login' && <Login setView={handleSetView} />}
            {currentView === 'register' && <Register setView={handleSetView} />}
            {currentView === 'onboarding' && <Onboarding setView={handleSetView} />}
            {currentView === 'dashboard' && <Dashboard setView={handleSetView} />}
            {currentView === 'repositories' && <Repositories setView={handleSetView} />}
            {currentView === 'new_scan' && <NewScan setView={handleSetView} />}
            {currentView === 'scan_history' && <ScanHistory />}
            {currentView === 'ai_security_review' && <AiSecurityReview />}
            {currentView === 'secret_scanner' && <SecretScanner />}
            {currentView === 'dependency_scanner' && <DependencyScanner />}
            {currentView === 'notifications' && <Notifications />}
            {currentView === 'compliance' && <Compliance />}
            {currentView === 'audit_logs' && <AuditLogs />}
            {currentView === 'settings' && <Settings />}
            {currentView === 'help' && <Help setView={handleSetView} />}
            {currentView === 'reports' && <Reports />}
            {currentView === 'integrations' && <Integrations setView={handleSetView} />}
            {currentView === 'team' && <Team />}
            {currentView === 'product' && <Product />}
            {currentView === 'solutions' && <Solutions />}
            {currentView === 'pricing' && <Pricing setView={handleSetView} />}
            {currentView === 'docs' && <Docs setView={handleSetView} />}
          </Suspense>
          </ViewErrorBoundary>
        </div>
      </div>

      <AiAssistantDrawer isOpen={isAiAssistantOpen} onClose={() => setIsAiAssistantOpen(false)} />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        setView={handleSetView}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
      />
      <ToastContainer />

      {showChrome && user && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-2.5 left-3 right-3 z-40 glass-panel rounded-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.55)] px-2 py-1.5 flex items-center justify-around"
        >
          {[
            { view: 'dashboard' as View, label: 'Home', icon: LayoutDashboard, activeColor: 'text-blue-400' },
            { view: 'repositories' as View, label: 'Repos', icon: FolderGit2, activeColor: 'text-indigo-400' },
            { view: 'new_scan' as View, label: 'Scan', icon: ScanSearch, activeColor: 'text-emerald-400', primary: true },
            { view: 'secret_scanner' as View, label: 'Secrets', icon: Key, activeColor: 'text-amber-400' },
            { view: 'ai_security_review' as View, label: 'AI Audit', icon: Brain, activeColor: 'text-purple-400' },
          ].map((item) => {
            const Icon = item.icon;
            const active = currentView === item.view;
            if (item.primary) {
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleSetView(item.view)}
                  className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                      : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[10px] font-bold leading-none">{item.label}</span>
                </button>
              );
            }
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleSetView(item.view)}
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active ? `${item.activeColor} bg-white/[0.06]` : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
