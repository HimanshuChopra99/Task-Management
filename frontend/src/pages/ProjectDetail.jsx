import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  DndContext, PointerSensor, useSensor, useSensors, DragOverlay, closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  RiAddLine, RiCloseLine, RiCalendarLine, RiArrowLeftLine, RiUserLine, RiDeleteBinLine
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const COLUMNS = [
  { id: 'todo', label: 'Todo', color: '#8b949e' },
  { id: 'in-progress', label: 'In Progress', color: '#e3b341' },
  { id: 'done', label: 'Done', color: '#3fb950' },
];

const Avatar = ({ user, size = 26 }) => {
  const initials = user?.name ? user.name[0].toUpperCase() : '?';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: 'linear-gradient(135deg,#4f8ef7,#00d4ff)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, color: '#fff',
      flexShrink: 0, overflow: 'hidden', border: '2px solid var(--surface)',
    }} title={user?.name}>
      {user?.avatar ? <img src={user.avatar} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials}
    </div>
  );
};

const TaskCard = ({ task, isDragging, onDelete, isAdmin }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task._id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="task-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <p className="task-card-title" style={{ margin: 0 }}>{task.title}</p>
        {isAdmin && (
          <button 
            onPointerDown={(e) => e.stopPropagation()} 
            onClick={(e) => { e.stopPropagation(); onDelete(task._id); }}
            style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0 0 0 8px' }}
            title="Delete task"
          >
            <RiDeleteBinLine />
          </button>
        )}
      </div>
      <div className="task-card-footer" style={{ marginTop: '12px' }}>
        <div className="task-card-footer-left">
          <PriorityBadge priority={task.priority} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {task.dueDate && (
            <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
              <RiCalendarLine /> {fmt(task.dueDate)}
            </span>
          )}
          {task.assignedTo && <Avatar user={task.assignedTo} />}
        </div>
      </div>
    </div>
  );
};

