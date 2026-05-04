import { useState } from 'react';
import toast from 'react-hot-toast';
import { RiUserLine, RiLockLine, RiSaveLine } from 'react-icons/ri';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({ name: user?.name || '', avatar: user?.avatar || '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErrors, setPwErrors] = useState({});

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const handleProfileSave = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!profileForm.name.trim()) e.name = 'Name is required';
    if (Object.keys(e).length) { setProfileErrors(e); return; }
    setProfileErrors({});
    setProfileSaving(true);
    try {
      const { data } = await api.put('/auth/me', { name: profileForm.name.trim(), avatar: profileForm.avatar });
      updateUser(data);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally { setProfileSaving(false); }
  };

  const handlePasswordSave = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!pwForm.currentPassword) e.currentPassword = 'Current password is required';
    if (!pwForm.newPassword) e.newPassword = 'New password is required';
    else if (pwForm.newPassword.length < 6) e.newPassword = 'Minimum 6 characters';
    if (pwForm.newPassword !== pwForm.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (Object.keys(e).length) { setPwErrors(e); return; }
    setPwErrors({});
    setPwSaving(true);
    try {
      await api.put('/auth/me/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setPwSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile</h1>
          <p className="page-subtitle">Manage your account details</p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 32 }}>
        <div style={{ textAlign: 'center' }}>
          <div className="avatar-circle" style={{ margin: '0 auto 12px' }}>
            {profileForm.avatar ? (
              <img src={profileForm.avatar} alt={user?.name} onError={(e) => { e.target.style.display = 'none'; }} />
            ) : initials}
          </div>
          <p style={{ fontFamily: 'Sora, sans-serif', fontSize: '1.15rem', fontWeight: 600 }}>{user?.name}</p>
          <span className={`badge badge-${user?.role}`} style={{ marginTop: 6 }}>{user?.role}</span>
        </div>
      </div>

      <div className="profile-grid">
        {/* Profile Info */}
        <div className="card">
          <p className="section-title"><RiUserLine /> Personal Info</p>
          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label htmlFor="profile-name">Display Name</label>
              <input
                id="profile-name"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Your name"
              />
              {profileErrors.name && <p className="form-error">{profileErrors.name}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="profile-email">Email</label>
              <input
                id="profile-email"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.5, cursor: 'not-allowed' }}
              />
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Email cannot be changed</p>
            </div>
            <div className="form-group">
              <label htmlFor="profile-avatar">Avatar URL</label>
              <input
                id="profile-avatar"
                value={profileForm.avatar}
                onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value })}
                placeholder="https://example.com/avatar.jpg"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={profileSaving} style={{ marginTop: 4 }}>
              {profileSaving ? <><Spinner size="sm" /> Saving…</> : <><RiSaveLine /> Save Changes</>}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card">
          <p className="section-title"><RiLockLine /> Change Password</p>
          <form onSubmit={handlePasswordSave}>
            <div className="form-group">
              <label htmlFor="current-password">Current Password</label>
              <input
                id="current-password"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                placeholder="••••••••"
              />
              {pwErrors.currentPassword && <p className="form-error">{pwErrors.currentPassword}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                placeholder="Min. 6 characters"
              />
              {pwErrors.newPassword && <p className="form-error">{pwErrors.newPassword}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <input
                id="confirm-password"
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                placeholder="Repeat new password"
              />
              {pwErrors.confirmPassword && <p className="form-error">{pwErrors.confirmPassword}</p>}
            </div>
            <button type="submit" className="btn btn-primary" disabled={pwSaving} style={{ marginTop: 4 }}>
              {pwSaving ? <><Spinner size="sm" /> Changing…</> : <><RiLockLine /> Change Password</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
