import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Video, Heart, MessageCircle, Share2 } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function Watch() {
  const { isAuthenticated } = useAuth();
  const [selectedVideo, setSelectedVideo] = useState<any>(null);

  const { data: videosData, isLoading } = trpc.reels.listReels.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );
  const videos = videosData?.items;

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4">
          <div className="max-w-6xl mx-auto px-4 pb-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-primary mb-2 flex items-center gap-2">
                <Video className="h-8 w-8" />
                Watch Videos
              </h1>
              <p className="text-muted-foreground">Discover videos from creators you follow</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Video List */}
              <div className="lg:col-span-2">
                {isLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : videos?.length ? (
                  <div className="space-y-4">
                    {videos.map((video: any) => (
                      <Card
                        key={video.id}
                        className="overflow-hidden hover:shadow-lg transition-shadow border-border cursor-pointer"
                        onClick={() => setSelectedVideo(video)}
                      >
                        <div className="flex gap-4 p-4">
                          {/* Thumbnail */}
                          <div className="w-40 h-24 bg-black rounded-lg flex-shrink-0 flex items-center justify-center">
                            <Video className="h-8 w-8 text-white" />
                          </div>

                          {/* Info */}
                          <div className="flex-1">
                            <h3 className="font-semibold text-foreground mb-1 line-clamp-2">
                              {video.title}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                              {video.description}
                            </p>

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>Creator Name</span>
                              <span>•</span>
                              <span>0 views</span>
                              <span>•</span>
                              <span>2 days ago</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No videos available</p>
                  </div>
                )}
              </div>

              {/* Video Player */}
              <div className="lg:col-span-1">
                {selectedVideo ? (
                  <Card className="overflow-hidden border-border sticky top-20">
                    {/* Video */}
                    <div className="w-full h-64 bg-black flex items-center justify-center">
                      <video
                        src={selectedVideo.videoUrl}
                        controls
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <h2 className="font-bold text-foreground mb-2">{selectedVideo.title}</h2>
                      <p className="text-sm text-muted-foreground mb-4">
                        {selectedVideo.description}
                      </p>

                      {/* Actions */}
                      <div className="space-y-2">
                        <Button className="w-full bg-primary text-primary-foreground hover:opacity-90">
                          Subscribe
                        </Button>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className="flex-1 border-border"
                          >
                            <Heart className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            className="flex-1 border-border"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            className="flex-1 border-border"
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ) : (
                  <Card className="p-8 text-center border-border">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Select a video to watch</p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
