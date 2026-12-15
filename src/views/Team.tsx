import { useState, useEffect, useCallback } from 'react';
import { Users, UserPlus, Mail, Shield, Loader2, X, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function Team() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);
  const { token, user } = useAuth();

  const fetchTeam = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/organizations/members', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const membersData = await res.json();
        setMembers(Array.isArray(membersData) ? membersData : []);
      }
    } catch (err) {
      console.error("Failed to fetch team:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch('/api/organizations/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole })
      });
      if (res.ok) {
        showToast('Member Invited', `${inviteEmail} added to your workspace.`, 'success');
        setInviteEmail('');
        setIsInviteOpen(false);
        fetchTeam();
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('Invite Failed', err.detail || 'Could not invite member.', 'error');
      }
    } catch {
      showToast('Error', 'Failed to reach server.', 'error');
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (memberId: number) => {
    try {
      const res = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setMembers(prev => prev.filter(m => m.id !== memberId));
        showToast('Member Removed', 'User removed from organization.', 'info');
      }
    } catch {}
  };

  const getAvatar = (name: string, email: string) => {
    if (name) {
      const parts = name.trim().split(' ');
      if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.substring(0, 2).toUpperCase();
    }
    return email ? email.substring(0, 2).toUpperCase() : '??';
  };

  return (
    <div className="py-4 sm:py-6 px-3.5 sm:px-6 md:px-8 w-full h-full flex flex-col max-w-5xl mx-auto">
      <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between mb-6 sm:mb-8 mt-1 sm:mt-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface font-bold flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <Users className="text-primary w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0" />
            <span>Team Management</span>
            <span className="text-[11px] sm:text-xs font-medium bg-surface-variant px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-on-surface-variant border border-outline-variant/30">
              {user?.name ? `${user.name.split(' ')[0]}'s Org` : 'Workspace'}
            </span>
          </h2>
          <p className="font-body-lg text-sm sm:text-base md:text-body-lg text-on-surface-variant mt-1">Manage workspace members, roles, and access permissions.</p>
        </div>
        <button
          onClick={() => setIsInviteOpen(true)}
          className="bg-primary-container text-white px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium hover:bg-primary-container/90 transition-colors cursor-pointer flex items-center gap-2 shadow-[0_0_10px_rgba(37,99,235,0.2)]"
        >
          <UserPlus className="w-4 h-4 shrink-0" /> Invite Member
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="glass-panel rounded-xl flex flex-col overflow-hidden shadow-lg border border-outline-variant/30">
          <div className="p-3.5 sm:p-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-lowest/30">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
              <div className="text-xs sm:text-sm font-medium text-on-surface">{members.length} Member{members.length !== 1 && 's'}</div>
              <div className="text-xs sm:text-sm text-on-surface-variant flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-secondary shrink-0" /> Unlimited Seats (Enterprise)
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-highest/20 text-xs uppercase font-label-caps tracking-wider text-on-surface-variant">
                  <th className="p-4 font-medium">User</th>
                  <th className="p-4 font-medium">Role</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 text-sm">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-surface-variant/20 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-container to-secondary-container text-white flex items-center justify-center font-bold text-sm shrink-0">
                          {getAvatar(member.user?.name, member.user?.email)}
                        </div>
                        <div>
                          <div className="font-medium text-on-surface">{member.user?.name || member.user?.email?.split('@')[0]}</div>
                          <div className="text-xs text-on-surface-variant flex items-center gap-1 mt-0.5">
                            <Mail size={12} /> {member.user?.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border capitalize ${
                        member.role === 'owner' || member.role === 'admin' ? 'bg-primary/10 text-primary border-primary/20' :
                        member.role === 'member' ? 'bg-secondary/10 text-secondary border-secondary/20' :
                        'bg-surface-variant/50 text-on-surface-variant border-outline-variant/30'
                      }`}>
                        {member.role}
                      </span>
                    </td>
                    <td className="p-4 text-on-surface-variant text-sm">
                      Active
                    </td>
                    <td className="p-4 text-right">
                      {member.role !== 'admin' && (
                        <button
                          onClick={() => handleRemove(member.id)}
                          title="Remove member"
                          className="p-2 hover:bg-critical/10 text-on-surface-variant hover:text-critical rounded transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-on-surface-variant">
                      No members found in this organization.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-surface-container-highest border border-outline-variant/40 rounded-xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setIsInviteOpen(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface cursor-pointer">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-on-surface mb-2 flex items-center gap-2">
              <UserPlus className="text-primary" size={20} /> Invite Team Member
            </h3>
            <p className="text-sm text-on-surface-variant mb-5">Grant workspace access to a teammate.</p>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsInviteOpen(false)} className="px-4 py-2 text-sm text-on-surface-variant cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-bold hover:bg-primary-container/90 disabled:opacity-50 cursor-pointer"
                >
                  {inviting ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
