import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';

interface ImageViewerProps {
  images: string[];
  initialIndex?: number;
  onClose?: () => void;
  onDownload?: (imageUrl: string) => void;
}

export function ImageViewer({
  images,
  initialIndex = 0,
  onClose,
  onDownload,
}: ImageViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const handlePrevious = () => {
    setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') handlePrevious();
    if (e.key === 'ArrowRight') handleNext();
    if (e.key === 'Escape') onClose?.();
  };

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
      >
        <X size={24} className="text-white" />
      </button>

      {/* Image Container */}
      <div className="flex items-center justify-center w-full h-full px-4">
        <button
          onClick={handlePrevious}
          className="absolute left-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
        >
          <ChevronLeft size={24} className="text-white" />
        </button>

        <div className="max-w-4xl max-h-screen flex items-center justify-center">
          <img
            src={images[currentIndex]}
            alt={`Image ${currentIndex + 1}`}
            className="max-w-full max-h-screen object-contain rounded-lg"
          />
        </div>

        <button
          onClick={handleNext}
          className="absolute right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
        >
          <ChevronRight size={24} className="text-white" />
        </button>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/50 px-6 py-3 rounded-lg backdrop-blur">
        <button
          onClick={() => onDownload?.(images[currentIndex])}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <Download size={20} className="text-white" />
        </button>

        <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <Share2 size={20} className="text-white" />
        </button>

        <span className="text-white text-sm font-medium">
          {currentIndex + 1} / {images.length}
        </span>
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex gap-2 bg-black/50 px-4 py-3 rounded-lg backdrop-blur max-w-2xl overflow-x-auto">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-colors ${
                idx === currentIndex ? 'border-white' : 'border-white/30 hover:border-white/50'
              }`}
            >
              <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
