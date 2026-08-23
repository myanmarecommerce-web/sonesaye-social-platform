import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/_core/hooks/useAuth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Package,
  Grid,
  List,
  Filter,
  Download,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  discountPrice?: number;
  stockQuantity: number;
  status: 'draft' | 'active' | 'out_of_stock' | 'hidden' | 'archived';
  images: Array<{ url: string; alt: string }>;
  createdAt: string;
}

export default function ProductManagement() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  // Mock product data
  const mockProducts: Product[] = [
    {
      id: '1',
      name: 'Premium Laptop',
      category: 'electronics',
      price: 150000,
      discountPrice: 120000,
      stockQuantity: 15,
      status: 'active',
      images: [{ url: 'https://via.placeholder.com/200', alt: 'Laptop' }],
      createdAt: '2024-01-15',
    },
    {
      id: '2',
      name: 'Wireless Headphones',
      category: 'electronics',
      price: 25000,
      stockQuantity: 0,
      status: 'out_of_stock',
      images: [{ url: 'https://via.placeholder.com/200', alt: 'Headphones' }],
      createdAt: '2024-01-14',
    },
    {
      id: '3',
      name: 'Cotton T-Shirt',
      category: 'fashion',
      price: 8000,
      stockQuantity: 50,
      status: 'active',
      images: [{ url: 'https://via.placeholder.com/200', alt: 'T-Shirt' }],
      createdAt: '2024-01-13',
    },
  ];

  const categories = ['electronics', 'fashion', 'jewelry', 'real_estate', 'vehicle', 'agriculture', 'other'];
  const statuses = ['draft', 'active', 'out_of_stock', 'hidden', 'archived'];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'out_of_stock':
        return 'bg-red-100 text-red-800';
      case 'hidden':
        return 'bg-yellow-100 text-yellow-800';
      case 'archived':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredProducts = mockProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    const matchesStatus = !selectedStatus || product.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleAddProduct = () => {
    toast.info('Add Product functionality coming soon');
  };

  const handleEditProduct = (id: string) => {
    toast.info(`Edit Product ${id} functionality coming soon`);
  };

  const handleDeleteProduct = (id: string) => {
    toast.success(`Product ${id} deleted`);
  };

  const handleBulkImport = () => {
    toast.info('Bulk Import functionality coming soon');
  };

  const handleBulkExport = () => {
    toast.success('Products exported successfully');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-blue-900 mb-2">
                {t('products.title') || 'Product Management'}
              </h1>
              <p className="text-gray-600">
                {t('products.subtitle') || 'Manage your product catalog and inventory'}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleBulkImport}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {t('common.import') || 'Import'}
              </Button>
              <Button
                onClick={handleBulkExport}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                {t('common.export') || 'Export'}
              </Button>
              <Button
                onClick={handleAddProduct}
                className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800"
              >
                <Plus className="w-4 h-4" />
                {t('common.addNew') || 'Add Product'}
              </Button>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6 p-4">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder={t('common.search') || 'Search products...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  onClick={() => setViewMode('grid')}
                  className="p-2"
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  onClick={() => setViewMode('list')}
                  className="p-2"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === null ? 'default' : 'outline'}
                onClick={() => setSelectedCategory(null)}
                size="sm"
              >
                {t('common.all') || 'All Categories'}
              </Button>
              {categories.map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(cat)}
                  size="sm"
                >
                  {cat}
                </Button>
              ))}
            </div>

            {/* Status Filter */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedStatus === null ? 'default' : 'outline'}
                onClick={() => setSelectedStatus(null)}
                size="sm"
              >
                {t('common.allStatus') || 'All Status'}
              </Button>
              {statuses.map((status) => (
                <Button
                  key={status}
                  variant={selectedStatus === status ? 'default' : 'outline'}
                  onClick={() => setSelectedStatus(status)}
                  size="sm"
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>
        </Card>

        {/* Product List/Grid */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                {/* Product Image */}
                <div className="relative h-48 bg-gray-200 overflow-hidden">
                  <img
                    src={product.images[0]?.url}
                    alt={product.images[0]?.alt}
                    className="w-full h-full object-cover"
                  />
                  <Badge className={`absolute top-2 right-2 ${getStatusColor(product.status)}`}>
                    {product.status}
                  </Badge>
                </div>

                {/* Product Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-lg mb-2 line-clamp-2">{product.name}</h3>
                  <p className="text-sm text-gray-600 mb-3">{product.category}</p>

                  {/* Pricing */}
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-xl font-bold text-blue-900">
                      {product.discountPrice || product.price} MMK
                    </span>
                    {product.discountPrice && (
                      <span className="text-sm text-gray-500 line-through">
                        {product.price} MMK
                      </span>
                    )}
                  </div>

                  {/* Stock */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">
                      {t('products.stock') || 'Stock'}: {product.stockQuantity} units
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditProduct(product.id)}
                      className="flex-1 flex items-center justify-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      {t('common.edit') || 'Edit'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteProduct(product.id)}
                      className="flex-1 flex items-center justify-center gap-1 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-3 h-3" />
                      {t('common.delete') || 'Delete'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('common.product') || 'Product'}
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('common.category') || 'Category'}
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('common.price') || 'Price'}
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('products.stock') || 'Stock'}
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('common.status') || 'Status'}
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    {t('common.actions') || 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images[0]?.url}
                          alt={product.images[0]?.alt}
                          className="w-10 h-10 rounded object-cover"
                        />
                        <span className="font-medium text-gray-900">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{product.category}</td>
                    <td className="px-6 py-4 font-semibold text-gray-900">
                      {product.discountPrice || product.price} MMK
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{product.stockQuantity}</td>
                    <td className="px-6 py-4">
                      <Badge className={getStatusColor(product.status)}>
                        {product.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditProduct(product.id)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* Empty State */}
        {filteredProducts.length === 0 && (
          <Card className="p-12 text-center">
            <Package className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t('products.noProducts') || 'No products found'}
            </h3>
            <p className="text-gray-600 mb-6">
              {t('products.noProductsDescription') || 'Start by adding your first product'}
            </p>
            <Button onClick={handleAddProduct} className="bg-blue-900 hover:bg-blue-800">
              <Plus className="w-4 h-4 mr-2" />
              {t('common.addNew') || 'Add Product'}
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
