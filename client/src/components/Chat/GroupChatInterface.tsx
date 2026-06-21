import { useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { X, Plus, MoreVertical, Users } from 'lucide-react';

interface GroupMember {
  id: string;
  name: string;
  avatar?: string;
  role: 'admin' | 'member';
}

interface GroupChatInterfaceProps {
  groupId: string;
  groupName: string;
  groupAvatar?: string;
  members: GroupMember[];
  currentUserId: string;
  onAddMember?: (userId: string) => void;
  onRemoveMember?: (userId: string) => void;
  onLeaveGroup?: () => void;
}

export function GroupChatInterface({
  groupId,
  groupName,
  groupAvatar,
  members,
  currentUserId,
  onAddMember,
  onRemoveMember,
  onLeaveGroup,
}: GroupChatInterfaceProps) {
  const [showMemberList, setShowMemberList] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);

  const isAdmin = members.find(m => m.id === currentUserId)?.role === 'admin';

  return (
    <div className="flex flex-col h-full">
      {/* Group Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
            {groupAvatar ? (
              <img src={groupAvatar} alt={groupName} className="w-full h-full rounded-full object-cover" />
            ) : (
              <Users size={24} className="text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-semibold text-foreground">{groupName}</p>
            <p className="text-xs text-muted-foreground">{members.length} members</p>
          </div>
        </div>

        <button
          onClick={() => setShowMemberList(!showMemberList)}
          className="p-2 hover:bg-muted rounded-lg transition-colors"
        >
          <MoreVertical size={18} className="text-muted-foreground" />
        </button>
      </div>

      {/* Member List Sidebar */}
      {showMemberList && (
        <div className="w-64 border-r border-border bg-muted/50 flex flex-col">
          {/* Members Header */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <p className="font-semibold text-foreground">Members ({members.length})</p>
            {isAdmin && (
              <button
                onClick={() => setShowAddMember(true)}
                className="p-1 hover:bg-background rounded transition-colors"
              >
                <Plus size={16} className="text-primary" />
              </button>
            )}
          </div>

          {/* Members List */}
          <div className="flex-1 overflow-y-auto space-y-2 p-2">
            {members.map(member => (
              <div key={member.id} className="flex items-center justify-between p-3 hover:bg-background rounded-lg">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Avatar name={member.name} src={member.avatar} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.role}</p>
                  </div>
                </div>

                {isAdmin && member.id !== currentUserId && (
                  <button
                    onClick={() => onRemoveMember?.(member.id)}
                    className="p-1 hover:bg-destructive/10 rounded transition-colors"
                  >
                    <X size={14} className="text-destructive" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Leave Group Button */}
          <div className="p-4 border-t border-border">
            <button
              onClick={onLeaveGroup}
              className="w-full px-4 py-2 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive/20 transition-colors font-medium text-sm"
            >
              Leave Group
            </button>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">Add Member</h3>
              <button
                onClick={() => setShowAddMember(false)}
                className="p-1 hover:bg-muted rounded transition-colors"
              >
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>

            <input
              type="text"
              placeholder="Search users..."
              className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary mb-4"
            />

            <div className="space-y-2 max-h-64 overflow-y-auto">
              <p className="text-center text-sm text-muted-foreground py-4">Loading users...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
