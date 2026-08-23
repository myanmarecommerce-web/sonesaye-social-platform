import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Smile, MapPin, Send } from 'lucide-react';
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
  const [isFocused, setIsFocused] = useState(false);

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
      setIsFocused(false);
    }
  };

  const handleCancel = () => {
    setContent('');
    setImageFile(null);
    setImagePreview(null);
    setIsFocused(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-4 mb-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Avatar name={userName} src={userAvatar} size="md" />
        <input
          type="text"
          placeholder={t('feed.whatOnYourMind')}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onFocus={() => setIsFocused(true)}
          className="flex-1 bg-gray-100 text-gray-900 placeholder-gray-500 rounded-full px-4 py-2.5 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:ring-offset-0 transition-all text-sm font-medium"
        />
      </div>

      {/* Image Preview */}
      {imagePreview && (
        <div className="relative mb-4 rounded-lg overflow-hidden">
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
            className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-2 hover:bg-black/80 transition-colors"
            aria-label="Remove image"
          >
            ✕
          </button>
        </div>
      )}

      {/* Content Textarea - Only show when focused or has content */}
      {(isFocused || content) && (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('feed.whatOnYourMind')}
          className="w-full bg-white text-gray-900 placeholder-gray-400 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-0 transition-all text-base resize-none mb-4 border border-gray-200"
          rows={3}
        />
      )}

      {/* Actions - Show when focused or has content */}
      {(isFocused || content || imagePreview) && (
        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
          <div className="flex items-center gap-1">
            <label className="p-2 hover:bg-blue-50 rounded-full cursor-pointer transition-colors group" title="Add image">
              <Image size={20} className="text-blue-600 group-hover:text-blue-700" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>
            <button className="p-2 hover:bg-blue-50 rounded-full transition-colors group" title="Add emoji">
              <Smile size={20} className="text-blue-600 group-hover:text-blue-700" />
            </button>
            <button className="p-2 hover:bg-blue-50 rounded-full transition-colors group" title="Add location">
              <MapPin size={20} className="text-blue-600 group-hover:text-blue-700" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCancel}
              className="px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors font-medium text-sm"
              disabled={isLoading}
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSubmit}
              disabled={!content.trim() || isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm flex items-center gap-2"
            >
              <Send size={16} />
              {isLoading ? t('buttons.posting') : t('feed.post')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
