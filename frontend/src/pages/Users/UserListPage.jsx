import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { DataTable, StatusBadge, Pagination, SearchBar, PageHeader, Modal, FormInput, FormSelect, ConfirmDialog } from '../../components/UI';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { format } from 'date-fns';

function UserFormModal({ open, onClose, user, roles }) {
  const qc = useQueryClient();
  const isEdit = !!user;
  const [form, setForm] = useState(user
    ? { name: user.name, email: user.email, role_id: user.roles?.id || '', password: '' }
    : { name: '', email: '', password: '', role_id: '' }
  );
  const [errors, setErrors] = useState({});

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/users/${user.id}`, data) : api.post('/users', data),
    onSuccess: () => {
      toast.success(isEdit ? 'User updated!' : 'User created!');
      qc.invalidateQueries(['users']);
      onClose();
    },
    onError: (err) => {
      const errs = err.response?.data?.errors || [];
      const map = {};
      errs.forEach(e => { map[e.field] = e.msg; });
      setErrors(map);
      const message = err.response?.data?.message || err.response?.data?.detail || 'Save failed';
      toast.error(message);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (isEdit && !payload.password) delete payload.password;
    mutation.mutate(payload);
  };

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit User' : 'Create User'}>
      <form onSubmit={handleSubmit}>
        <FormInput label="Full Name" value={form.name} onChange={set('name')} placeholder="John Doe" error={errors.name} />
        <FormInput label="Email" type="email" value={form.email} onChange={set('email')} placeholder="john@example.com" error={errors.email} disabled={isEdit} />
        <FormInput label={isEdit ? 'New Password (leave blank to keep)' : 'Password'} type="password" value={form.password} onChange={set('password')} placeholder="Min. 8 characters" error={errors.password} />
        <FormSelect label="Role" value={form.role_id} onChange={set('role_id')} error={errors.role_id}>
          <option value="">Select role...</option>
          {roles?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </FormSelect>
        <div className="flex gap-2 justify-end mt-4">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : isEdit ? 'Update User' : 'Create User'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function UserListPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [modalUser, setModalUser] = useState(undefined); // undefined=closed, null=create, obj=edit
  const [deleteId, setDeleteId] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, q],
    queryFn: () => api.get('/users', { params: { page, limit: 10, q } }).then(r => r.data),
    keepPreviousData: true,
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/roles').then(r => r.data),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }) => api.patch(`/users/${id}/status`, { is_active }),
    onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries(['users']); },
    onError: () => toast.error('Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => { toast.success('User deleted'); qc.invalidateQueries(['users']); setDeleteId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  const columns = [
    { key: 'name', label: 'Name', render: (row) => (
      <div className="user-cell">
        <div className="user-avatar-sm">{row.name[0].toUpperCase()}</div>
        <div>
          <div className="fw-600">{row.name}</div>
          <div className="text-muted text-sm">{row.email}</div>
        </div>
      </div>
    )},
    { key: 'role', label: 'Role', render: (row) => <span className="badge badge-info">{row.roles?.name || '—'}</span> },
    { key: 'is_active', label: 'Status', render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} /> },
    { key: 'last_login', label: 'Last Login', render: (row) => <span className="text-sm text-muted">{row.last_login ? format(new Date(row.last_login), 'MMM d, yyyy HH:mm') : 'Never'}</span> },
    { key: 'created_at', label: 'Created', render: (row) => <span className="text-sm text-muted">{format(new Date(row.created_at), 'MMM d, yyyy')}</span> },
    {
      key: 'actions', label: 'Actions', style: { width: '130px' },
      render: (row) => (
        <div className="flex gap-1">
          <button className="btn btn-ghost btn-icon" title={row.is_active ? 'Deactivate' : 'Activate'}
            onClick={() => toggleMutation.mutate({ id: row.id, is_active: !row.is_active })}>
            {row.is_active ? <ToggleRight size={16} style={{ color: 'var(--success)' }} /> : <ToggleLeft size={16} />}
          </button>
          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => setModalUser(row)}><Edit2 size={15} /></button>
          <button className="btn btn-ghost btn-icon btn-danger-hover" title="Delete" onClick={() => setDeleteId(row.id)}><Trash2 size={15} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-fade-in">
      <PageHeader
        title="User Management"
        subtitle="Manage user accounts and access"
        action={<button id="create-user-btn" className="btn btn-primary" onClick={() => setModalUser(null)}><Plus size={16} /> New User</button>}
      />
      <div className="card">
        <div className="card-toolbar">
          <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search users..." />
        </div>
        <DataTable columns={columns} data={data?.data} loading={isLoading} emptyMessage="No users found" />
        <Pagination page={page} pages={data?.pagination?.pages || 1} total={data?.pagination?.total || 0} limit={10} onPage={setPage} />
      </div>

      {modalUser !== undefined && (
        <UserFormModal open={true} onClose={() => setModalUser(undefined)} user={modalUser} roles={rolesData?.data} />
      )}
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteMutation.mutate(deleteId)}
        loading={deleteMutation.isPending} title="Delete User" message="Are you sure you want to permanently delete this user?" />
    </div>
  );
}
