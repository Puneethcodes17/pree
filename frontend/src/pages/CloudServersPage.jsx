import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import {
  Server,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  MapPin,
  Activity,
  ShieldCheck,
  CheckCircle2,
  X,
  Globe
} from 'lucide-react';

export default function CloudServersPage() {
  const { cloudServers, refreshServers, pingServer, showNotification } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pingingId, setPingingId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    provider: 'AWS',
    region: 'us-east-1',
    endpoint_url: '',
    location: ''
  });

  const handlePing = async (id) => {
    setPingingId(id);
    await pingServer(id);
    setPingingId(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to remove this cloud server endpoint?")) return;
    try {
      await api.deleteServer(id);
      await refreshServers();
      showNotification("Server endpoint deleted.", "info");
    } catch (err) {
      showNotification(`Failed to delete server: ${err.message}`, "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.endpoint_url) {
      showNotification("Please provide both a server name and a valid URL endpoint.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.addServer(formData);
      await refreshServers();
      showNotification("New cloud server endpoint registered.", "success");
      setIsModalOpen(false);
      setFormData({
        name: '',
        provider: 'AWS',
        region: 'us-east-1',
        endpoint_url: '',
        location: ''
      });
    } catch (err) {
      showNotification(`Error adding server: ${err.message}`, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Cloud Server Monitoring
            </h1>
            <Badge variant="info" size="md">Multi-Region Endpoints</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Global cloud infrastructure response times, availability ratings, and endpoint health diagnostics.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold shadow-lg shadow-cyan-950/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Cloud Endpoint</span>
        </button>
      </div>

      {/* Cloud Servers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cloudServers.map((srv) => (
          <div
            key={srv.id}
            className="glass-panel rounded-2xl p-6 border border-slate-800/80 hover:border-cyan-500/30 transition-all space-y-4 relative group"
          >
            {/* Top row */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">{srv.name}</h3>
                  <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-semibold">
                      {srv.provider}
                    </span>
                    <span>{srv.region}</span>
                  </div>
                </div>
              </div>

              <Badge variant={srv.status} size="sm">
                {srv.status}
              </Badge>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800/60 font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Response Time</span>
                <span className="text-base font-bold text-cyan-300">
                  {srv.last_latency_ms} ms
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Availability</span>
                <span className="text-base font-bold text-emerald-400">
                  {srv.availability_pct}%
                </span>
              </div>
            </div>

            {/* Endpoint & Location info */}
            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-1.5 text-[11px]">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{srv.location || 'Global Anycast'}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate max-w-[240px]">{srv.endpoint_url}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <button
                onClick={() => handlePing(srv.id)}
                disabled={pingingId === srv.id}
                className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${pingingId === srv.id ? 'animate-spin' : ''}`} />
                <span>{pingingId === srv.id ? 'Pinging...' : 'Ping Endpoint'}</span>
              </button>

              <button
                onClick={() => handleDelete(srv.id)}
                className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Delete Server Endpoint"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Server Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="glass-card-glow w-full max-w-lg rounded-2xl p-6 border border-slate-700 space-y-5 bg-[#090e1c] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-slate-100">Add Monitored Cloud Endpoint</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-300 font-medium">Server / Service Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS Tokyo DynamoDB Cluster"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 focus:outline-none focus:border-cyan-500 font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-300 font-medium">Provider</label>
                  <select
                    value={formData.provider}
                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono"
                  >
                    <option value="AWS">AWS</option>
                    <option value="GCP">Google Cloud</option>
                    <option value="Azure">Microsoft Azure</option>
                    <option value="Cloudflare">Cloudflare</option>
                    <option value="Custom">Custom Provider</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-medium">Region Identifier</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ap-northeast-1"
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-medium">Test Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://dynamodb.ap-northeast-1.amazonaws.com"
                  value={formData.endpoint_url}
                  onChange={(e) => setFormData({ ...formData, endpoint_url: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 font-medium">Geographic Location</label>
                <input
                  type="text"
                  placeholder="e.g. Asia Pacific (Tokyo, Japan)"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Add Endpoint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