const KanbanColumn = ({ column, tasks, onAddTask, onDeleteTask, isAdmin }) => {
  const { setNodeRef } = useSortable({ id: column.id });
  return (
    <div ref={setNodeRef} className="kanban-column">
      <div className="kanban-column-header">
        <span className="kanban-column-title">
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: column.color, display: 'inline-block' }} />
          {column.label}
          <span className="kanban-count">{tasks.length}</span>
        </span>
        {onAddTask && (
          <button className="btn-icon" onClick={onAddTask} title="Add task" style={{ padding: '4px 6px' }}>
            <RiAddLine />
          </button>
        )}
      </div>
      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        {tasks.map((task) => <TaskCard key={task._id} task={task} onDelete={onDeleteTask} isAdmin={isAdmin} />)}
      </SortableContext>
      {tasks.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem', padding: '20px 0' }}>
          No tasks
        </p>
      )}
    </div>
  );
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState(null);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState('todo');
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', dueDate: '', assignedTo: '' });
  const [taskErrors, setTaskErrors] = useState({});
  const [savingTask, setSavingTask] = useState(false);

  const [showAddMember, setShowAddMember] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [addingMember, setAddingMember] = useState(false);

  const fetchProject = async () => {
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data);
      setTasks(data.tasks || []);
    } catch {
      toast.error('Failed to load project');
      navigate('/projects');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchProject();
    if (isAdmin) api.get('/users').then(({ data }) => setAllUsers(data)).catch(() => {});
  }, [id]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const getColumn = (taskId) => tasks.find((t) => t._id === taskId)?.status;

  const handleDragStart = ({ active }) => {
    setActiveTask(tasks.find((t) => t._id === active.id) || null);
  };

  const handleDragEnd = async ({ active, over }) => {
    setActiveTask(null);
    if (!over || active.id === over.id) return;

    const sourceStatus = getColumn(active.id);
    const targetStatus = COLUMNS.find((c) => c.id === over.id)?.id || getColumn(over.id);

    if (!targetStatus || sourceStatus === targetStatus) return;

    setTasks((prev) => prev.map((t) => t._id === active.id ? { ...t, status: targetStatus } : t));

    try {
      await api.put(`/tasks/${active.id}`, { status: targetStatus });
      toast.success('Task status updated');
    } catch {
      toast.error('Failed to update task');
      setTasks((prev) => prev.map((t) => t._id === active.id ? { ...t, status: sourceStatus } : t));
    }
  };

  const openAddTask = (status = 'todo') => {
    setDefaultStatus(status);
    setTaskForm({ title: '', description: '', priority: 'medium', dueDate: '', assignedTo: '' });
    setTaskErrors({});
    setShowTaskModal(true);
  };

  const handleCreateTask = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!taskForm.title.trim()) e.title = 'Title is required';
    if (Object.keys(e).length) { setTaskErrors(e); return; }
    setSavingTask(true);
    try {
      const payload = {
        title: taskForm.title,
        description: taskForm.description,
        project: id,
        priority: taskForm.priority,
        status: defaultStatus,
        assignedTo: taskForm.assignedTo || undefined,
        dueDate: taskForm.dueDate || undefined,
      };
      const { data } = await api.post('/tasks', payload);
      setTasks((prev) => [...prev, data]);
      setShowTaskModal(false);
      toast.success('Task created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally { setSavingTask(false); }
  };

  const handleAddMember = async (userId) => {
    setAddingMember(true);
    try {
      await api.post(`/projects/${id}/members`, { userId });
      toast.success('Member added');
      fetchProject();
      setShowAddMember(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally { setAddingMember(false); }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      toast.success('Member removed');
      fetchProject();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success('Task deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const isMember = project?.members?.some((m) => (m._id || m) === user?._id);
  const canAddTasks = isAdmin || isMember;

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null;

  const nonMembers = allUsers.filter(
    (u) => !project?.members?.some((m) => (m._id || m).toString() === u._id.toString())
  );

  if (loading) return <Spinner fullPage />;
  if (!project) return null;

  return (
    <div>
      <button className="btn btn-secondary btn-sm" onClick={() => navigate('/projects')} style={{ marginBottom: 20 }}>
        <RiArrowLeftLine /> Back to Projects
      </button>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <h1 style={{ fontSize: '1.5rem', fontFamily: 'Sora, sans-serif' }}>{project.name}</h1>
              <StatusBadge status={project.status} />
            </div>
            {project.description && <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>{project.description}</p>}
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Owner: <strong style={{ color: 'var(--text)' }}>{project.owner?.name}</strong>
              </span>
              {project.deadline && (
                <span style={{ fontSize: '0.85rem', color: new Date(project.deadline) < new Date() ? 'var(--danger)' : 'var(--text-muted)' }}>
                  <RiCalendarLine style={{ verticalAlign: 'middle' }} /> Deadline: <strong>{fmt(project.deadline)}</strong>
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
            <div className="member-avatars">
              {project.members?.map((m) => (
                <div key={m._id} style={{ position: 'relative' }}>
                  <div className="member-avatar-sm" title={m.name} style={{ width: 34, height: 34 }}>
                    {m.avatar ? <img src={m.avatar} alt={m.name} /> : m.name[0].toUpperCase()}
                  </div>
                  {isAdmin && m._id !== project.owner?._id && (
                    <button
                      onClick={() => handleRemoveMember(m._id)}
                      style={{
                        position: 'absolute', top: -4, right: -4,
                        width: 14, height: 14, borderRadius: '50%',
                        background: 'var(--danger)', border: 'none',
                        color: '#fff', fontSize: '0.55rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >✕</button>
                  )}
                </div>
              ))}
            </div>
            {isAdmin && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setShowAddMember(true)}>
                  <RiUserLine /> Add Member
                </button>
                <button className="btn btn-sm" style={{ background: 'var(--danger)', color: 'white', border: 'none' }} onClick={handleDeleteProject}>
                  <RiDeleteBinLine /> Delete Project
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.1rem' }}>Kanban Board</h2>
        {canAddTasks && (
          <button className="btn btn-primary btn-sm" onClick={() => openAddTask('todo')}>
            <RiAddLine /> Add Task
          </button>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="kanban-board">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={tasks.filter((t) => t.status === col.id)}
              onAddTask={canAddTasks ? () => openAddTask(col.id) : null}
              onDeleteTask={handleDeleteTask}
              isAdmin={isAdmin}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask && (
            <div className="task-card" style={{ opacity: 0.9, transform: 'rotate(2deg)', boxShadow: '0 16px 40px rgba(0,0,0,0.5)' }}>
              <p className="task-card-title">{activeTask.title}</p>
              <div className="task-card-footer">
                <PriorityBadge priority={activeTask.priority} />
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowTaskModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>New Task</h3>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}><RiCloseLine /></button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label>Title *</label>
                <input
                  placeholder="What needs to be done?"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
                {taskErrors.title && <p className="form-error">{taskErrors.title}</p>}
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows={2}
                  placeholder="Optional details…"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Assign To</label>
                <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                  <option value="">Unassigned</option>
                  {project.members?.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingTask}>
                  {savingTask ? <><Spinner size="sm" /> Saving…</> : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowAddMember(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>Add Member</h3>
              <button className="modal-close" onClick={() => setShowAddMember(false)}><RiCloseLine /></button>
            </div>
            {nonMembers.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>All users are already members.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {nonMembers.map((u) => (
                  <div key={u._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div>
                      <p style={{ fontSize: '0.9rem', fontWeight: 500 }}>{u.name}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</p>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleAddMember(u._id)} disabled={addingMember}>
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;
