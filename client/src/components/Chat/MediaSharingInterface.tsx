import { useState, useRef } from 'react';
import { Image, File, X, Upload } from 'lucide-react';

interface MediaFile {
  id: string;
  name: string;
  type: 'image' | 'file';
  url: string;
  size: number;
  uploadedAt: string;
}

interface MediaSharingInterfaceProps {
  conversationId: string;
  onMediaUpload?: (files: File[]) => void;
  onMediaSelect?: (media: MediaFile) => void;
  isLoading?: boolean;
}

export function MediaSharingInterface({
  conversationId,
  onMediaUpload,
  onMediaSelect,
  isLoading = false,
}: MediaSharingInterfaceProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    setSelectedFiles(prev => [...prev, ...newFiles]);

    // Generate preview URLs for images
    newFiles.forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrls(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (selectedFiles.length === 0) return;
    onMediaUpload?.(selectedFiles);
    setSelectedFiles([]);
    setPreviewUrls([]);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* File Input Buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => imageInputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors font-medium text-sm"
        >
          <Image size={16} />
          Add Images
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition-colors font-medium text-sm"
        >
          <File size={16} />
          Add Files
        </button>

        <input
          ref={imageInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
        />
      </div>

      {/* Selected Files Preview */}
      {selectedFiles.length > 0 && (
        <div className="border border-border rounded-lg p-4 bg-muted/50">
          <p className="text-sm font-semibold text-foreground mb-3">
            Selected Files ({selectedFiles.length})
          </p>

          {/* Image Previews */}
          {previewUrls.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mb-4">
              {previewUrls.map((url, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={url}
                    alt={`Preview ${idx}`}
                    className="w-full h-20 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => handleRemoveFile(idx)}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* File List */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {selectedFiles.map((file, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-background rounded-lg">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <File size={16} className="text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleRemoveFile(idx)}
                  className="p-1 hover:bg-destructive/10 rounded transition-colors flex-shrink-0"
                >
                  <X size={16} className="text-destructive" />
                </button>
              </div>
            ))}
          </div>

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={isLoading}
            className="w-full mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Upload size={16} />
            {isLoading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      )}
    </div>
  );
}
