import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import api from '../../services/api';
import { PageHeader, FormInput, FormSelect, Modal } from '../../components/UI';
import toast from 'react-hot-toast';
import { Save, Eye, Code, ArrowLeft } from 'lucide-react';

const CATEGORIES = ['General', 'Onboarding', 'Security', 'Newsletter', 'Transactional', 'Marketing', 'Notification'];

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'image'],
    ['clean'],
  ],
};

export default function TemplateEditorPage() {
  const { id } = useParams();
  const isEdit = !!id && id !== 'new';
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [form, setForm] = useState({ name: '', subject: '', body: '', category: 'General', type: 'rich', tags: '' });
  const [htmlMode, setHtmlMode] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errors, setErrors] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['template', id],
    queryFn: () => api.get(`/templates/${id}`).then(r => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (data?.data) {
      const t = data.data;
      setForm({ name: t.name, subject: t.subject, body: t.body, category: t.category, type: t.type, tags: (t.tags || []).join(', ') });
      setHtmlMode(t.type === 'html');
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => isEdit
      ? api.put(`/templates/${id}`, payload)
      : api.post('/templates', payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Template updated!' : 'Template created!');
      qc.invalidateQueries(['templates']);
      navigate('/templates');
    },
    onError: (err) => {
      const errs = err.response?.data?.errors || [];
      const map = {};
      errs.forEach(e => { map[e.field] = e.msg; });
      setErrors(map);
      toast.error(err.response?.data?.message || 'Save failed');
    },
  });

  const handleSave = () => {
    const payload = {
      ...form,
      type: htmlMode ? 'html' : 'rich',
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    };
    saveMutation.mutate(payload);
  };

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: typeof e === 'string' ? e : e.target.value }));

  if (isEdit && isLoading) return <div className="page-loading">Loading template...</div>;

  return (
    <div className="page-fade-in">
      <PageHeader
        title={isEdit ? 'Edit Template' : 'New Template'}
        subtitle={isEdit ? `Editing: ${form.name}` : 'Create a new email template'}
        action={
          <div className="flex gap-2">
            <button className="btn btn-ghost" onClick={() => navigate('/templates')}><ArrowLeft size={16} /> Back</button>
            <button className="btn btn-ghost" onClick={() => setPreviewOpen(true)}><Eye size={16} /> Preview</button>
            <button id="save-template-btn" className="btn btn-primary" onClick={handleSave} disabled={saveMutation.isPending}>
              <Save size={16} /> {saveMutation.isPending ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        }
      />

      <div className="editor-layout">
        {/* Left: Form */}
        <div className="editor-sidebar card">
          <FormInput label="Template Name" value={form.name} onChange={set('name')} placeholder="e.g. Welcome Email" error={errors.name} />
          <FormInput label="Email Subject" value={form.subject} onChange={set('subject')} placeholder="e.g. Welcome to {{company}}!" error={errors.subject} />
          <FormSelect label="Category" value={form.category} onChange={set('category')}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </FormSelect>
          <FormInput label="Tags (comma-separated)" value={form.tags} onChange={set('tags')} placeholder="welcome, onboarding" />
          <div className="form-group">
            <label className="form-label">Editor Mode</label>
            <div className="toggle-group">
              <button className={`toggle-btn ${!htmlMode ? 'active' : ''}`} onClick={() => setHtmlMode(false)}>Rich Text</button>
              <button className={`toggle-btn ${htmlMode ? 'active' : ''}`} onClick={() => setHtmlMode(true)}><Code size={14} /> HTML</button>
            </div>
          </div>
        </div>

        {/* Right: Editor */}
        <div className="editor-main card">
          <div className="editor-label">{htmlMode ? 'HTML Editor' : 'Rich Text Editor'}</div>
          {htmlMode ? (
            <textarea
              id="html-editor"
              className="form-input html-editor"
              value={form.body}
              onChange={set('body')}
              placeholder="<h1>Hello {{name}}</h1>"
            />
          ) : (
            <div className="quill-wrapper">
              <ReactQuill
                theme="snow"
                value={form.body}
                onChange={set('body')}
                modules={quillModules}
                placeholder="Write your email content here..."
              />
            </div>
          )}
          {errors.body && <span className="form-error">{errors.body}</span>}
        </div>
      </div>

      {/* Preview Modal */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Preview: ${form.name || 'Untitled'}`} width="720px">
        <div className="preview-meta">
          <div><span className="text-muted">Subject: </span><strong>{form.subject}</strong></div>
          <div><span className="text-muted">Category: </span><span className="badge badge-default">{form.category}</span></div>
        </div>
        <div className="preview-frame-wrap">
          <iframe
            title="template-preview"
            srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:sans-serif;padding:24px;margin:0;background:#fff;color:#111}</style></head><body>${form.body}</body></html>`}
            className="preview-frame"
            sandbox="allow-same-origin"
          />
        </div>
      </Modal>
    </div>
  );
}
