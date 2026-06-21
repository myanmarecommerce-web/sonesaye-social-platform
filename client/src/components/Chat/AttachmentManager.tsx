import { Download, X, FileText, Image as ImageIcon, Music, Video } from 'lucide-react';

interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'document' | 'other';
  url: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

interface AttachmentManagerProps {
  attachments: Attachment[];
  onDownload?: (attachment: Attachment) => void;
  onDelete?: (attachmentId: string) => void;
  canDelete?: boolean;
}

export function AttachmentManager({
  attachments,
  onDownload,
  onDelete,
  canDelete = false,
}: AttachmentManagerProps) {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const getAttachmentIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <ImageIcon size={20} className="text-blue-500" />;
      case 'video':
        return <Video size={20} className="text-purple-500" />;
      case 'audio':
        return <Music size={20} className="text-green-500" />;
      case 'document':
        return <FileText size={20} className="text-orange-500" />;
      default:
        return <FileText size={20} className="text-gray-500" />;
    }
  };

  if (attachments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No attachments in this conversation</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {attachments.map(attachment => (
        <div
          key={attachment.id}
          className="flex items-center justify-between p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0">
              {getAttachmentIcon(attachment.type)}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{attachment.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(attachment.size)} • {attachment.uploadedAt}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => onDownload?.(attachment)}
              className="p-2 hover:bg-background rounded-lg transition-colors"
              title="Download"
            >
              <Download size={18} className="text-primary" />
            </button>

            {canDelete && (
              <button
                onClick={() => onDelete?.(attachment.id)}
                className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                title="Delete"
              >
                <X size={18} className="text-destructive" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
