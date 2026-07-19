import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { PageHeader, FormInput, Card } from '../../components/UI';
import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { Save, Send, Eye, EyeOff } from 'lucide-react';

function ConfigSection({ title, group, fields }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({});
  const [revealed, setRevealed] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['config', group],
    queryFn: () => api.get(`/config/${group}`).then(r => r.data),
  });

  useEffect(() => {
    if (data?.config) setForm(data.config);
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload) => api.put(`/config/${group}`, payload),
    onSuccess: () => { toast.success(`${title} saved!`); qc.invalidateQueries(['config', group]); },
    onError: () => toast.error('Save failed'),
  });

  const testMutation = useMutation({
    mutationFn: () => api.post('/config/smtp/test'),
    onSuccess: (res) => toast.success(res.data.message),
    onError: (err) => toast.error(err.response?.data?.message || 'SMTP test failed'),
  });

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));
  const toggleReveal = (key) => setRevealed(r => ({ ...r, [key]: !r[key] }));

  if (isLoading) return <div className="loading-text">Loading {title}...</div>;

  return (
    <Card className="config-section mb-4">
      <div className="config-section-header">
        <h3 className="config-section-title">{title}</h3>
        <div className="flex gap-2">
          {group === 'smtp' && (
            <button className="btn btn-ghost btn-sm" onClick={() => testMutation.mutate()} disabled={testMutation.isPending}>
              <Send size={14} /> {testMutation.isPending ? 'Sending...' : 'Test Email'}
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => mutation.mutate(form)} disabled={mutation.isPending}>
            <Save size={14} /> {mutation.isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
      <div className="config-fields">
        {fields.map(({ key, label, type = 'text', secret, options }) => {
          const isSecret = secret && !revealed[key];
          const fieldValue = form[key] || '';
          const displayValue = fieldValue === '••••••••' ? '' : fieldValue;

          if (options) return (
            <div key={key} className="form-group">
              <label className="form-label">{label}</label>
              <select className="form-input form-select" value={displayValue} onChange={set(key)}>
                {options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          );

          if (type === 'toggle') return (
            <div key={key} className="form-group">
              <label className="form-label">{label}</label>
              <div className="toggle-group">
                <button className={`toggle-btn ${displayValue === 'true' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, [key]: 'true' }))}>Yes</button>
                <button className={`toggle-btn ${displayValue === 'false' ? 'active' : ''}`} onClick={() => setForm(f => ({ ...f, [key]: 'false' }))}>No</button>
              </div>
            </div>
          );

          return (
            <div key={key} className="form-group">
              <label className="form-label">{label}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={secret && !revealed[key] ? 'password' : type}
                  className="form-input"
                  value={displayValue}
                  onChange={set(key)}
                  placeholder={secret ? '(stored securely)' : ''}
                  style={secret ? { paddingRight: '40px' } : {}}
                />
                {secret && (
                  <button type="button" className="input-icon-right" onClick={() => toggleReveal(key)}>
                    {revealed[key] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

const CONFIG_SECTIONS = [
  {
    title: '📧 SMTP Configuration',
    group: 'smtp',
    fields: [
      { key: 'host', label: 'SMTP Host' },
      { key: 'port', label: 'Port', type: 'number' },
      { key: 'user', label: 'Username / Email' },
      { key: 'password', label: 'Password', secret: true },
      { key: 'secure', label: 'Use TLS/SSL', type: 'toggle' },
      { key: 'from_name', label: 'From Name' },
      { key: 'from_email', label: 'From Email', type: 'email' },
    ],
  },
  {
    title: '⏰ Scheduler Settings',
    group: 'scheduler',
    fields: [
      { key: 'timezone', label: 'Timezone', options: ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'] },
      { key: 'daily_digest_cron', label: 'Daily Digest Cron' },
      { key: 'cleanup_cron', label: 'Cleanup Job Cron' },
    ],
  },
  {
    title: '🔑 API Configuration',
    group: 'api',
    fields: [
      { key: 'api_key', label: 'API Key', secret: true },
      { key: 'rate_limit', label: 'Rate Limit (requests)', type: 'number' },
      { key: 'rate_limit_window', label: 'Rate Limit Window (minutes)', type: 'number' },
    ],
  },
  {
    title: '🔔 Notification Settings',
    group: 'notifications',
    fields: [
      { key: 'alert_email', label: 'Alert Email', type: 'email' },
      { key: 'notify_on_error', label: 'Notify on Error', type: 'toggle' },
      { key: 'notify_on_workflow_fail', label: 'Notify on Workflow Fail', type: 'toggle' },
    ],
  },
];

export default function SystemConfigPage() {
  return (
    <div className="page-fade-in">
      <PageHeader title="System Configuration" subtitle="Manage SMTP, scheduler, API keys, and notification settings" />
      {CONFIG_SECTIONS.map(section => (
        <ConfigSection key={section.group} {...section} />
      ))}
    </div>
  );
}
