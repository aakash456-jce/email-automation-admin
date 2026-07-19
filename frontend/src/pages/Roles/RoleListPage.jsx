import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { PageHeader, Modal, FormInput, ConfirmDialog } from '../../components/UI';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Shield } from 'lucide-react';

const ALL_PERMISSIONS = [
  { id: 'templates:read', label: 'View Templates' },
  { id: 'templates:write', label: 'Edit Templates' },
  { id: 'templates:delete', label: 'Delete Templates' },
  { id: 'users:read', label: 'View Users' },
  { id: 'users:write', label: 'Edit Users' },
  { id: 'users:delete', label: 'Delete Users' },
  { id: 'logs:read', label: 'View Logs' },
  { id: 'config:read', label: 'View Config' },
  { id: 'config:write', label: 'Edit Config' },
  { id: 'monitoring:read', label: 'View Monitoring' },
];

function RoleModal({ open, onClose, role }) {
  const qc = useQueryClient();
  const isEdit = !!role;
  const [name, setName] = useState(role?.name || '');
  const [perms, setPerms] = useState(role?.permissions || []);

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/roles/${role.id}`, data) : api.post('/roles', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Role updated!' : 'Role created!');
      qc.invalidateQueries(['roles']);
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Save failed'),
  });

  const togglePerm = (p) => setPerms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit Role: ${role.name}` : 'Create Role'}>
      <FormInput label="Role Name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Editor" />
      <div className="form-group">
        <label className="form-label">Permissions</label>
        <div className="permissions-grid">
          {ALL_PERMISSIONS.map(p => (
            <label key={p.id} className={`perm-checkbox ${perms.includes(p.id) ? 'active' : ''}`}>
              <input type="checkbox" checked={perms.includes(p.id)} onChange={() => togglePerm(p.id)} />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => mutation.mutate({ name, permissions: perms })} disabled={mutation.isPending || !name}>
          {mutation.isPending ? 'Saving...' : isEdit ? 'Update Role' : 'Create Role'}
        </button>
      </div>
    </Modal>
  );
}

export default function RoleListPage() {
  const [modalRole, setModalRole] = useState(undefined);
  const [deleteId, setDeleteId] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/roles').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/roles/${id}`),
    onSuccess: () => { toast.success('Role deleted'); qc.invalidateQueries(['roles']); setDeleteId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  return (
    <div className="page-fade-in">
      <PageHeader
        title="Roles & Permissions"
        subtitle="Define what each role can access"
        action={<button id="create-role-btn" className="btn btn-primary" onClick={() => setModalRole(null)}><Plus size={16} /> New Role</button>}
      />

      {isLoading ? <div className="loading-text">Loading roles...</div> : (
        <div className="roles-grid">
          {data?.data?.map(role => (
            <div key={role.id} className="role-card card">
              <div className="role-card-header">
                <div className="role-icon"><Shield size={20} /></div>
                <div>
                  <div className="role-name">{role.name}</div>
                  <div className="text-muted text-sm">{role.permissions?.length || 0} permissions</div>
                </div>
                <div className="flex gap-1 ml-auto">
                  <button className="btn btn-ghost btn-icon" onClick={() => setModalRole(role)}><Edit2 size={15} /></button>
                  <button className="btn btn-ghost btn-icon btn-danger-hover" onClick={() => setDeleteId(role.id)}><Trash2 size={15} /></button>
                </div>
              </div>
              <div className="role-perms">
                {(role.permissions || []).map(p => (
                  <span key={p} className="badge badge-purple text-xs">{p}</span>
                ))}
                {!role.permissions?.length && <span className="text-muted text-sm">No permissions assigned</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalRole !== undefined && (
        <RoleModal open={true} onClose={() => setModalRole(undefined)} role={modalRole} />
      )}
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteMutation.mutate(deleteId)}
        loading={deleteMutation.isPending} title="Delete Role" message="This will remove the role. Users assigned to it will lose their role." />
    </div>
  );
}
