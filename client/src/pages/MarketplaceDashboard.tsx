import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  BarChart3,
  Package,
  ShoppingCart,
  TrendingUp,
  Edit2,
  Trash2,
  Eye,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function MarketplaceDashboard() {
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState("products");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productCategory, setProductCategory] = useState("Electronics");

  const [products, setProducts] = useState<any[]>([
    { id: 1, title: "Premium Headphones", price: "89.99", category: "Electronics", sales: 45, views: 1200, createdAt: new Date() },
    { id: 2, title: "Wireless Mouse", price: "29.99", category: "Electronics", sales: 120, views: 3500, createdAt: new Date() },
    { id: 3, title: "USB-C Cable", price: "12.99", category: "Electronics", sales: 200, views: 5000, createdAt: new Date() },
  ]);
  const isLoading = false;
  const refetch = () => {};

  const createProductMutation = {
    mutate: (data: any) => {},
    isPending: false,
  } as any;



  const handleCreateProduct = () => {
    if (!productName || !productPrice) {
      toast.error("အားလုံးအကွက်များ ဖြည့်စွက်ပါ");
      return;
    }

    const newProduct = {
      id: products.length + 1,
      title: productName,
      price: productPrice,
      category: productCategory,
      sales: 0,
      views: 0,
      createdAt: new Date(),
    };
    setProducts([...products, newProduct]);
    toast.success("ကြော်ငြာ အောင်မြင်စွာ တစ်ကိုးပြီးပါပြီ");
    setProductName("");
    setProductPrice("");
    setProductCategory("Electronics");
  };

  const totalSales = products?.reduce((sum: number, p: any) => sum + (p.sales || 0), 0) || 0;
  const totalRevenue = products?.reduce((sum: number, p: any) => sum + parseFloat(p.price) * (p.sales || 0), 0) || 0;
  const totalViews = products?.reduce((sum: number, p: any) => sum + (p.views || 0), 0) || 0;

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
              <h1 className="text-3xl font-bold text-primary mb-2">Marketplace Dashboard</h1>
              <p className="text-muted-foreground">သင်၏ ကုန်ပစ္စည်းများကို စီမံခန့်ခွဲပါ</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card className="p-4 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းကုန်ပစ္စည်း</p>
                    <p className="text-2xl font-bold text-primary">{products?.length || 0}</p>
                  </div>
                  <Package className="h-8 w-8 text-accent opacity-50" />
                </div>
              </Card>

              <Card className="p-4 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းရောင်းချမှု</p>
                    <p className="text-2xl font-bold text-accent">{totalSales}</p>
                  </div>
                  <ShoppingCart className="h-8 w-8 text-accent opacity-50" />
                </div>
              </Card>

              <Card className="p-4 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းအငွေ</p>
                    <p className="text-2xl font-bold text-primary">${totalRevenue.toFixed(2)}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-accent opacity-50" />
                </div>
              </Card>

              <Card className="p-4 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">စုစုပေါင်းအကြည့်</p>
                    <p className="text-2xl font-bold text-primary">{totalViews}</p>
                  </div>
                  <Eye className="h-8 w-8 text-accent opacity-50" />
                </div>
              </Card>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="products">ကုန်ပစ္စည်းများ</TabsTrigger>
                <TabsTrigger value="analytics">ခွဲခြမ်းစိတ်ဖြာမှု</TabsTrigger>
                <TabsTrigger value="add">အသစ်ထည့်သွင်း</TabsTrigger>
              </TabsList>

              {/* Products Tab */}
              <TabsContent value="products" className="space-y-4">
                {isLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : products && products.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {products.map((product: any) => (
                      <Card key={product.id} className="overflow-hidden border-border hover:shadow-lg transition-shadow">
                        <ImagePlaceholder
                          alt={product.title}
                          type="product"
                          index={product.id}
                          className="w-full h-40"
                        />

                        <div className="p-4">
                          <h3 className="font-semibold text-foreground truncate mb-1">{product.title}</h3>
                          <p className="text-sm text-muted-foreground mb-3">{product.category}</p>

                          <div className="flex items-center justify-between mb-3">
                            <span className="text-lg font-bold text-accent">${parseFloat(product.price).toFixed(2)}</span>
                            <span className="text-xs bg-secondary text-foreground px-2 py-1 rounded">
                              {product.sales || 0} sales
                            </span>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 border-border text-xs"
                              onClick={() => toast.info("Feature coming soon")}
                            >
                              <Edit2 className="h-3 w-3 mr-1" />
                              ပြင်ဆင်
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 border-border text-destructive text-xs"
                              onClick={() => toast.info("Feature coming soon")}
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              ဖျက်
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-border">
                    <p className="text-muted-foreground mb-4">ကုန်ပစ္စည်းများ မရှိသေးပါ</p>
                    <Button
                      onClick={() => setActiveTab("add")}
                      className="bg-primary text-primary-foreground hover:opacity-90"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      အသစ်ထည့်သွင်း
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

                  <div className="space-y-4">
                    {products && products.length > 0 ? (
                      products.map((product: any) => (
                        <div key={product.id} className="border-b border-border pb-4 last:border-b-0">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium text-foreground">{product.title}</h4>
                            <span className="text-sm text-accent font-semibold">${(parseFloat(product.price) * (product.sales || 0)).toFixed(2)}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">အကြည့်</p>
                              <p className="font-semibold text-foreground">{product.views || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">ရောင်းချမှု</p>
                              <p className="font-semibold text-foreground">{product.sales || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Conversion</p>
                              <p className="font-semibold text-foreground">
                                {product.views ? ((product.sales / product.views) * 100).toFixed(1) : 0}%
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-8">ခွဲခြမ်းစိတ်ဖြာမှုအချက်အလက် မရှိသေးပါ</p>
                    )}
                  </div>
                </Card>
              </TabsContent>

              {/* Add Product Tab */}
              <TabsContent value="add">
                <Card className="p-6 border-border max-w-2xl">
                  <h3 className="font-semibold text-foreground mb-4">အသစ်ကုန်ပစ္စည်း ထည့်သွင်း</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        ကုန်ပစ္စည်းအည
                      </label>
                      <Input
                        placeholder="ကုန်ပစ္စည်းအည ထည့်သွင်းပါ"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        className="bg-secondary border-border"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        စျေးနှုန်း (USD)
                      </label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={productPrice}
                        onChange={(e) => setProductPrice(e.target.value)}
                        className="bg-secondary border-border"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        အမျိုးအစား
                      </label>
                      <select
                        value={productCategory}
                        onChange={(e) => setProductCategory(e.target.value)}
                        className="w-full px-3 py-2 bg-secondary border border-border rounded-md text-foreground"
                      >
                        <option>Electronics</option>
                        <option>Fashion</option>
                        <option>Home</option>
                        <option>Sports</option>
                        <option>Books</option>
                        <option>Other</option>
                      </select>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={handleCreateProduct}
                        disabled={createProductMutation.isPending}
                        className="flex-1 bg-primary text-primary-foreground hover:opacity-90"
                      >
                        {createProductMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ထည့်သွင်းနေသည်...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            ကုန်ပစ္စည်း ထည့်သွင်း
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("products")}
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
