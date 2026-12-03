import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import PredictionPage from './pages/PredictionPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CloudServersPage from './pages/CloudServersPage';
import AlertsPage from './pages/AlertsPage';
import SettingsPage from './pages/SettingsPage';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

function AppContent() {
  const { activePage, notification } = useApp();

  const renderPage = () => {
    switch (activePage) {
      case 'landing':
        return <LandingPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'live':
        return <LiveMonitoringPage />;
      case 'prediction':
        return <PredictionPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'servers':
        return <CloudServersPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  const isFullWidthPage = activePage === 'landing';

  return (
    <div className="min-h-screen bg-[#050914] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/20 selection:text-cyan-300">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar only on dashboard/console views, full-width on landing page */}
        {!isFullWidthPage && <Sidebar />}

        {/* Page Content Body */}
        <main className={`flex-1 overflow-y-auto ${isFullWidthPage ? 'p-0' : 'p-4 sm:p-6 lg:p-8'}`}>
          {renderPage()}
        </main>
      </div>

      {/* Global Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-short">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl border text-xs font-medium max-w-md ${
              notification.type === 'success'
                ? 'bg-emerald-950/85 border-emerald-500/40 text-emerald-200 shadow-emerald-950/50'
                : notification.type === 'error'
                ? 'bg-rose-950/85 border-rose-500/40 text-rose-200 shadow-rose-950/50'
                : notification.type === 'warning'
                ? 'bg-amber-950/85 border-amber-500/40 text-amber-200 shadow-amber-950/50'
                : 'bg-slate-900/90 border-cyan-500/40 text-cyan-200 shadow-cyan-950/50'
            }`}
          >
            {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {notification.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            {notification.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
            {notification.type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}

            <span className="flex-1 leading-snug">{notification.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

