import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { DataTable, StatusBadge, Pagination, SearchBar, PageHeader, ConfirmDialog } from '../../components/UI';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Eye } from 'lucide-react';
import { format } from 'date-fns';

export default function TemplateListPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['templates', page, q, category],
    queryFn: () => api.get('/templates', { params: { page, limit: 10, q, category } }).then(r => r.data),
    keepPreviousData: true,
  });

  const { data: catData } = useQuery({
    queryKey: ['template-categories'],
    queryFn: () => api.get('/templates/categories').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/templates/${id}`),
    onSuccess: () => {
      toast.success('Template deleted');
      qc.invalidateQueries(['templates']);
      setDeleteId(null);
    },
    onError: () => toast.error('Failed to delete template'),
  });

  const columns = [
    { key: 'name', label: 'Name', render: (row) => <strong>{row.name}</strong> },
    { key: 'subject', label: 'Subject', render: (row) => <span className="text-muted text-sm">{row.subject}</span> },
    { key: 'category', label: 'Category', render: (row) => <span className="badge badge-default">{row.category}</span> },
    { key: 'type', label: 'Type', render: (row) => <StatusBadge status={row.type} /> },
    { key: 'updated_at', label: 'Last Updated', render: (row) => <span className="text-sm text-muted">{format(new Date(row.updated_at), 'MMM d, yyyy')}</span> },
    {
      key: 'actions', label: 'Actions', style: { width: '120px' },
      render: (row) => (
        <div className="flex gap-1">
          <button className="btn btn-ghost btn-icon" title="Preview" onClick={() => navigate(`/templates/${row.id}/preview`)}><Eye size={15} /></button>
          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => navigate(`/templates/${row.id}/edit`)}><Edit2 size={15} /></button>
          <button className="btn btn-ghost btn-icon btn-danger-hover" title="Delete" onClick={() => setDeleteId(row.id)}><Trash2 size={15} /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-fade-in">
      <PageHeader
        title="Email Templates"
        subtitle="Create and manage reusable email templates"
        action={
          <button id="create-template-btn" className="btn btn-primary" onClick={() => navigate('/templates/new')}>
            <Plus size={16} /> New Template
          </button>
        }
      />

      <div className="card">
        <div className="card-toolbar">
          <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search templates..." />
          <select className="form-input form-select" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} style={{ width: '180px' }}>
            <option value="">All Categories</option>
            {catData?.data?.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <DataTable columns={columns} data={data?.data} loading={isLoading} emptyMessage="No templates found" />
        <Pagination page={page} pages={data?.pagination?.pages || 1} total={data?.pagination?.total || 0} limit={10} onPage={setPage} />
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteMutation.mutate(deleteId)}
        loading={deleteMutation.isPending}
        title="Delete Template"
        message="Are you sure you want to delete this template? This action cannot be undone."
      />
    </div>
  );
}
