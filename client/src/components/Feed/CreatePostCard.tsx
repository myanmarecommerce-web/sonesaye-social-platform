import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Smile, MapPin } from 'lucide-react';
import { Avatar } from '@/components/Avatar';

interface CreatePostCardProps {
  userAvatar?: string;
  userName?: string;
  onSubmit?: (content: string, image?: File) => void;
  isLoading?: boolean;
}

export function CreatePostCard({
  userAvatar,
  userName = 'You',
  onSubmit,
  isLoading = false,
}: CreatePostCardProps) {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    if (content.trim()) {
      onSubmit?.(content, imageFile || undefined);
      setContent('');
      setImageFile(null);
      setImagePreview(null);
    }
  };

  const handleCancel = () => {
    setContent('');
    setImageFile(null);
    setImagePreview(null);
  };

  return (
    <div className="bg-card text-card-foreground rounded-lg border border-border shadow-sm p-4 mb-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Avatar name={userName} src={userAvatar} size="md" />
        <input
          type="text"
          placeholder={t('feed.whatOnYourMind')}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 bg-muted text-foreground placeholder-muted-foreground rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
        />
      </div>

      {/* Image Preview */}
      {imagePreview && (
        <div className="relative mb-3">
          <img
            src={imagePreview}
            alt="Preview"
            className="w-full rounded-lg max-h-64 object-cover"
          />
          <button
            onClick={() => {
              setImageFile(null);
              setImagePreview(null);
            }}
            className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-2 hover:bg-destructive/90 transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          <label className="p-2 hover:bg-muted rounded-full cursor-pointer transition-colors">
            <Image size={20} className="text-secondary" />
            <input
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
          </label>
          <button className="p-2 hover:bg-muted rounded-full transition-colors">
            <Smile size={20} className="text-secondary" />
          </button>
          <button className="p-2 hover:bg-muted rounded-full transition-colors">
            <MapPin size={20} className="text-secondary" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCancel}
            className="px-4 py-2 rounded-lg text-foreground hover:bg-muted transition-colors"
            disabled={isLoading}
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={!content.trim() || isLoading}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isLoading ? t('buttons.posting') : t('feed.post')}
          </button>
        </div>
      </div>
    </div>
  );
}
