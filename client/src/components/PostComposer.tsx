import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Image, Video, Smile, MapPin, Users } from "lucide-react";
import { toast } from "sonner";

interface PostComposerProps {
  onSubmit?: (content: string, images?: string[], videos?: string[]) => void;
  isLoading?: boolean;
  userProfilePicture?: string;
  userName?: string;
}

export default function PostComposer({
  onSubmit,
  isLoading = false,
  userProfilePicture,
  userName = "User",
}: PostComposerProps) {
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [attachmentType, setAttachmentType] = useState<"image" | "video" | null>(null);

  const handleSubmit = () => {
    if (!content.trim()) {
      toast.error("Please write something to post");
      return;
    }

    onSubmit?.(content, attachmentType === "image" ? attachments : undefined, attachmentType === "video" ? attachments : undefined);
    setContent("");
    setAttachments([]);
    setAttachmentType(null);
  };

  const handleFileSelect = (type: "image" | "video") => {
    // In production, implement file upload
    toast.info(`${type} upload feature coming soon`);
  };

  return (
    <Card className="mb-4 p-4 border-border bg-white">
      <div className="flex gap-4">
        {/* Profile Picture */}
        <img
          src={userProfilePicture || "https://via.placeholder.com/40"}
          alt={userName}
          className="h-10 w-10 rounded-full object-cover flex-shrink-0"
        />

        {/* Composer */}
        <div className="flex-1">
          <Textarea
            placeholder={`What's on your mind, ${userName}?`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="mb-3 bg-secondary border-border resize-none"
            rows={3}
          />

          {/* Attachments Preview */}
          {attachments.length > 0 && (
            <div className="mb-3 grid grid-cols-2 gap-2">
              {attachments.map((attachment, idx) => (
                <div key={idx} className="relative group">
                  {attachmentType === "image" ? (
                    <img
                      src={attachment}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <video
                      src={attachment}
                      className="w-full h-24 object-cover rounded-lg bg-black"
                    />
                  )}
                  <button
                    onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 bg-destructive text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary"
                onClick={() => handleFileSelect("image")}
              >
                <Image className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary"
                onClick={() => handleFileSelect("video")}
              >
                <Video className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary"
              >
                <Smile className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary"
              >
                <MapPin className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary"
              >
                <Users className="h-5 w-5" />
              </Button>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={!content.trim() || isLoading}
              className="bg-primary text-primary-foreground hover:opacity-90"
            >
              {isLoading ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
