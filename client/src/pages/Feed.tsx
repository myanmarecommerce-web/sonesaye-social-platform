import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import PostComposer from "@/components/PostComposer";
import PostCard from "@/components/PostCard";
import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Feed() {
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [posts, setPosts] = useState<any[]>([]);

  const { data: feedData, isLoading: isFeedLoading } = trpc.posts.getFeed.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

  const createPostMutation = trpc.posts.create.useMutation({
    onSuccess: () => {
      toast.success("Post created successfully!");
      // Refresh feed
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create post");
    },
  });

  const reactMutation = trpc.posts.react.useMutation({
    onSuccess: () => {
      toast.success("Reaction added!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add reaction");
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleCreatePost = (content: string, images?: string[], videos?: string[]) => {
    createPostMutation.mutate({
      content,
      images,
      videos,
    });
  };

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Feed */}
        <main className="flex-1 md:ml-64 pt-4">
          <div className="max-w-2xl mx-auto px-4 pb-8">
            {/* Post Composer */}
            <PostComposer
              onSubmit={handleCreatePost}
              isLoading={createPostMutation.isPending}
              userProfilePicture={user?.avatar || undefined}
              userName={user?.displayName || user?.username || "User"}
            />

            {/* Feed Posts */}
            {isFeedLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : feedData && feedData.length > 0 ? (
              <div className="space-y-4">
                {feedData.map((post: any) => (
                  <PostCard
                    key={post.id}
                    id={post.id}
                    author={{
                      id: post.userId,
                      name: "User",
                      profilePicture: "https://via.placeholder.com/40",
                    }}
                    content={post.content}
                    images={post.images ? JSON.parse(post.images) : undefined}
                    videos={post.videos ? JSON.parse(post.videos) : undefined}
                    createdAt={new Date(post.createdAt)}
                    onReact={(reactionType) => {
                      reactMutation.mutate({
                        postId: post.id,
                        reactionType: reactionType as any,
                      });
                    }}
                    onShare={() => {
                      toast.info("Share feature coming soon");
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No posts yet. Be the first to post!</p>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar - Suggestions (optional) */}
        <aside className="hidden lg:block w-80 pt-4 pr-4">
          <div className="bg-white rounded-lg p-4 border border-border">
            <h2 className="font-bold text-lg text-foreground mb-4">Suggestions For You</h2>
            <div className="space-y-3 text-center text-muted-foreground">
              <p>Follow more people to see suggestions</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
