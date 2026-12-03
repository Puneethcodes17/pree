const API_BASE = '/api';

async function handleResponse(res) {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || errorData.message || `Request failed with status ${res.status}`);
  }
  return res.json();
}

export const api = {
  // System Status
  async getStatus() {
    return handleResponse(await fetch(`${API_BASE}/status`));
  },

  // Dashboard
  async getDashboard() {
    return handleResponse(await fetch(`${API_BASE}/dashboard`));
  },

  // Live Monitoring
  async startMonitoring(endpoint = null, intervalSec = 3) {
    return handleResponse(await fetch(`${API_BASE}/monitor/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint, interval_sec: intervalSec })
    }));
  },

  async stopMonitoring() {
    return handleResponse(await fetch(`${API_BASE}/monitor/stop`, {
      method: 'POST'
    }));
  },

  async getLatestMonitoring() {
    return handleResponse(await fetch(`${API_BASE}/monitor/latest`));
  },

  async triggerManualMeasure(endpoint = null) {
    const url = endpoint ? `${API_BASE}/monitor/measure?endpoint=${encodeURIComponent(endpoint)}` : `${API_BASE}/monitor/measure`;
    return handleResponse(await fetch(url, { method: 'POST' }));
  },

  // Machine Learning Predictions
  async getPrediction() {
    return handleResponse(await fetch(`${API_BASE}/predict`));
  },

  async trainModel() {
    return handleResponse(await fetch(`${API_BASE}/predict/train`, { method: 'POST' }));
  },

  async getModelMetrics() {
    return handleResponse(await fetch(`${API_BASE}/predict/metrics`));
  },

  // Analytics
  async getAnalytics(hours = 24) {
    return handleResponse(await fetch(`${API_BASE}/analytics?hours=${hours}`));
  },

  // Cloud Servers
  async getServers() {
    return handleResponse(await fetch(`${API_BASE}/servers`));
  },

  async addServer(serverData) {
    return handleResponse(await fetch(`${API_BASE}/servers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(serverData)
    }));
  },

  async deleteServer(serverId) {
    return handleResponse(await fetch(`${API_BASE}/servers/${serverId}`, {
      method: 'DELETE'
    }));
  },

  async pingServer(serverId) {
    return handleResponse(await fetch(`${API_BASE}/servers/${serverId}/ping`, {
      method: 'POST'
    }));
  },

  // Alerts
  async getAlerts(limit = 50, acknowledged = null) {
    let url = `${API_BASE}/alerts?limit=${limit}`;
    if (acknowledged !== null) url += `&acknowledged=${acknowledged}`;
    return handleResponse(await fetch(url));
  },

  async acknowledgeAlert(alertId) {
    return handleResponse(await fetch(`${API_BASE}/alerts/${alertId}/ack`, {
      method: 'POST'
    }));
  },

  async clearAlerts() {
    return handleResponse(await fetch(`${API_BASE}/alerts/clear`, {
      method: 'POST'
    }));
  },

  async triggerTestAlert() {
    return handleResponse(await fetch(`${API_BASE}/alerts/test`, {
      method: 'POST'
    }));
  },

  // Settings
  async getSettings() {
    return handleResponse(await fetch(`${API_BASE}/settings`));
  },

  async updateSettings(settings) {
    return handleResponse(await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    }));
  },

  // Data Seeding & Export
  async seedBenchmarkData(hours = 48) {
    return handleResponse(await fetch(`${API_BASE}/data/seed?hours=${hours}`, {
      method: 'POST'
    }));
  },

  getExportUrl(format = 'json') {
    return `${API_BASE}/data/export?format=${format}`;
  }
};

