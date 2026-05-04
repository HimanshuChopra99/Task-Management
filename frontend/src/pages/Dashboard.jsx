import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  RiFolderLine, RiTaskLine, RiTimeLine, RiAlertLine,
} from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge, { PriorityBadge } from '../components/Badge';

const COLORS = ['#8b949e', '#e3b341', '#3fb950'];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(({ data }) => setStats(data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;

  const chartData = stats ? [
    { name: 'Todo', value: stats.tasksByStatus?.todo || 0 },
    { name: 'In Progress', value: stats.tasksByStatus?.['in-progress'] || 0 },
    { name: 'Done', value: stats.tasksByStatus?.done || 0 },
  ] : [];

  const statCards = [
    {
      label: 'Total Projects',
      value: stats?.totalProjects ?? 0,
      icon: <RiFolderLine />,
      color: '#4f8ef7',
      bg: 'rgba(79,142,247,0.12)',
    },
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      icon: <RiTaskLine />,
      color: '#00d4ff',
      bg: 'rgba(0,212,255,0.12)',
    },
    {
      label: 'In Progress',
      value: stats?.tasksByStatus?.['in-progress'] ?? 0,
      icon: <RiTimeLine />,
      color: '#e3b341',
      bg: 'rgba(227,179,65,0.12)',
    },
    {
      label: 'Overdue',
      value: stats?.overdueTasks ?? 0,
      icon: <RiAlertLine />,
      color: '#f85149',
      bg: 'rgba(248,81,73,0.12)',
    },
  ];

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name} 👋</p>
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
              {s.icon}
            </div>
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value" style={{ color: s.color }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <p className="chart-title">Tasks by Status</p>
          {stats?.totalTasks === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <p>No tasks yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8 }}
                  itemStyle={{ color: 'var(--text)' }}
                />
                <Legend
                  formatter={(v) => <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <p className="chart-title">Recent Tasks</p>
          {!stats?.recentTasks?.length ? (
            <div className="empty-state" style={{ padding: '20px 0' }}><p>No tasks yet</p></div>
          ) : (
            stats.recentTasks.map((t) => (
              <div
                key={t._id}
                className="recent-task-row"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate('/tasks')}
              >
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <p style={{ fontSize: '0.88rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.title}
                  </p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.project?.name}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatDate(t.dueDate)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 0 }}>
        <p className="chart-title">Recent Projects</p>
        {!stats?.recentProjects?.length ? (
          <div className="empty-state" style={{ padding: '20px 0' }}><p>No projects yet</p></div>
        ) : (
          stats.recentProjects.map((p) => (
            <div
              key={p._id}
              className="recent-project-item"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/projects/${p._id}`)}
            >
              <div>
                <p style={{ fontSize: '0.92rem', fontWeight: 500 }}>{p.name}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Owner: {p.owner?.name}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <StatusBadge status={p.status} />
                {p.deadline && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Due {formatDate(p.deadline)}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Dashboard;
