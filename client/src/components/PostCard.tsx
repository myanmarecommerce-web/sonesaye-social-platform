import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Avatar from "@/components/Avatar";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  ThumbsUp,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useVerifiedBadge } from "@/hooks/useVerifiedBadge";
import { VerifiedBadge } from "@/components/VerifiedBadge";

interface PostCardProps {
  id: number;
  author: {
    id: number;
    name: string;
    profilePicture?: string;
  };
  content: string;
  images?: string[];
  videos?: string[];
  createdAt: Date;
  reactions?: any[];
  onReact?: (reactionType: string) => void;
  onShare?: () => void;
}

export default function PostCard({
  id,
  author,
  content,
  images,
  videos,
  createdAt,
  reactions = [],
  onReact,
  onShare,
}: PostCardProps) {
  const { t } = useTranslation();
  const [isLiked, setIsLiked] = useState(false);
  const { shouldShowBadge } = useVerifiedBadge({
    userId: String(author.id),
    accountType: 'user',
    enabled: !!author.id,
  });

  const reactionCounts = reactions.reduce((acc: any, r: any) => {
    acc[r.reactionType] = (acc[r.reactionType] || 0) + 1;
    return acc;
  }, {});

  const totalReactions = Object.values(reactionCounts).reduce((a: number, b: any) => a + (b as number), 0);

  return (
    <Card className="mb-4 overflow-hidden border-border bg-white hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            name={author.name}
            src={author.profilePicture}
            size="md"
          />
          <div>
            <div className="flex items-center gap-1">
              <h3 className="font-semibold text-foreground">{author.name}</h3>
              {shouldShowBadge && <VerifiedBadge size="sm" />}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>{t('feed.savePost')}</DropdownMenuItem>
            <DropdownMenuItem>{t('common.report')}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-foreground mb-3">{content}</p>

        {/* Images */}
        {images && images.length > 0 && (
          <div className={`grid gap-2 mb-3 ${images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
            {images.map((img, idx) => (
              <ImagePlaceholder
                key={idx}
                alt={`Post image ${idx + 1}`}
                type="post"
                index={idx}
                className="w-full h-48 rounded-lg"
              />
            ))}
          </div>
        )}

        {/* Videos */}
        {videos && videos.length > 0 && (
          <div className="mb-3 space-y-2">
            {videos.map((video, idx) => (
              <div key={idx} className="relative w-full h-48 rounded-lg bg-black overflow-hidden group">
                <ImagePlaceholder
                  alt={`Video ${idx + 1}`}
                  type="reel"
                  index={idx}
                  className="w-full h-full"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reactions Bar */}
      {totalReactions > 0 && (
        <div className="px-4 py-2 border-b border-border flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex gap-1">
            {Object.entries(reactionCounts).map(([type, count]: [string, any]) => (
              <span key={type} className="flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" />
                {String(count)}
              </span>
            ))}
          </div>
          <span>{String(totalReactions)} {t('common.reactions')}</span>
        </div>
      )}

      {/* Actions */}
      <div className="p-3 flex gap-2 border-t border-border">
        <Button
          variant="ghost"
          className="flex-1 text-muted-foreground hover:text-primary hover:bg-secondary"
          onClick={() => {
            setIsLiked(!isLiked);
            onReact?.("like");
          }}
        >
          <Heart className={`h-4 w-4 mr-2 ${isLiked ? "fill-destructive text-destructive" : ""}`} />
          {t('buttons.like')}
        </Button>
        <Button
          variant="ghost"
          className="flex-1 text-muted-foreground hover:text-primary hover:bg-secondary"
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          {t('buttons.comment')}
        </Button>
        <Button
          variant="ghost"
          className="flex-1 text-muted-foreground hover:text-primary hover:bg-secondary"
          onClick={onShare}
        >
          <Share2 className="h-4 w-4 mr-2" />
          {t('buttons.share')}
        </Button>
      </div>
    </Card>
  );
}
