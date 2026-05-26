import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Bookmark, Trash2 } from "lucide-react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

type ItemType = "post" | "reel" | "product";

export default function Saved() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<ItemType>("post");

  const { data: savedItems, isLoading } = trpc.saved.getItems.useQuery(
    { itemType: activeTab, limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

  const removeMutation = trpc.saved.remove.useMutation({
    onSuccess: () => {
      toast.success("Item removed from saved");
    },
  });

  const handleRemove = (itemId: number) => {
    removeMutation.mutate({
      itemType: activeTab,
      itemId,
    });
  };

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4">
          <div className="max-w-4xl mx-auto px-4 pb-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-primary mb-2 flex items-center gap-2">
                <Bookmark className="h-8 w-8" />
                Saved Items
              </h1>
              <p className="text-muted-foreground">Your collection of bookmarked content</p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-border">
              {(["post", "reel", "product"] as ItemType[]).map((tab) => (
                <Button
                  key={tab}
                  variant={activeTab === tab ? "default" : "ghost"}
                  onClick={() => setActiveTab(tab)}
                  className={activeTab === tab ? "bg-primary text-primary-foreground border-b-2 border-primary" : "text-foreground"}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}s
                </Button>
              ))}
            </div>

            {/* Items Grid */}
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : savedItems && savedItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedItems.map((item: any) => (
                  <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow border-border">
                    {/* Thumbnail */}
                    <div className="h-40 bg-secondary flex items-center justify-center">
                      {activeTab === "post" && (
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Saved Post</p>
                        </div>
                      )}
                      {activeTab === "reel" && (
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Saved Reel</p>
                        </div>
                      )}
                      {activeTab === "product" && (
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Saved Product</p>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground mb-2">Item #{item.itemId}</h3>
                      <p className="text-xs text-muted-foreground mb-4">
                        Saved {new Date(item.savedAt).toLocaleDateString()}
                      </p>

                      <Button
                        variant="outline"
                        className="w-full border-destructive text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemove(item.itemId)}
                        disabled={removeMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Bookmark className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No saved {activeTab}s yet</p>
                <p className="text-sm text-muted-foreground">
                  Save your favorite content to view it later
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
