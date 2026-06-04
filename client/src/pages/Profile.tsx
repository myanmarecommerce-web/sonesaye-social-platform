import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Edit2, Save, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { useVerifiedBadge } from "@/hooks/useVerifiedBadge";
import { VerifiedBadge } from "@/components/VerifiedBadge";

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const { shouldShowBadge } = useVerifiedBadge({
    userId: user?.id || '',
    accountType: 'user',
    enabled: !!user?.id,
  });
  const [formData, setFormData] = useState({
    name: user?.displayName || "",
    bio: user?.bio || "",
    profilePicture: user?.avatar || "",
  });

  const handleSave = () => {
    toast.success("Profile updated successfully!");
    setIsEditing(false);
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4">
          <div className="max-w-4xl mx-auto px-4 pb-8">
            {/* Cover Photo */}
            <div className="relative h-48 bg-gradient-to-r from-primary to-accent rounded-lg overflow-hidden mb-4">
                <img
                  src="https://via.placeholder.com/1200x300"
                  alt="Cover"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://via.placeholder.com/1200x300";
                  }}
                />
            </div>

            {/* Profile Header */}
            <div className="flex gap-4 mb-6">
              {/* Profile Picture */}
              <div className="relative -mt-16 z-10">
                <img
                  src={user.avatar || "https://via.placeholder.com/150"}
                  alt={user.displayName || "User"}
                  className="h-32 w-32 rounded-full object-cover border-4 border-white shadow-lg"
                />
              </div>

              {/* Info & Actions */}
              <div className="flex-1 flex items-end justify-between pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold text-primary">{user.displayName || user.username || "User"}</h1>
                    {shouldShowBadge && <VerifiedBadge size="md" />}
                  </div>
                  <p className="text-muted-foreground">@{(user.email || "user").split("@")[0]}</p>
                </div>

                <div className="flex gap-2">
                  {false && (
                    <Button className="bg-accent text-primary hover:opacity-90">
                      <Zap className="h-4 w-4 mr-2" />
                      Creator Mode
                    </Button>
                  )}
                  <Button
                    onClick={() => setIsEditing(!isEditing)}
                    className={isEditing ? "bg-destructive" : "bg-primary"}
                  >
                    {isEditing ? (
                      <>
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit2 className="h-4 w-4 mr-2" />
                        Edit Profile
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* Edit Form */}
            {isEditing && (
              <Card className="p-6 mb-6 border-border">
                <h2 className="text-xl font-bold text-primary mb-4">Edit Profile</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Name
                    </label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="bg-secondary border-border"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Bio
                    </label>
                    <Textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="bg-secondary border-border resize-none"
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleSave}
                      className="bg-primary text-primary-foreground hover:opacity-90"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button
                      onClick={() => setIsEditing(false)}
                      variant="outline"
                      className="border-border"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* Bio & Stats */}
            <Card className="p-6 border-border mb-6">
              <h2 className="text-lg font-bold text-primary mb-3">About</h2>
              <p className="text-foreground mb-4">{user.bio || "No bio yet"}</p>

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">0</p>
                  <p className="text-sm text-muted-foreground">Posts</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">0</p>
                  <p className="text-sm text-muted-foreground">Followers</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">0</p>
                  <p className="text-sm text-muted-foreground">Following</p>
                </div>
              </div>
            </Card>

            {/* Posts Grid */}
            <Card className="p-6 border-border">
              <h2 className="text-lg font-bold text-primary mb-4">Posts</h2>
              <div className="text-center py-12">
                <p className="text-muted-foreground">No posts yet</p>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
