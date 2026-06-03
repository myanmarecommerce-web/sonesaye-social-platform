import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import Avatar from "@/components/Avatar";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import { trpc } from "@/lib/trpc";
import {
  Heart,
  MessageCircle,
  Share2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  MoreVertical,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ReelsEnhanced() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [liked, setLiked] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { data: reelsData, isLoading } = trpc.reels.listReels.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const currentReel = reelsData?.items?.[currentIndex];

  const handleNext = () => {
    if (reelsData?.items && currentIndex < reelsData.items.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setLiked(false);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setLiked(false);
    }
  };

  const handleLike = () => {
    setLiked(!liked);
    toast.success(liked ? "အနုတ်လုပ်ခဲ့သည်" : "နှစ်သက်ခဲ့သည်");
  };

  return (
    <div className="min-h-screen bg-black">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Reels Container */}
        <main className="flex-1 md:ml-64 h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden">
          {currentReel ? (
            <div className="relative w-full h-full max-w-md bg-black flex items-center justify-center group">
              {/* Video */}
              <ImagePlaceholder
                alt={currentReel.title || "Reel"}
                type="reel"
                index={currentIndex}
                className="w-full h-full"
              />

              {/* Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

              {/* Play/Pause Button (Center) */}
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
              >
                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors">
                  {isPlaying ? (
                    <Pause className="h-8 w-8 text-white ml-1" />
                  ) : (
                    <Play className="h-8 w-8 text-white ml-1" />
                  )}
                </div>
              </button>

              {/* Right Actions */}
              <div className="absolute right-4 bottom-24 flex flex-col gap-4 z-10">
                {/* Like Button */}
                <button
                  onClick={handleLike}
                  className={`flex flex-col items-center gap-1 transition-transform hover:scale-110 ${
                    liked ? "text-red-500" : "text-white"
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors">
                    <Heart className={`h-6 w-6 ${liked ? "fill-current" : ""}`} />
                  </div>
                  <span className="text-xs font-semibold">
                    {liked ? 1 : 0}
                  </span>
                </button>

                {/* Comment Button */}
                <button className="flex flex-col items-center gap-1 text-white transition-transform hover:scale-110">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors">
                    <MessageCircle className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-semibold">0</span>
                </button>

                {/* Share Button */}
                <button className="flex flex-col items-center gap-1 text-white transition-transform hover:scale-110">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors">
                    <Share2 className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-semibold">မျှဝေ</span>
                </button>

                {/* More Button */}
                <button className="flex flex-col items-center gap-1 text-white transition-transform hover:scale-110">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors">
                    <MoreVertical className="h-6 w-6" />
                  </div>
                </button>
              </div>

              {/* Bottom Info */}
              <div className="absolute bottom-4 left-4 right-4 z-10">
                {/* Creator Info */}
                <div className="flex items-center gap-3 mb-3">
                  <Avatar name="Creator" size="md" />
                  <div className="flex-1">
                    <h3 className="text-white font-semibold text-sm">Creator Name</h3>
                    <p className="text-white/70 text-xs cursor-pointer hover:text-white">Follow</p>
                  </div>
                  <Button
                    variant="ghost"
                    className="text-accent hover:bg-white/20 text-xs h-8"
                  >
                    Follow
                  </Button>
                </div>

                {/* Title */}
                <p className="text-white text-sm line-clamp-2 mb-2">{currentReel.title || "Untitled Reel"}</p>

                {/* Hashtags */}
                <p className="text-accent text-xs">#Reels #Myanmar #Content</p>
              </div>

              {/* Mute Button (Top Right) */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full h-10 w-10 z-10"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </Button>

              {/* Navigation Buttons */}
              {currentIndex > 0 && (
                <Button
                  variant="ghost"
                  className="absolute top-1/2 left-4 transform -translate-y-1/2 text-white hover:bg-white/20 z-10"
                  onClick={handlePrev}
                >
                  <ChevronUp className="h-6 w-6" />
                </Button>
              )}

              {currentIndex < (reelsData?.items?.length || 0) - 1 && (
                <Button
                  variant="ghost"
                  className="absolute top-1/2 right-4 transform -translate-y-1/2 text-white hover:bg-white/20 z-10"
                  onClick={handleNext}
                >
                  <ChevronDown className="h-6 w-6" />
                </Button>
              )}

              {/* Counter */}
              <div className="absolute top-4 left-4 text-white text-sm bg-black/50 px-3 py-1 rounded-full z-10 font-semibold">
                {currentIndex + 1} / {reelsData?.items?.length || 0}
              </div>

              {/* Progress Bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-10">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{
                    width: `${((currentIndex + 1) / (reelsData?.items?.length || 1)) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
          ) : (
            <div className="text-center text-white">
              <p className="text-lg">Reels မရှိသေးပါ</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
