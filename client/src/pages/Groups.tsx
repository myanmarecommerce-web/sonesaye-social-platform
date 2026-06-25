import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, Plus, Users, Lock } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function Groups() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: groups, isLoading } = trpc.groups.getPublic.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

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
              <h1 className="text-3xl font-bold text-primary mb-4">{t('groups.title')}</h1>
              <p className="text-muted-foreground">{t('groups.subtitle')}</p>
            </div>

            {/* Search & Create */}
            <div className="flex gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder={t('groups.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white border-border"
                />
              </div>
              <Button className="bg-primary text-primary-foreground hover:opacity-90">
                <Plus className="h-4 w-4 mr-2" />
                {t('groups.createGroup')}
              </Button>
            </div>

            {/* Groups Grid */}
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : groups && groups.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groups.map((group: any) => (
                  <Card key={group.id} className="overflow-hidden hover:shadow-lg transition-shadow border-border cursor-pointer">
                    {/* Group Cover */}
                    <div className="h-32 bg-gradient-to-r from-primary to-accent"></div>

                    {/* Group Info */}
                    <div className="p-4">
                      <h3 className="font-bold text-lg text-foreground mb-2">{group.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {group.description || t('groups.noDescription')}
                      </p>

                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Users className="h-4 w-4" />
                          <span>0 {t('groups.members')}</span>
                        </div>
                        {group.privacy === "private" && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Lock className="h-3 w-3" />
                            {t('groups.private')}
                          </div>
                        )}
                      </div>

                      <Button className="w-full bg-primary text-primary-foreground hover:opacity-90">
                        {t('groups.joinGroup')}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">{t('groups.noGroupsFound')}</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
