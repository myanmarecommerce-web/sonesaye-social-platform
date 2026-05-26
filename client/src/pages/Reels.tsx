import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Heart, MessageCircle, Share2, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function Reels() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { data: reelsData, isLoading } = trpc.reels.getFeed.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, authLoading, navigate]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const currentReel = reelsData?.[currentIndex];

  const handleNext = () => {
    if (reelsData && currentIndex < reelsData.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Reels Container */}
        <main className="flex-1 md:ml-64 h-[calc(100vh-4rem)] flex items-center justify-center">
          {currentReel ? (
            <div className="relative w-full h-full max-w-md bg-black flex items-center justify-center">
              {/* Video */}
              <video
                ref={videoRef}
                src={currentReel.videoUrl}
                className="w-full h-full object-cover"
                autoPlay
                muted={isMuted}
                loop
              />

              {/* Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

              {/* Left Actions */}
              <div className="absolute left-4 bottom-20 flex flex-col gap-4 z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20 rounded-full h-12 w-12"
                >
                  <Heart className="h-6 w-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20 rounded-full h-12 w-12"
                >
                  <MessageCircle className="h-6 w-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20 rounded-full h-12 w-12"
                >
                  <Share2 className="h-6 w-6" />
                </Button>
              </div>

              {/* Bottom Info */}
              <div className="absolute bottom-4 left-4 right-4 z-10">
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src="https://via.placeholder.com/40"
                    alt="Creator"
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="text-white font-semibold text-sm">Creator Name</h3>
                    <p className="text-white/70 text-xs">Follow</p>
                  </div>
                </div>
                <p className="text-white text-sm">{currentReel.title}</p>
              </div>

              {/* Mute Button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute bottom-4 right-4 text-white hover:bg-white/20 rounded-full h-10 w-10 z-10"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </Button>

              {/* Navigation */}
              {currentIndex > 0 && (
                <Button
                  variant="ghost"
                  className="absolute top-1/2 left-4 transform -translate-y-1/2 text-white hover:bg-white/20 z-10"
                  onClick={handlePrev}
                >
                  ← Prev
                </Button>
              )}

              {currentIndex < (reelsData?.length || 0) - 1 && (
                <Button
                  variant="ghost"
                  className="absolute top-1/2 right-4 transform -translate-y-1/2 text-white hover:bg-white/20 z-10"
                  onClick={handleNext}
                >
                  Next →
                </Button>
              )}

              {/* Counter */}
              <div className="absolute top-4 right-4 text-white text-sm bg-black/50 px-3 py-1 rounded-full z-10">
                {currentIndex + 1} / {reelsData?.length || 0}
              </div>
            </div>
          ) : (
            <div className="text-center text-white">
              <p>No reels available</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
