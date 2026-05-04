import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  RiEditLine, RiDeleteBinLine, RiCloseLine, RiFilterLine,
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const Tasks = () => {
  const { isAdmin, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ project: '', status: '', priority: '', assignedTo: '' });

  const [editTask, setEditTask] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const buildQuery = (f) => {
    const params = new URLSearchParams();
    if (f.project) params.set('project', f.project);
    if (f.status) params.set('status', f.status);
    if (f.priority) params.set('priority', f.priority);
    if (f.assignedTo) params.set('assignedTo', f.assignedTo);
    return params.toString();
  };

  const fetchTasks = async (f = filters) => {
    try {
      const { data } = await api.get(`/tasks?${buildQuery(f)}`);
      setTasks(data);
    } catch { toast.error('Failed to load tasks'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchTasks();
    api.get('/projects').then(({ data }) => setProjects(data)).catch(() => {});
    if (isAdmin) api.get('/users').then(({ data }) => setUsers(data)).catch(() => {});
  }, []);

  const handleFilterChange = (key, val) => {
    const next = { ...filters, [key]: val };
    setFilters(next);
    fetchTasks(next);
  };

  const openEdit = (task) => {
    setEditTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assignedTo: task.assignedTo?._id || '',
    });
  };

  const handleUpdate = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/tasks/${editTask._id}`, editForm);
      setTasks((prev) => prev.map((t) => t._id === data._id ? data : t));
      toast.success('Task updated!');
      setEditTask(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      toast.success('Task deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const canEdit = (task) => isAdmin || task.createdBy?._id === user?._id || task.assignedTo?._id === user?._id;
  const canDelete = (task) => isAdmin || task.createdBy?._id === user?._id;

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const isOverdue = (task) => task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  // project members for the edit modal
  const editProjectMembers = projects.find((p) => p._id === editTask?.project?._id)?.members || [];

  if (loading) return <Spinner fullPage />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="filters-bar">
        <select value={filters.project} onChange={(e) => handleFilterChange('project', e.target.value)}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          <option value="todo">Todo</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select value={filters.priority} onChange={(e) => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        {isAdmin && (
          <select value={filters.assignedTo} onChange={(e) => handleFilterChange('assignedTo', e.target.value)}>
            <option value="">All Assignees</option>
            {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        )}
        {Object.values(filters).some(Boolean) && (
          <button className="btn btn-secondary btn-sm" onClick={() => { setFilters({ project: '', status: '', priority: '', assignedTo: '' }); fetchTasks({ project: '', status: '', priority: '', assignedTo: '' }); }}>
            <RiCloseLine /> Clear
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <RiFilterLine />
          <h3>No tasks found</h3>
          <p>Try adjusting your filters or create a new task from a project.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task._id}>
                  <td style={{ maxWidth: 240 }}>
                    <p style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</p>
                  </td>
                  <td>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{task.project?.name || '—'}</span>
                  </td>
                  <td>
                    {task.assignedTo ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(135deg,#4f8ef7,#00d4ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                          {task.assignedTo.name[0].toUpperCase()}
                        </div>
                        <span style={{ fontSize: '0.88rem' }}>{task.assignedTo.name}</span>
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Unassigned</span>}
                  </td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td><StatusBadge status={task.status} /></td>
                  <td>
                    <span style={{ fontSize: '0.85rem', color: isOverdue(task) ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {fmt(task.dueDate)}
                    </span>
                  </td>
                  <td>
                    <div className="td-actions">
                      {canEdit(task) && (
                        <button className="btn-icon" onClick={() => openEdit(task)} title="Edit">
                          <RiEditLine />
                        </button>
                      )}
                      {canDelete(task) && (
                        <button className="btn-icon" onClick={() => handleDelete(task._id)} title="Delete" style={{ color: 'var(--danger)' }}>
                          <RiDeleteBinLine />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editTask && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditTask(null)}>
          <div className="modal">
            <div className="modal-header">
              <h3>Edit Task</h3>
              <button className="modal-close" onClick={() => setEditTask(null)}><RiCloseLine /></button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label>Title</label>
                <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              {(isAdmin || editTask.createdBy?._id === user?._id) && (
                <>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} style={{ resize: 'vertical' }} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Priority</label>
                      <select value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Due Date</label>
                      <input type="date" value={editForm.dueDate} onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Assignee</label>
                    <select value={editForm.assignedTo} onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}>
                      <option value="">Unassigned</option>
                      {(isAdmin ? users : editProjectMembers).map((u) => (
                        <option key={u._id} value={u._id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="todo">Todo</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><Spinner size="sm" /> Saving…</> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
