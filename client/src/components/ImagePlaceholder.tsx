import { useMemo } from "react";
import { Image as ImageIcon } from "lucide-react";

interface ImagePlaceholderProps {
  alt?: string;
  type?: "post" | "product" | "reel" | "story";
  className?: string;
  index?: number;
}

const POST_IMAGES = [
  "https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1552668693-d0728150dbde?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1552668693-d0728150dbde?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1555685812-4b943f1cb0eb?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&h=400&fit=crop",
];

const PRODUCT_IMAGES = [
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
];

const REEL_THUMBNAILS = [
  "https://images.unsplash.com/photo-1611339555312-e607c04352fa?w=400&h=600&fit=crop",
  "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400&h=600&fit=crop",
  "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop",
  "https://images.unsplash.com/photo-1611339555312-e607c04352fa?w=400&h=600&fit=crop",
  "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400&h=600&fit=crop",
  "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop",
];

const STORY_IMAGES = [
  "https://images.unsplash.com/photo-1517849845537-1d51a20414de?w=300&h=500&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=500&fit=crop",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=500&fit=crop",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=500&fit=crop",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=500&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=500&fit=crop",
];

export default function ImagePlaceholder({
  alt = "Image",
  type = "post",
  className = "",
  index = 0,
}: ImagePlaceholderProps) {
  const imageUrl = useMemo(() => {
    let images: string[] = [];

    switch (type) {
      case "post":
        images = POST_IMAGES;
        break;
      case "product":
        images = PRODUCT_IMAGES;
        break;
      case "reel":
        images = REEL_THUMBNAILS;
        break;
      case "story":
        images = STORY_IMAGES;
        break;
      default:
        images = POST_IMAGES;
    }

    return images[index % images.length];
  }, [type, index]);

  return (
    <div className={`relative bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden ${className}`}>
      <img
        src={imageUrl}
        alt={alt}
        className="w-full h-full object-cover"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
          const parent = (e.target as HTMLImageElement).parentElement;
          if (parent) {
            parent.innerHTML = `
              <div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                <svg class="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
              </div>
            `;
          }
        }}
      />
    </div>
  );
}
