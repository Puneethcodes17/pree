import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [activePage, setActivePage] = useState('landing');
  const [dashboardData, setDashboardData] = useState(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [cloudServers, setCloudServers] = useState([]);
  const [systemStatus, setSystemStatus] = useState(null);
  const [settings, setSettings] = useState(null);
  const [notification, setNotification] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const showNotification = useCallback((message, type = 'info') => {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => {
      setNotification((cur) => (cur && cur.id ? null : cur));
    }, 4000);
  }, []);

  // Fetch Dashboard Summary
  const refreshDashboard = useCallback(async () => {
    try {
      const data = await api.getDashboard();
      setDashboardData(data);
      setIsMonitoring(data.monitoring_active);
    } catch (err) {
      console.warn("Dashboard fetch error:", err.message);
    }
  }, []);

  // Fetch Alerts
  const refreshAlerts = useCallback(async () => {
    try {
      const data = await api.getAlerts(50);
      setAlerts(data);
    } catch (err) {
      console.warn("Alerts fetch error:", err.message);
    }
  }, []);

  // Fetch Cloud Servers
  const refreshServers = useCallback(async () => {
    try {
      const data = await api.getServers();
      setCloudServers(data);
    } catch (err) {
      console.warn("Servers fetch error:", err.message);
    }
  }, []);

  // Fetch System Status & Settings
  const refreshStatusAndSettings = useCallback(async () => {
    try {
      const [statusRes, settingsRes] = await Promise.all([
        api.getStatus().catch(() => null),
        api.getSettings().catch(() => null)
      ]);
      if (statusRes) setSystemStatus(statusRes);
      if (settingsRes) setSettings(settingsRes);
    } catch (err) {
      console.warn("Status/Settings fetch error:", err.message);
    }
  }, []);

  // Initial load
  useEffect(() => {
    refreshDashboard();
    refreshAlerts();
    refreshServers();
    refreshStatusAndSettings();

    // Auto-refresh interval (every 4 seconds)
    const interval = setInterval(() => {
      refreshDashboard();
      refreshAlerts();
    }, 4000);

    return () => clearInterval(interval);
  }, [refreshDashboard, refreshAlerts, refreshServers, refreshStatusAndSettings]);

  // Start Monitoring
  const startMonitoring = async (endpoint, interval) => {
    try {
      await api.startMonitoring(endpoint, interval);
      setIsMonitoring(true);
      showNotification('Live network monitoring started.', 'success');
      refreshDashboard();
    } catch (err) {
      showNotification(`Failed to start monitoring: ${err.message}`, 'error');
    }
  };

  // Stop Monitoring
  const stopMonitoring = async () => {
    try {
      await api.stopMonitoring();
      setIsMonitoring(false);
      showNotification('Live network monitoring stopped.', 'warning');
      refreshDashboard();
    } catch (err) {
      showNotification(`Failed to stop monitoring: ${err.message}`, 'error');
    }
  };

  // Acknowledge Alert
  const acknowledgeAlert = async (id) => {
    try {
      await api.acknowledgeAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
      showNotification('Alert acknowledged.', 'info');
    } catch (err) {
      showNotification(`Error: ${err.message}`, 'error');
    }
  };

  // Clear Alerts
  const clearAlerts = async () => {
    try {
      await api.clearAlerts();
      setAlerts([]);
      showNotification('All alerts cleared.', 'info');
    } catch (err) {
      showNotification(`Error: ${err.message}`, 'error');
    }
  };

  // Trigger Ping on Server
  const pingServer = async (id) => {
    try {
      const res = await api.pingServer(id);
      setCloudServers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, last_latency_ms: res.latency_ms, status: res.status } : s))
      );
      showNotification(`Ping completed: ${res.latency_ms} ms (${res.status})`, 'success');
    } catch (err) {
      showNotification(`Ping failed: ${err.message}`, 'error');
    }
  };

  const unreadAlertCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        dashboardData,
        refreshDashboard,
        isMonitoring,
        startMonitoring,
        stopMonitoring,
        alerts,
        unreadAlertCount,
        acknowledgeAlert,
        clearAlerts,
        refreshAlerts,
        cloudServers,
        refreshServers,
        pingServer,
        systemStatus,
        settings,
        setSettings,
        notification,
        showNotification,
        refreshStatusAndSettings
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

