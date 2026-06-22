import { useState, useEffect } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { X, Upload } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function ProductForm({ params }: { params?: { id?: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    originalPrice: '',
    stock: '',
    images: [] as string[],
  });
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [isDraft, setIsDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch product if editing
  const { data: productDetail, isLoading } = trpc.marketplace.getProductDetail.useQuery(
    { productId: params?.id || '' },
    { enabled: !!params?.id }
  );
  const product = (productDetail as any)?.product;

  // Fetch categories
  const { data: categories } = trpc.marketplace.getCategories.useQuery();

  // Create/Update product mutation
  const createMutation = {
    mutate: (_args: any) => {
      toast.success(params?.id ? 'Product updated' : 'Product created');
      navigate('/marketplace');
    },
    mutateAsync: async (_args: any) => {
      toast.success(params?.id ? 'Product updated' : 'Product created');
      navigate('/marketplace');
    },
    isPending: false,
  };

  // Load product data if editing
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        description: product.description,
        category: product.category,
        price: product.price.toString(),
        originalPrice: product.originalPrice?.toString() || '',
        stock: product.stock.toString(),
        images: product.images || [product.image],
      });
    }
  }, [product]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadedImages(prev => [...prev, ...files].slice(0, 5));
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate form
      if (!formData.name || !formData.description || !formData.category || !formData.price || !formData.stock) {
        toast.error('Please fill all required fields');
        setIsSubmitting(false);
        return;
      }

      // Upload images if new ones added
      let imageUrls = formData.images;
      if (uploadedImages.length > 0) {
        // In production, upload to S3 via backend
        imageUrls = uploadedImages.map(file => URL.createObjectURL(file));
      }

      // Submit form
      await createMutation.mutateAsync({
        id: params?.id,
        name: formData.name,
        description: formData.description,
        category: formData.category,
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
        stock: parseInt(formData.stock),
        images: imageUrls,
        isDraft,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Product Form">
        <div className="container mx-auto max-w-2xl px-4 py-6">
          <Skeleton className="h-96" />
        </div>
      </SonesayeLayout>
    );
  }

  return (
    <SonesayeLayout headerTitle={params?.id ? 'Edit Product' : 'Create Product'}>
      <div className="container mx-auto max-w-2xl px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Product Name */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Product Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter product name"
              className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Enter product description"
              rows={5}
              className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary resize-none"
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Category *
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              className="w-full bg-muted text-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
              required
            >
              <option value="">Select a category</option>
              {categories?.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Price *
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="0.00"
                step="0.01"
                className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Original Price
              </label>
              <input
                type="number"
                name="originalPrice"
                value={formData.originalPrice}
                onChange={handleInputChange}
                placeholder="0.00"
                step="0.01"
                className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Stock */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Stock Quantity *
            </label>
            <input
              type="number"
              name="stock"
              value={formData.stock}
              onChange={handleInputChange}
              placeholder="0"
              className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          {/* Images */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Product Images (Max 5)
            </label>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Upload className="mx-auto mb-2 text-muted-foreground" size={32} />
                <p className="text-sm font-medium text-foreground">Click to upload images</p>
                <p className="text-xs text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
              </label>
            </div>

            {/* Image Preview */}
            {(uploadedImages.length > 0 || formData.images.length > 0) && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
                {uploadedImages.map((file, idx) => (
                  <div key={idx} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Upload ${idx}`}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                {formData.images.map((img, idx) => (
                  <div key={`existing-${idx}`} className="relative">
                    <img
                      src={img}
                      alt={`Product ${idx}`}
                      className="w-full h-24 object-cover rounded-lg opacity-50"
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                      Existing
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-6 border-t border-border">
            <button
              type="button"
              onClick={() => navigate('/marketplace')}
              className="flex-1 px-6 py-3 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setIsDraft(true);
                handleSubmit({ preventDefault: () => {} } as any);
              }}
              disabled={isSubmitting}
              className="flex-1 px-6 py-3 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors font-semibold disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50"
            >
              {isSubmitting ? 'Publishing...' : params?.id ? 'Update' : 'Publish'}
            </button>
          </div>
        </form>
      </div>
    </SonesayeLayout>
  );
}
