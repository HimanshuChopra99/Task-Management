import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { RiAddLine, RiFolderLine, RiTeamLine, RiTaskLine, RiCalendarLine, RiCloseLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/Badge';

const Projects = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', deadline: '', members: [] });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch { toast.error('Failed to load projects'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchProjects();
    if (isAdmin) {
      api.get('/users').then(({ data }) => setUsers(data)).catch(() => {});
    }
  }, [isAdmin]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Project name is required';
    if (form.deadline && new Date(form.deadline) <= new Date()) e.deadline = 'Deadline must be a future date';
    return e;
  };

  const handleCreate = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await api.post('/projects', {
        name: form.name,
        description: form.description,
        deadline: form.deadline || undefined,
        members: form.members,
      });
      toast.success('Project created!');
      setShowModal(false);
      setForm({ name: '', description: '', deadline: '', members: [] });
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally { setSaving(false); }
  };

  const toggleMember = (id) => {
    setForm((f) => ({
      ...f,
      members: f.members.includes(id) ? f.members.filter((m) => m !== id) : [...f.members, id],
    }));
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

  if (loading) return <Spinner fullPage />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''} total</p>
        </div>
        {isAdmin && (
          <button id="new-project-btn" className="btn btn-primary" onClick={() => setShowModal(true)}>
            <RiAddLine /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <RiFolderLine />
          <h3>No projects yet</h3>
          <p>{isAdmin ? 'Create your first project to get started.' : 'You are not a member of any project yet.'}</p>
        </div>
      ) : (
        <div className="grid-3">
          {projects.map((p) => (
            <div key={p._id} className="project-card" onClick={() => navigate(`/projects/${p._id}`)}>
              <div className="project-card-header">
                <h3 className="project-card-title">{p.name}</h3>
                <StatusBadge status={p.status} />
              </div>
              {p.description && <p className="project-card-desc">{p.description}</p>}
              <div className="project-card-meta">
                <span><RiTeamLine /> {p.members?.length || 0} members</span>
                <span><RiTaskLine /> {p.taskCount || 0} tasks</span>
                {p.deadline && <span style={{ color: new Date(p.deadline) < new Date() ? 'var(--danger)' : 'var(--text-muted)' }}>
                  <RiCalendarLine /> {formatDate(p.deadline)}
                </span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="member-avatars">
                  {p.members?.slice(0, 4).map((m) => (
                    <div key={m._id} className="member-avatar-sm" title={m.name}>
                      {m.avatar ? <img src={m.avatar} alt={m.name} /> : m.name[0].toUpperCase()}
                    </div>
                  ))}
                  {p.members?.length > 4 && (
                    <div className="member-avatar-sm" style={{ background: 'var(--surface)' }}>
                      +{p.members.length - 4}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  by {p.owner?.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>New Project</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><RiCloseLine /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Project Name *</label>
                <input
                  id="project-name-input"
                  placeholder="e.g. Website Redesign"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows={3}
                  placeholder="What is this project about?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-group">
                <label>Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
                {errors.deadline && <p className="form-error">{errors.deadline}</p>}
              </div>
              {users.length > 0 && (
                <div className="form-group">
                  <label>Add Members</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    {users.map((u) => (
                      <button
                        type="button"
                        key={u._id}
                        onClick={() => toggleMember(u._id)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 20,
                          border: `1px solid ${form.members.includes(u._id) ? 'var(--primary)' : 'var(--border)'}`,
                          background: form.members.includes(u._id) ? 'rgba(79,142,247,0.15)' : 'transparent',
                          color: form.members.includes(u._id) ? 'var(--primary)' : 'var(--text-muted)',
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {u.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><Spinner size="sm" /> Creating…</> : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
