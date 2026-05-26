import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, BarChart3, Pause, Play, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AdsManager() {
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState("campaigns");
  const [campaignName, setCampaignName] = useState("");
  const [budget, setBudget] = useState("");

  const [ads, setAds] = useState<any[]>([
    { id: 1, title: "Summer Sale", budget: "500", status: "active", impressions: 5000, clicks: 250, createdAt: new Date() },
    { id: 2, title: "New Product Launch", budget: "1000", status: "active", impressions: 8000, clicks: 400, createdAt: new Date() },
  ]);
  const isLoading = false;
  const refetch = () => {};

  const createAdMutation = {
    mutate: (data: any) => {},
    isPending: false,
  } as any;



  const handleCreateAd = () => {
    if (!campaignName || !budget) {
      toast.error("အားလုံးအကွက်များ ဖြည့်စွက်ပါ");
      return;
    }

    const newAd = {
      id: ads.length + 1,
      title: campaignName,
      budget: budget,
      status: "active",
      impressions: 0,
      clicks: 0,
      createdAt: new Date(),
    };
    setAds([...ads, newAd]);
    toast.success("ကြော်ငြာ အောင်မြင်စွာ ဖန်တီးပြီးပါပြီ");
    setCampaignName("");
    setBudget("");
  };

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4 pb-20">
          <div className="max-w-6xl mx-auto px-4">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-primary mb-2">Ads Manager</h1>
              <p className="text-muted-foreground">သင်၏ ကြော်ငြာ အကcampaign များကို စီမံခန့်ခွဲပါ</p>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="campaigns">အကcampaign များ</TabsTrigger>
                <TabsTrigger value="analytics">ခွဲခြမ်းစိတ်ဖြာမှု</TabsTrigger>
                <TabsTrigger value="create">အသစ်ဖန်တီး</TabsTrigger>
              </TabsList>

              {/* Campaigns Tab */}
              <TabsContent value="campaigns" className="space-y-4">
                {isLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : ads && ads.length > 0 ? (
                  <div className="grid gap-4">
                    {ads.map((ad: any) => (
                      <Card key={ad.id} className="p-4 border-border hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-foreground mb-1">{ad.title}</h3>
                            <div className="flex gap-4 text-sm text-muted-foreground mb-3">
                              <span>Budget: ${parseFloat(ad.budget).toFixed(2)}</span>
                              <span>Status: {ad.status === "active" ? "🟢 Active" : "⚫ Paused"}</span>
                              <span>Created: {new Date(ad.createdAt).toLocaleDateString("my-MM")}</span>
                            </div>
                            {/* Progress Bar */}
                            <div className="w-full bg-secondary rounded-full h-2 mb-2">
                              <div
                                className="bg-accent h-2 rounded-full"
                                style={{ width: `${Math.min((ad.impressions || 0) / 1000, 100)}%` }}
                              ></div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Impressions: {ad.impressions || 0} | Clicks: {ad.clicks || 0}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="border-border"
                              onClick={() => toast.info("Feature coming soon")}
                            >
                              {ad.status === "active" ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              className="border-border text-destructive"
                              onClick={() => toast.info("Feature coming soon")}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-border">
                    <p className="text-muted-foreground mb-4">ကြော်ငြာ အကcampaign များ မရှိသေးပါ</p>
                    <Button
                      onClick={() => setActiveTab("create")}
                      className="bg-primary text-primary-foreground hover:opacity-90"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      အသစ်ဖန်တီး
                    </Button>
                  </Card>
                )}
              </TabsContent>

              {/* Analytics Tab */}
              <TabsContent value="analytics" className="space-y-4">
                <Card className="p-6 border-border">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-accent" />
                    ခွဲခြမ်းစိတ်ဖြာမှု
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-secondary p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းအကcanvass</p>
                      <p className="text-2xl font-bold text-primary">
                        {ads?.reduce((sum: number, ad: any) => sum + (ad.impressions || 0), 0) || 0}
                      </p>
                    </div>
                    <div className="bg-secondary p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းနှိပ်ခြင်းများ</p>
                      <p className="text-2xl font-bold text-accent">
                        {ads?.reduce((sum: number, ad: any) => sum + (ad.clicks || 0), 0) || 0}
                      </p>
                    </div>
                    <div className="bg-secondary p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းအကcanvass</p>
                      <p className="text-2xl font-bold text-primary">
                        ${ads?.reduce((sum: number, ad: any) => sum + parseFloat(ad.budget), 0).toFixed(2) || "0.00"}
                      </p>
                    </div>
                    <div className="bg-secondary p-4 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">CTR</p>
                      <p className="text-2xl font-bold text-accent">
                        {ads && ads.length > 0
                          ? (
                              (ads.reduce((sum: number, ad: any) => sum + (ad.clicks || 0), 0) /
                                ads.reduce((sum: number, ad: any) => sum + (ad.impressions || 1), 0)) *
                              100
                            ).toFixed(2)
                          : "0.00"}
                        %
                      </p>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              {/* Create Tab */}
              <TabsContent value="create">
                <Card className="p-6 border-border max-w-2xl">
                  <h3 className="font-semibold text-foreground mb-4">အသစ်ကြော်ငြာ အကcanvass ဖန်တီး</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        အကcanvass အည
                      </label>
                      <Input
                        placeholder="ကြော်ငြာ အကcanvass အည ထည့်သွင်းပါ"
                        value={campaignName}
                        onChange={(e) => setCampaignName(e.target.value)}
                        className="bg-secondary border-border"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        အကcanvass အကျ (USD)
                      </label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        className="bg-secondary border-border"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        ပစ်မှတ်ရှာဖွေမှု
                      </label>
                      <select className="w-full px-3 py-2 bg-secondary border border-border rounded-md text-foreground">
                        <option>အားလုံး</option>
                        <option>အမျိုးသမီးများ</option>
                        <option>အမျိုးသားများ</option>
                        <option>18-25</option>
                        <option>25-35</option>
                        <option>35+</option>
                      </select>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={handleCreateAd}
                        disabled={createAdMutation.isPending}
                        className="flex-1 bg-primary text-primary-foreground hover:opacity-90"
                      >
                        {createAdMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ဖန်တီးနေသည်...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            ကြော်ငြာ ဖန်တီး
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("campaigns")}
                        className="border-border"
                      >
                        ပယ်ဖျက်
                      </Button>
                    </div>
                  </div>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}
