import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { PageHeader, StatusBadge } from '../../components/UI';
import { Server, Database, Mail, Zap, HardDrive, Cpu, RefreshCw } from 'lucide-react';

const ICONS = {
  'Server': Server,
  'Database (Supabase)': Database,
  'Memory': HardDrive,
  'API Server': Zap,
  'Email Queue': Mail,
  'Background Services': Cpu,
};

export default function MonitoringPage() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.get('/monitor/health').then(r => r.data),
    refetchInterval: 15000,
  });

  const services = data?.services || [];
  const system = data?.system || {};

  return (
    <div className="page-fade-in">
      <PageHeader
        title="System Monitoring"
        subtitle="Real-time system health and performance metrics"
        action={
          <button className="btn btn-ghost" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw size={16} className={isFetching ? 'spin' : ''} /> Refresh
          </button>
        }
      />

      {/* Overall Status */}
      <div className={`overall-status-bar ${data?.overall === 'healthy' ? 'healthy' : 'degraded'}`}>
        <span className="status-dot-lg" />
        <span className="overall-status-text">
          {data?.overall === 'healthy' ? 'All Systems Operational' : 'System Degraded — Check Services Below'}
        </span>
        {data?.timestamp && (
          <span className="overall-status-time">Last check: {new Date(data.timestamp).toLocaleTimeString()}</span>
        )}
      </div>

      {/* Service Cards */}
      {isLoading ? (
        <div className="monitor-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="monitor-card card skeleton-card"><div className="skeleton" style={{ height: '80px' }} /></div>
          ))}
        </div>
      ) : (
        <div className="monitor-grid">
          {services.map((svc) => {
            const Icon = ICONS[svc.name] || Server;
            return (
              <div key={svc.name} className={`monitor-card card ${svc.status === 'down' ? 'monitor-card-down' : svc.status === 'warning' ? 'monitor-card-warn' : ''}`}>
                <div className="monitor-card-header">
                  <div className="monitor-card-icon">
                    <Icon size={20} />
                  </div>
                  <StatusBadge status={svc.status} />
                </div>
                <div className="monitor-card-name">{svc.name}</div>
                <div className="monitor-card-value">{svc.value}</div>
                <div className="monitor-card-detail">{svc.detail}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* System Details */}
      {system.platform && (
        <>
          <h3 className="section-title mt-6">System Details</h3>
          <div className="system-details card">
            <div className="system-detail-grid">
              <div className="system-detail">
                <span className="system-detail-label">Platform</span>
                <span className="system-detail-value">{system.platform} ({system.arch})</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">Node.js</span>
                <span className="system-detail-value">{system.nodeVersion}</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">CPU Cores</span>
                <span className="system-detail-value">{system.cpu?.cores}</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">CPU Load</span>
                <span className="system-detail-value">{system.cpu?.usagePct}%</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">Total Memory</span>
                <span className="system-detail-value">{(system.memory?.total / 1024 / 1024 / 1024).toFixed(1)} GB</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">Memory Used</span>
                <span className="system-detail-value">{system.memory?.usagePct}%</span>
              </div>
              <div className="system-detail">
                <span className="system-detail-label">Uptime</span>
                <span className="system-detail-value">{Math.floor(system.uptime / 3600)}h {Math.floor((system.uptime % 3600) / 60)}m</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
