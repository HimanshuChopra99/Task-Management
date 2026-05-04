import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { RiDeleteBinLine, RiShieldLine, RiUserLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const Team = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingRole, setUpdatingRole] = useState(null);

  useEffect(() => {
    api.get('/users')
      .then(({ data }) => setUsers(data))
      .catch(() => toast.error('Failed to load team'))
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingRole(userId);
    try {
      const { data } = await api.put(`/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => u._id === data._id ? { ...u, role: data.role } : u));
      toast.success(`Role updated to ${newRole}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    } finally { setUpdatingRole(null); }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const initials = (name) => name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?';
  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  if (loading) return <Spinner fullPage />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Team</h1>
          <p className="page-subtitle">{users.length} member{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u._id === currentUser?._id;
              return (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: '50%',
                        background: 'linear-gradient(135deg,#4f8ef7,#00d4ff)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.85rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                        overflow: 'hidden',
                      }}>
                        {u.avatar ? <img src={u.avatar} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(u.name)}
                      </div>
                      <div>
                        <p style={{ fontWeight: 500, fontSize: '0.92rem' }}>
                          {u.name} {isSelf && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>(you)</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      disabled={isSelf || updatingRole === u._id}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      style={{
                        width: 'auto',
                        padding: '5px 10px',
                        fontSize: '0.82rem',
                        borderColor: u.role === 'admin' ? 'rgba(0,212,255,0.3)' : 'var(--border)',
                        color: u.role === 'admin' ? 'var(--secondary)' : 'var(--text-muted)',
                        background: u.role === 'admin' ? 'rgba(0,212,255,0.06)' : 'var(--surface)',
                        cursor: isSelf ? 'not-allowed' : 'pointer',
                        opacity: updatingRole === u._id ? 0.5 : 1,
                      }}
                    >
                      <option value="member">member</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{fmt(u.createdAt)}</td>
                  <td>
                    <button
                      className="btn-icon"
                      onClick={() => handleDelete(u._id, u.name)}
                      disabled={isSelf}
                      title={isSelf ? 'Cannot delete yourself' : 'Delete user'}
                      style={{ color: isSelf ? 'var(--border)' : 'var(--danger)', cursor: isSelf ? 'not-allowed' : 'pointer' }}
                    >
                      <RiDeleteBinLine />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Team;
