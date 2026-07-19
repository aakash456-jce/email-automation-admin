import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FileText, Users, Activity, Zap, Mail, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.get('/monitor/health').then(r => r.data),
    refetchInterval: 30000,
  });

  const modules = [
    { to: '/templates', label: 'Templates', icon: FileText, desc: 'Manage email templates', color: '#6366f1' },
    { to: '/users', label: 'Users', icon: Users, desc: 'User accounts & roles', color: '#06b6d4' },
    { to: '/logs', label: 'Logs', icon: Activity, desc: 'Activity & error logs', color: '#10b981' },
    { to: '/monitoring', label: 'Monitoring', icon: Zap, desc: 'System health status', color: '#f59e0b' },
    { to: '/config', label: 'Config', icon: Settings, desc: 'System configuration', color: '#ec4899' },
  ];

  const overallStatus = health?.data?.overall || 'unknown';

  return (
    <div className="page-fade-in">
      {/* Welcome Header */}
      <div className="dashboard-welcome">
        <div className="dashboard-welcome-text">
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's your Email Automation System overview</p>
        </div>
        <div className={`status-pill ${overallStatus === 'healthy' ? 'status-pill-green' : 'status-pill-red'}`}>
          <span className="status-dot" />
          {overallStatus === 'healthy' ? 'All Systems Operational' : 'Degraded Performance'}
        </div>
      </div>

      {/* Quick Stats from Health */}
      {health?.data?.system && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">CPU Usage</div>
            <div className="stat-value">{health.data.system.cpu.usagePct}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Memory Usage</div>
            <div className="stat-value">{health.data.system.memory.usagePct.toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Node Version</div>
            <div className="stat-value" style={{ fontSize: '1.1rem' }}>{health.data.system.nodeVersion}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Platform</div>
            <div className="stat-value" style={{ fontSize: '1.1rem', textTransform: 'capitalize' }}>{health.data.system.platform}</div>
          </div>
        </div>
      )}

      {/* Module Cards */}
      <div className="dashboard-section-title">Quick Access</div>
      <div className="module-grid">
        {modules.map(({ to, label, icon: Icon, desc, color }) => (
          <Link key={to} to={to} className="module-card" style={{ '--accent': color }}>
            <div className="module-card-icon" style={{ background: color + '22', color }}>
              <Icon size={24} />
            </div>
            <div className="module-card-body">
              <div className="module-card-title">{label}</div>
              <div className="module-card-desc">{desc}</div>
            </div>
            <div className="module-card-arrow" style={{ color }}>→</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
