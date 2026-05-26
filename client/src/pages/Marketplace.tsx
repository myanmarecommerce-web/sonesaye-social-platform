import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, ShoppingBag, Heart } from "lucide-react";
import { Loader2 } from "lucide-react";

const CATEGORIES = ["Electronics", "Fashion", "Home", "Sports", "Books", "Other"];

export default function Marketplace() {
  const { isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("Electronics");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: products, isLoading } = trpc.marketplace.getByCategory.useQuery(
    { category: selectedCategory, limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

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
              <h1 className="text-3xl font-bold text-primary mb-4">Myanmarecommerce Marketplace</h1>
              <p className="text-muted-foreground">Buy and sell with confidence in our community</p>
            </div>

            {/* Search & Filters */}
            <div className="bg-white rounded-lg p-4 border border-border mb-6">
              <div className="flex gap-4 mb-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-secondary border-border"
                  />
                </div>
                <Button className="bg-primary text-primary-foreground hover:opacity-90">
                  Search
                </Button>
              </div>

              {/* Categories */}
              <div className="flex gap-2 flex-wrap">
                {CATEGORIES.map((category) => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    onClick={() => setSelectedCategory(category)}
                    className={selectedCategory === category ? "bg-primary text-primary-foreground" : "border-border"}
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </div>

            {/* Products Grid */}
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map((product: any) => (
                  <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border-border">
                    {/* Product Image */}
                    <div className="w-full h-48 bg-secondary flex items-center justify-center">
                      {product.images && JSON.parse(product.images).length > 0 ? (
                        <img
                          src={JSON.parse(product.images)[0]}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ShoppingBag className="h-12 w-12 text-muted-foreground" />
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground truncate">{product.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{product.description}</p>

                      {/* Price */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-lg font-bold text-accent">
                          ${parseFloat(product.price).toFixed(2)}
                        </span>
                        <span className="text-xs bg-secondary text-foreground px-2 py-1 rounded">
                          {product.category}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        <Button className="flex-1 bg-primary text-primary-foreground hover:opacity-90 text-sm">
                          View
                        </Button>
                        <Button variant="outline" size="icon" className="border-border">
                          <Heart className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No products found in this category</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
