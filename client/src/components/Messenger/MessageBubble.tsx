import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Trash2, Edit2 } from 'lucide-react';
import { useAuth } from '../../_core/hooks/useAuth';

interface Message {
  id: string;
  senderId: string;
  content: string | null;
  type: 'text' | 'image' | 'video' | 'voice' | 'file' | 'system';
  mediaUrl?: string | null;
  mediaType?: string | null;
  createdAt: Date;
  updatedAt?: Date;
  isEdited?: boolean | null;
  editedAt?: Date | null;
}

interface MessageBubbleProps {
  message: Message;
  onDelete?: (messageId: string) => void;
  onEdit?: (messageId: string, content: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onDelete, onEdit }) => {
  const { user } = useAuth();
  const isOwn = user?.id === message.senderId;

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isOwn
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-gray-100 text-gray-900 rounded-bl-none'
        }`}
      >
        {/* Content */}
        <div className="break-words">
          {message.type === 'text' && <p>{message.content}</p>}

          {message.type === 'image' && message.mediaUrl && (
            <img
              src={message.mediaUrl}
              alt="Message image"
              className="rounded max-w-full max-h-64"
            />
          )}

          {message.type === 'video' && message.mediaUrl && (
            <video
              src={message.mediaUrl}
              controls
              className="rounded max-w-full max-h-64"
            />
          )}

          {message.type === 'voice' && message.mediaUrl && (
            <audio src={message.mediaUrl} controls className="w-full max-w-xs" />
          )}

          {message.type === 'file' && message.mediaUrl && (
            <a
              href={message.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline ${isOwn ? 'text-blue-100' : 'text-blue-600'}`}
            >
              📎 Download file
            </a>
          )}
        </div>

        {/* Metadata */}
        <div className={`text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
          <span>{formatDistanceToNow(new Date(message.createdAt), { addSuffix: false })}</span>
          {message.isEdited && <span className="ml-2">(edited)</span>}
        </div>

        {/* Actions */}
        {isOwn && (
          <div className="flex gap-2 mt-2 opacity-0 hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                onClick={() => onEdit(message.id, message.content || '')}
                className="p-1 hover:bg-blue-600 rounded transition-colors"
                title="Edit"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(message.id)}
                className="p-1 hover:bg-blue-600 rounded transition-colors"
                title="Delete"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
