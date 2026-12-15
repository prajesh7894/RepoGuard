import { useState, useEffect } from 'react';
import { UserPlus, UserX, Send } from 'lucide-react';

function showToast(title: string, message: string, type: 'success' | 'error' | 'info' = 'info') {
  window.dispatchEvent(new CustomEvent('add_toast', { detail: { title, message, type } }));
}

export default function TeamManager({ token }: { token: string | null }) {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    if (token) fetchMembers();
  }, [token]);

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/organizations/members', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMembers(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Failed to fetch members', e);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    try {
      const res = await fetch('/api/organizations/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole })
      });

      if (res.ok) {
        showToast('Member Invited', `${inviteEmail} added as ${inviteRole}.`, 'success');
        setInviteEmail('');
        fetchMembers();
      } else {
        const err = await res.json();
        showToast('Invite Failed', err.detail || "Failed to invite user", 'error');
      }
    } catch (e) {
      console.error('Failed to invite member', e);
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    try {
      const res = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setMembers(prev => prev.filter(m => m.id !== memberId));
        showToast('Member Removed', 'Team member access revoked.', 'info');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('Action Failed', err.detail || 'Could not remove member.', 'error');
      }
    } catch {
      showToast('Error', 'Could not reach server.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest">
        <h4 className="font-semibold text-on-surface mb-4 flex items-center gap-2">
          <UserPlus size={18} /> Invite Team Member
        </h4>
        <form onSubmit={handleInvite} className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Email Address</label>
            <input
              type="email" required
              value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
              placeholder="colleague@example.com"
              className="w-full bg-surface-container border border-outline-variant/30 rounded px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="w-40">
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Role</label>
            <select
              value={inviteRole} onChange={e => setInviteRole(e.target.value)}
              className="w-full bg-surface-container border border-outline-variant/30 rounded px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="admin">Admin</option>
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={inviting}
            className="px-5 py-2 bg-primary-container text-white text-sm font-bold rounded-lg hover:bg-primary-container/90 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] h-[38px] cursor-pointer disabled:opacity-50"
          >
            <Send size={16} />
            {inviting ? 'Inviting...' : 'Send Invite'}
          </button>
        </form>
      </div>

      <div>
        <h4 className="font-semibold text-on-surface mb-4">Current Members</h4>
        {loading ? (
          <div className="animate-pulse h-24 bg-surface-variant/30 rounded-lg"></div>
        ) : (
          <div className="border border-outline-variant/30 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm text-on-surface min-w-[500px]">
              <thead className="bg-surface-variant/30 border-b border-outline-variant/30 text-xs font-medium text-on-surface-variant uppercase">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 bg-surface-container-lowest">
                {members.map(member => (
                  <tr key={member.id} className="hover:bg-surface-variant/10 transition-colors">
                    <td className="px-4 py-3 font-medium">{member.user?.name || 'Unknown User'}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{member.user?.email}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        member.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                        member.role === 'member' ? 'bg-primary/10 text-primary border border-primary/20' :
                        'bg-surface-variant text-on-surface border border-outline-variant/30'
                      }`}>
                        {member.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {member.role !== 'admin' && (
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          title="Remove member"
                          className="text-on-surface-variant hover:text-critical p-1 rounded hover:bg-critical/10 transition-colors cursor-pointer"
                        >
                          <UserX size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
