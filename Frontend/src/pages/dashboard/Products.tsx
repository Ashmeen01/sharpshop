import { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  SlidersHorizontal, 
  Store, 
  X, 
  Upload, 
  ChevronRight,
  PackagePlus,
  ArrowLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { hexToColorName } from '@/lib/colorNames';

interface Product {
  id: number;
  name: string;
  category: number | string;
  category_name?: string;
  price: string;
  quantity: number | string;
  description: string;
  is_active: boolean;
  is_master_visible: boolean;
  vendor_id?: string;
  variants?: Array<{ size?: string; color?: string; quantity?: number }>;
  images: (string | { image: string })[];
  source?: string;
  colorConfig?: string[];
  sizeConfig?: Record<string, string>;
  videos?: File[];
  discount_percentage?: string;
}

interface Category {
  id: number;
  name: string;
}

interface Vendor {
  id: number;
  business_name: string;
  user_name: string;
}

interface ProductRow {
  id: string; // temporary frontend ID
  name: string;
  category: string;
  price: string;
  quantity: string;
  description: string;
  images: File[];
  videos: File[];
  is_active: boolean;
  is_master_visible: boolean;
  vendor_id?: string;
  variants?: string;
  colorConfig: string[];
  sizeConfig: Record<string, string>;
  discount: string;
}

export default function Products() {
  const { user } = useAuth();
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const ITEMS_PER_PAGE = 30;

  // Bulk Upload State
  const [rows, setRows] = useState<ProductRow[]>([
    { id: '1', name: '', category: '', price: '', quantity: '1', description: '', images: [], videos: [], is_active: true, is_master_visible: false, variants: '', colorConfig: [], sizeConfig: {}, discount: '0' }
  ]);
  const [submitting, setSubmitting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiCall('/products/vendor/?type=ecommerce', 'GET');
      setProductsList(data);
    } catch (error: unknown) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await apiCall('/products/categories/', 'GET');
      setCategories(data);
    } catch (error: unknown) {
      console.error('Failed to fetch categories');
    }
  }, []);

  const fetchVendors = useCallback(async () => {
    if (!user?.is_staff) return;
    try {
      const data = await apiCall('/vendors/admin/vendors/', 'GET');
      setVendors(data);
    } catch (error: unknown) {
      console.error('Failed to fetch vendors');
    }
  }, [user?.is_staff]);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchVendors();
  }, [fetchProducts, fetchCategories, fetchVendors]);

  const addRow = () => {
    setRows([...rows, { 
      id: Math.random().toString(36).substr(2, 9), 
      name: '', 
      category: '', 
      price: '', 
      quantity: '1', 
      description: '', 
      images: [], 
      videos: [],
      is_active: true,
      is_master_visible: false,
      variants: '',
      colorConfig: [],
      sizeConfig: {},
      discount: '0'
    }]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter(row => row.id !== id));
  };

  const updateRow = (id: string, field: keyof ProductRow, value: string | string[] | Record<string, string> | boolean | File[]) => {
    setRows(rows.map(row => row.id === id ? { ...row, [field]: value } : row));
  };

  const handleImageChange = (id: string, files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    setRows(rows.map(row => row.id === id ? { ...row, images: [...row.images, ...newFiles] } : row));
  };

  const handleVideoChange = (id: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setRows(rows.map(row => row.id === id ? { ...row, videos: [files[0]] } : row));
  };

  const removeVideo = (rowId: string) => {
    setRows(rows.map(row => row.id === rowId ? { ...row, videos: [] } : row));
  };

  const removeImage = (rowId: string, imageIndex: number) => {
    setRows(rows.map(row => {
      if (row.id === rowId) {
        const newImages = [...row.images];
        newImages.splice(imageIndex, 1);
        return { ...row, images: newImages };
      }
      return row;
    }));
  };

  const handleSubmitBulk = async () => {
    // Validation
    const invalid = rows.some(r => !r.name || !r.price || !r.quantity || !r.category);
    if (invalid) {
      toast.error('Please fill in all required fields for each row');
      return;
    }
    
    const missingImages = rows.some(r => r.images.length === 0);
    if (missingImages) {
      toast.error('Please upload at least one image for each product');
      return;
    }

    setSubmitting(true);
    let successCount = 0;
    let failCount = 0;

    for (const row of rows) {
      try {
        const formData = new FormData();
        formData.append('name', row.name);
        formData.append('category', row.category);
        formData.append('price', row.price);
        formData.append('quantity', row.quantity);
        formData.append('description', row.description);
        formData.append('is_active', String(row.is_active));
        formData.append('is_master_visible', String(row.is_master_visible));
        formData.append('discount_percentage', row.discount || '0');
        formData.append('product_type', 'ecommerce');
        if (row.vendor_id) {
          formData.append('vendor', row.vendor_id);
        }
        
        let variantsStr = '';
        const sizeConfig = row.sizeConfig || {};
        const sizeKeys = Object.keys(sizeConfig);
        const colors = (row.colorConfig && row.colorConfig.length > 0) ? row.colorConfig : [];
        
        const variants = [];
        if (sizeKeys.length > 0) {
          const totalCombos = sizeKeys.length * Math.max(1, colors.length);
          const qtyPerCombo = Math.max(1, Math.floor(parseInt(row.quantity || '1') / totalCombos));
          
          sizeKeys.forEach(size => {
            const dim = sizeConfig[size];
            const sizeLabel = dim ? `${size} (${dim})` : size;
            if (colors.length > 0) {
              colors.forEach(color => variants.push(`${sizeLabel},${hexToColorName(color)},${qtyPerCombo}`));
            } else {
              variants.push(`${sizeLabel},,${qtyPerCombo}`);
            }
          });
        } else if (colors.length > 0) {
          const qtyPerColor = Math.max(1, Math.floor(parseInt(row.quantity || '1') / colors.length));
          colors.forEach(color => variants.push(`Standard,${hexToColorName(color)},${qtyPerColor}`));
        }
        variantsStr = variants.join(';');

        if (variantsStr) {
          formData.append('variants', variantsStr);
        } else if (row.variants) {
          formData.append('variants', row.variants);
        }
        
        row.images.forEach((file) => {
          formData.append('images', file);
        });
        if (row.videos && row.videos.length > 0) {
          formData.append('videos', row.videos[0]);
        }

        await apiCall('/products/create/', 'POST', formData); // removed true
        successCount++;
      } catch (error) {
        console.error(`Failed to upload ${row.name}`, error);
        failCount++;
      }
    }

    setSubmitting(false);
    if (successCount > 0) {
      toast.success(`${successCount} products uploaded successfully`);
      setIsAddOpen(false);
      setRows([{ id: '1', name: '', category: '', price: '', quantity: '1', description: '', images: [], videos: [], is_active: true, is_master_visible: false, variants: '', colorConfig: [], sizeConfig: {}, discount: '0' }]);
      fetchProducts();
    }
    if (failCount > 0) {
      toast.error(`${failCount} products failed to upload`);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await apiCall(`/marketplace/manage/products/${id}/`, 'DELETE');
      toast.success('Product deleted');
      fetchProducts();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete product');
    }
  };

  const handleEdit = (product: Product) => {
    const sizeConfig: Record<string, string> = {};
    const colorSet = new Set<string>();
    
    if (product.variants && Array.isArray(product.variants)) {
      product.variants.forEach((v: { size?: string; color?: string }) => {
        if (v.size && v.size !== 'Standard') {
          const match = v.size.match(/^([^\\(]+)\s*(?:\((.*)\))?$/);
          if (match) {
            const baseSize = match[1].trim();
            const dim = match[2] ? match[2].trim() : '';
            sizeConfig[baseSize] = dim;
          } else {
            sizeConfig[v.size] = '';
          }
        }
        if (v.color && v.color !== '#000000') colorSet.add(v.color);
      });
    }

    setEditingProduct({
      id: product.id,
      name: product.name,
      category: product.category || '',
      price: product.price,
      quantity: product.quantity.toString(),
      description: product.description || '',
      is_active: product.is_active,
      is_master_visible: product.is_master_visible,
      colorConfig: Array.from(colorSet),
      sizeConfig,
      images: product.images || [],
      videos: [],
      discount_percentage: product.discount_percentage?.toString() || '0'
    });
    setIsEditOpen(true);
  };

  const updateEditProduct = (field: string, value: string | string[] | Record<string, string> | boolean | File[]) => {
    setEditingProduct((prev: Product | null) => prev ? ({ ...prev, [field]: value }) : null);
  };

  const handleUpdateProduct = async () => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', editingProduct.name);
      if (editingProduct.category) {
        formData.append('category', String(editingProduct.category));
      }
      formData.append('price', String(editingProduct.price));
      formData.append('quantity', String(editingProduct.quantity ?? 0));
      formData.append('description', editingProduct.description || '');
      formData.append('is_active', String(editingProduct.is_active));
      formData.append('is_master_visible', String(editingProduct.is_master_visible));
      formData.append('discount_percentage', editingProduct.discount_percentage || '0');

      let variantsStr = '';
      const sizeConfig = editingProduct.sizeConfig || {};
      const sizeKeys = Object.keys(sizeConfig);
      const colors = (editingProduct.colorConfig && editingProduct.colorConfig.length > 0) ? editingProduct.colorConfig : [];
      
      const variants = [];
      if (sizeKeys.length > 0) {
        const totalCombos = sizeKeys.length * Math.max(1, colors.length);
        const qtyPerCombo = Math.max(1, Math.floor(parseInt(String(editingProduct.quantity || '1')) / totalCombos));
        
        sizeKeys.forEach(size => {
          const dim = sizeConfig[size];
          const sizeLabel = dim ? `${size} (${dim})` : size;
          if (colors.length > 0) {
            colors.forEach((color: string) => variants.push(`${sizeLabel},${hexToColorName(color)},${qtyPerCombo}`));
          } else {
            variants.push(`${sizeLabel},,${qtyPerCombo}`);
          }
        });
      } else if (colors.length > 0) {
        const qtyPerColor = Math.max(1, Math.floor(parseInt(String(editingProduct.quantity || '1')) / colors.length));
        colors.forEach((color: string) => variants.push(`Standard,${hexToColorName(color)},${qtyPerColor}`));
      }
      variantsStr = variants.join(';');

      if (variantsStr) {
        formData.append('variants', variantsStr);
      }
      
      if (editingProduct.videos && editingProduct.videos.length > 0) {
        formData.append('videos', editingProduct.videos[0]);
      }
      
      await apiCall(`/products/${editingProduct.id}/update/`, 'PUT', formData);
      toast.success('Product updated successfully');
      setIsEditOpen(false);
      fetchProducts();
    } catch (error) {
      toast.error('Failed to update product');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = (Array.isArray(productsList) ? productsList : []).filter(product =>
    (product.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (product.category_name?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const totalProducts = (Array.isArray(productsList) ? productsList : []).length;
  const totalStockValue = (Array.isArray(productsList) ? productsList : []).reduce((acc, curr) => acc + (parseFloat(curr.price) * (typeof curr.quantity === 'string' ? parseFloat(curr.quantity) : curr.quantity)), 0);
  const lowStockCount = (Array.isArray(productsList) ? productsList : []).filter(p => Number(p.quantity) <= 5).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
      <div className="flex flex-col items-center justify-center space-y-4 pt-4">
        <a 
          href="#" 
          target="_blank" 
          rel="noopener noreferrer"
          className="group hover:scale-105 transition-all duration-300 text-center cursor-pointer"
        >
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Product Inventory</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Inventory Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 w-full lg:w-auto">
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                    >
                      <PackagePlus className="h-4 w-4" />
                      <span className="text-[11px] font-black uppercase tracking-widest">Add New Items</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[95vw] md:max-w-4xl max-h-[90vh] overflow-y-auto p-0 border-none bg-secondary/20 rounded-[2.5rem] shadow-2xl">
                    <div className="bg-white p-8 rounded-t-[2.5rem] sticky top-0 z-10 border-b border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/5 rounded-2xl">
                          <PackagePlus className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <DialogTitle className="text-2xl font-light text-primary tracking-tight">Bulk Product Upload</DialogTitle>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Inventory Scalability Protocol</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-8 space-y-6">
                      {rows.map((row, index) => (
                        <Card key={row.id} className="border-slate-100 shadow-sm relative overflow-visible rounded-[2rem] bg-white/80 backdrop-blur-sm">
                          <CardHeader className="py-4 px-8 bg-slate-50/50 flex flex-row items-center justify-between border-b border-slate-100 rounded-t-[2rem]">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline" className="h-7 w-7 rounded-xl p-0 flex items-center justify-center font-black text-[10px] border-primary text-primary bg-white">
                                {index + 1}
                              </Badge>
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Inventory Specification</span>
                            </div>
                            {rows.length > 1 && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all" 
                                onClick={() => removeRow(row.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </CardHeader>
                    <CardContent className="p-4 space-y-4">
                      {/* Row Inputs */}
                      {user?.is_staff && (
                        <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-border/40 space-y-1.5">
                          <Label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2">
                            <Store className="h-3 w-3" /> Assign to Vendor *
                          </Label>
                          <select 
                            className="w-full h-10 px-3 rounded-md border border-border/40 bg-white text-sm focus:ring-1 focus:ring-primary font-bold text-primary"
                            value={row.vendor_id || ''}
                            onChange={e => updateRow(row.id, 'vendor_id', e.target.value)}
                          >
                            <option value="">Select Vendor Account</option>
                            {vendors.map(v => <option key={v.id} value={v.id}>{v.business_name || v.user_name}</option>)}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Product Name *</Label>
                          <Input 
                            value={row.name}
                            onChange={e => updateRow(row.id, 'name', e.target.value)}
                            placeholder="e.g. Nike Air Max"
                            className="bg-slate-50 border-border/40 focus:bg-white transition-all h-10 font-bold text-primary"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Category *</Label>
                          <select 
                            className="w-full h-10 px-3 rounded-md border border-border/40 bg-slate-50 text-sm focus:ring-1 focus:ring-primary font-bold text-primary"
                            value={row.category}
                            onChange={e => updateRow(row.id, 'category', e.target.value)}
                          >
                            <option value="">Select Category</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Qty *</Label>
                          <Input 
                            type="number"
                            value={row.quantity}
                            onChange={e => updateRow(row.id, 'quantity', e.target.value)}
                            className="bg-slate-50 border-border/40 h-10 font-black"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Price (₦) *</Label>
                          <Input 
                            type="number"
                            value={row.price}
                            onChange={e => updateRow(row.id, 'price', e.target.value)}
                            placeholder="0"
                            className="bg-slate-50 border-border/40 h-10 font-black"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Discount %</Label>
                          <Input 
                            type="number"
                            value={row.discount}
                            onChange={e => updateRow(row.id, 'discount', e.target.value)}
                            placeholder="0"
                            className="bg-slate-50 border-border/40 h-10 font-black text-destructive"
                          />
                        </div>
                      </div>

                      <div className="mt-6 mb-2">
                        <Label className="text-xs font-black uppercase text-primary">Product Variants Configuration</Label>
                        <p className="text-[10px] text-muted-foreground">Select a custom color mix and configure specific sizes and dimensions.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-50 p-4 rounded-xl border border-border/40 shadow-inner">
                        <div className="md:col-span-3 space-y-3">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Color Mix (RGB)</Label>
                          <div className="flex flex-wrap items-center gap-2">
                            {(row.colorConfig || []).map((color: string, idx: number) => (
                              <div 
                                key={idx}
                                title={hexToColorName(color)}
                                className="group relative flex flex-col items-center gap-0.5"
                              >
                                <div
                                  className="h-8 w-8 rounded-full border-2 border-white shadow-md cursor-default"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="text-[9px] font-bold text-slate-500 max-w-[52px] text-center leading-tight truncate">
                                  {hexToColorName(color)}
                                </span>
                                <button 
                                  onClick={() => {
                                    const newColors = [...row.colorConfig];
                                    newColors.splice(idx, 1);
                                    updateRow(row.id, 'colorConfig', newColors);
                                  }}
                                  className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <div className="relative flex flex-col items-center gap-0.5">
                              <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-dashed" type="button">
                                <Plus className="h-4 w-4" />
                              </Button>
                              <span className="text-[9px] font-bold text-slate-400">Add</span>
                              <input 
                                type="color" 
                                value="#000000"
                                onChange={(e) => {
                                  const newColors = [...(row.colorConfig || [])];
                                  if (!newColors.includes(e.target.value)) {
                                    newColors.push(e.target.value);
                                    updateRow(row.id, 'colorConfig', newColors);
                                  }
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-9 space-y-3">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Available Sizes & Dimensions</Label>
                          <div className="flex flex-wrap gap-3">
                            {['S', 'M', 'L', 'X', 'XL', 'XXL'].map(size => {
                              const sizeConfig = row.sizeConfig || {};
                              const isSelected = sizeConfig[size] !== undefined;
                              return (
                                <div key={size} className={`flex flex-col gap-2 p-2.5 rounded-xl border transition-all w-[110px] ${isSelected ? 'bg-white border-primary shadow-md ring-1 ring-primary/20' : 'bg-transparent border-border/40 hover:bg-white hover:border-border/80'}`}>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newSizes = { ...sizeConfig };
                                        if (isSelected) {
                                          delete newSizes[size];
                                        } else {
                                          newSizes[size] = '';
                                        }
                                        updateRow(row.id, 'sizeConfig', newSizes);
                                      }}
                                      className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-black transition-all ${isSelected ? 'bg-primary text-white shadow-inner scale-110' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
                                    >
                                      {size}
                                    </button>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{isSelected ? 'Active' : 'Enable'}</span>
                                  </div>
                                  {isSelected && (
                                    <div className="space-y-1 animate-in fade-in slide-in-from-top-1 duration-200">
                                      <Input
                                        placeholder="e.g. 20 inches"
                                        value={sizeConfig[size] || ''}
                                        onChange={(e) => {
                                          const newSizes = { ...sizeConfig };
                                          newSizes[size] = e.target.value;
                                          updateRow(row.id, 'sizeConfig', newSizes);
                                        }}
                                        className="h-7 text-[10px] bg-slate-50"
                                      />
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-6">
                        <div className="md:col-span-8 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Description</Label>
                          <Textarea 
                            value={row.description}
                            onChange={e => updateRow(row.id, 'description', e.target.value)}
                            placeholder="Tell customers more about this item..."
                            className="bg-slate-50 border-border/40 h-20 resize-none font-medium"
                          />
                        </div>
                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Master Marketplace</Label>
                          <div className="flex items-center gap-2 h-10">
                             <Checkbox 
                               id={`master-${row.id}`} 
                               checked={row.is_master_visible} 
                               onCheckedChange={(checked) => updateRow(row.id, 'is_master_visible', !!checked)}
                             />
                             <Label htmlFor={`master-${row.id}`} className="text-xs font-bold text-muted-foreground cursor-pointer">Show in Master Shop</Label>
                          </div>
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Media</Label>
                          <div className="grid grid-cols-3 gap-2">
                            {row.images.map((img, idx) => (
                              <div key={idx} className="relative aspect-square rounded-lg border border-dashed border-border overflow-hidden bg-slate-50 group">
                                <img 
                                  src={URL.createObjectURL(img)} 
                                  className="w-full h-full object-cover" 
                                  alt="preview" 
                                />
                                <button 
                                  onClick={() => removeImage(row.id, idx)}
                                  className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                                >
                                  <Trash2 className="h-4 w-4 text-white" />
                                </button>
                              </div>
                            ))}
                            {row.videos && row.videos.length > 0 && (
                              <div className="relative aspect-square rounded-lg border border-dashed border-border overflow-hidden bg-slate-50 group">
                                <video src={URL.createObjectURL(row.videos[0])} className="w-full h-full object-cover" />
                                <div className="absolute top-1 left-1 bg-black/60 text-white text-[8px] px-1 rounded">VIDEO</div>
                                <button 
                                  onClick={() => removeVideo(row.id)}
                                  className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                                >
                                  <Trash2 className="h-4 w-4 text-white" />
                                </button>
                              </div>
                            )}
                            <label className="aspect-square rounded-lg border-2 border-dashed border-border/60 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group">
                              <Upload className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                              <span className="text-[8px] font-black uppercase tracking-tighter mt-1 text-center">Add<br/>Image</span>
                              <input 
                                type="file" 
                                multiple 
                                accept="image/*" 
                                className="hidden" 
                                onChange={e => handleImageChange(row.id, e.target.files)}
                              />
                            </label>
                            {(!row.videos || row.videos.length === 0) && (
                              <label className="aspect-square rounded-lg border-2 border-dashed border-border/60 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group">
                                <Upload className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                <span className="text-[8px] font-black uppercase tracking-tighter mt-1 text-center">Add<br/>Video</span>
                                <input 
                                  type="file" 
                                  accept="video/*,video/mp4,video/x-m4v,video/quicktime,video/x-msvideo,video/x-matroska,.mkv,.mov,.avi,.wmv,.flv,.webm,.mp4" 
                                  className="hidden" 
                                  onChange={e => handleVideoChange(row.id, e.target.files)}
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/30">
                  <Button 
                    variant="outline" 
                    onClick={addRow}
                    className="w-full sm:w-auto font-black border-primary text-primary hover:bg-primary/5 flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" /> Add Another Row
                  </Button>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Button 
                      variant="ghost" 
                      onClick={() => setIsAddOpen(false)}
                      className="flex-1 sm:flex-none font-bold text-muted-foreground"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSubmitBulk}
                      disabled={submitting}
                      className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 font-black px-8 shadow-lg shadow-primary/20"
                    >
                      {submitting ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Upload All ({rows.length})
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* EDIT DIALOG */}
          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogContent className="max-w-[95vw] md:max-w-4xl max-h-[90vh] overflow-y-auto p-0 border-none bg-secondary/20 rounded-[2.5rem] shadow-2xl">
              <div className="bg-white p-8 rounded-t-[2.5rem] sticky top-0 z-10 border-b border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/5 rounded-2xl">
                    <Edit className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-light text-primary tracking-tight">Edit Product</DialogTitle>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Update Product Information</p>
                  </div>
                </div>
              </div>

              {editingProduct && (
                <div className="p-8 space-y-6">
                  <Card className="border-slate-100 shadow-sm relative overflow-visible rounded-[2rem] bg-white/80 backdrop-blur-sm">
                    <CardContent className="p-4 space-y-4 pt-6">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Product Name *</Label>
                          <Input 
                            value={editingProduct.name}
                            onChange={e => updateEditProduct('name', e.target.value)}
                            placeholder="e.g. Nike Air Max"
                            className="bg-slate-50 border-border/40 focus:bg-white transition-all h-10 font-bold text-primary"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Category *</Label>
                          <select 
                            className="w-full h-10 px-3 rounded-md border border-border/40 bg-slate-50 text-sm focus:ring-1 focus:ring-primary font-bold text-primary"
                            value={editingProduct.category}
                            onChange={e => updateEditProduct('category', e.target.value)}
                          >
                            <option value="">Select Category</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Qty *</Label>
                          <Input 
                            type="number"
                            value={editingProduct.quantity}
                            onChange={e => updateEditProduct('quantity', e.target.value)}
                            className="bg-slate-50 border-border/40 h-10 font-black"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Price (₦) *</Label>
                          <Input 
                            type="number"
                            value={editingProduct.price}
                            onChange={e => updateEditProduct('price', e.target.value)}
                            placeholder="0"
                            className="bg-slate-50 border-border/40 h-10 font-black"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Discount %</Label>
                          <Input 
                            type="number"
                            value={editingProduct.discount_percentage}
                            onChange={e => updateEditProduct('discount_percentage', e.target.value)}
                            placeholder="0"
                            className="bg-slate-50 border-border/40 h-10 font-black text-destructive"
                          />
                        </div>
                      </div>

                      <div className="mt-6 mb-2">
                        <Label className="text-xs font-black uppercase text-primary">Product Variants Configuration</Label>
                        <p className="text-[10px] text-muted-foreground">Select a custom color mix and configure specific sizes and dimensions.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-50 p-4 rounded-xl border border-border/40 shadow-inner">
                        <div className="md:col-span-3 space-y-3">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Color Mix (RGB)</Label>
                          <div className="flex flex-wrap items-center gap-2">
                            {(editingProduct.colorConfig || []).map((color: string, idx: number) => (
                              <div 
                                key={idx}
                                title={hexToColorName(color)}
                                className="group relative flex flex-col items-center gap-0.5"
                              >
                                <div
                                  className="h-8 w-8 rounded-full border-2 border-white shadow-md cursor-default"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="text-[9px] font-bold text-slate-500 max-w-[52px] text-center leading-tight truncate">
                                  {hexToColorName(color)}
                                </span>
                                <button 
                                  onClick={() => {
                                    const newColors = [...editingProduct.colorConfig!];
                                    newColors.splice(idx, 1);
                                    updateEditProduct('colorConfig', newColors);
                                  }}
                                  className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <div className="relative flex flex-col items-center gap-0.5">
                              <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-dashed" type="button">
                                <Plus className="h-4 w-4" />
                              </Button>
                              <span className="text-[9px] font-bold text-slate-400">Add</span>
                              <input 
                                type="color" 
                                value="#000000"
                                onChange={(e) => {
                                  const newColors = [...(editingProduct.colorConfig || [])];
                                  if (!newColors.includes(e.target.value)) {
                                    newColors.push(e.target.value);
                                    updateEditProduct('colorConfig', newColors);
                                  }
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-9 space-y-3">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Available Sizes & Dimensions</Label>
                          <div className="flex flex-wrap gap-3">
                            {['S', 'M', 'L', 'X', 'XL', 'XXL'].map(size => {
                              const sizeConfig = editingProduct.sizeConfig || {};
                              const isSelected = sizeConfig[size] !== undefined;
                              return (
                                <div key={size} className={`flex flex-col gap-2 p-2.5 rounded-xl border transition-all w-[110px] ${isSelected ? 'bg-white border-primary shadow-md ring-1 ring-primary/20' : 'bg-transparent border-border/40 hover:bg-white hover:border-border/80'}`}>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newSizes = { ...sizeConfig };
                                        if (isSelected) {
                                          delete newSizes[size];
                                        } else {
                                          newSizes[size] = '';
                                        }
                                        updateEditProduct('sizeConfig', newSizes);
                                      }}
                                      className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-black transition-all ${isSelected ? 'bg-primary text-white shadow-inner scale-110' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
                                    >
                                      {size}
                                    </button>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{isSelected ? 'Active' : 'Enable'}</span>
                                  </div>
                                  {isSelected && (
                                    <div className="space-y-1 animate-in fade-in slide-in-from-top-1 duration-200">
                                      <Input
                                        placeholder="e.g. 20 inches"
                                        value={sizeConfig[size] || ''}
                                        onChange={(e) => {
                                          const newSizes = { ...sizeConfig };
                                          newSizes[size] = e.target.value;
                                          updateEditProduct('sizeConfig', newSizes);
                                        }}
                                        className="h-7 text-[10px] bg-slate-50"
                                      />
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-6">
                        <div className="md:col-span-8 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Description</Label>
                          <Textarea 
                            value={editingProduct.description}
                            onChange={e => updateEditProduct('description', e.target.value)}
                            placeholder="Tell customers more about this item..."
                            className="bg-slate-50 border-border/40 h-20 resize-none font-medium"
                          />
                        </div>
                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Status & Visibility</Label>
                          <div className="flex items-center gap-2 h-8">
                             <Checkbox 
                               id={`edit-master`} 
                               checked={editingProduct.is_master_visible} 
                               onCheckedChange={(checked) => updateEditProduct('is_master_visible', !!checked)}
                             />
                             <Label htmlFor={`edit-master`} className="text-xs font-bold text-muted-foreground cursor-pointer">Show in Master Shop</Label>
                          </div>
                          <div className="flex items-center gap-2 h-8">
                             <Checkbox 
                               id={`edit-active`} 
                               checked={editingProduct.is_active} 
                               onCheckedChange={(checked) => updateEditProduct('is_active', !!checked)}
                             />
                             <Label htmlFor={`edit-active`} className="text-xs font-bold text-muted-foreground cursor-pointer">Product is Active</Label>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/30">
                    <Button 
                      variant="ghost" 
                      onClick={() => setIsEditOpen(false)}
                      className="font-bold text-muted-foreground"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleUpdateProduct}
                      disabled={submitting}
                      className="bg-primary hover:bg-primary/90 font-black px-8 shadow-lg shadow-primary/20"
                    >
                      {submitting ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Update Product
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Marketplace Value</span>
                  <span className="text-xl font-light text-primary tracking-tight">₦{totalStockValue.toLocaleString()}</span>
                </div>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Stock Alerts</span>
                  <span className={`text-xl font-light tracking-tight ${lowStockCount > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                    {lowStockCount} Low
                  </span>
                </div>
              </div>

              {/* STATS & PAGINATION (STANDARD STYLE) */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                  {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <Button 
                        key={page} 
                        variant={currentPage === page ? 'default' : 'outline'} 
                        size="sm" 
                        className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`}
                        onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      >
                        {page}
                      </Button>
                    );
                  })}
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Synchronizing <span className="text-slate-900 font-semibold">{filteredProducts.length}</span> active variants
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter catalog by product name or category..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Stock Integrity: {((totalProducts - lowStockCount) / (totalProducts || 1) * 100).toFixed(0)}% Optimal</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1100px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase w-[30%]">Product Specifications</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase w-[15%]">Classification</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase w-[12%]">Unit Price</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase w-[12%]">Inventory</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase w-[15%]">Visibility</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 text-center uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-8 w-8 animate-spin rounded-full border-[2px] border-primary border-t-transparent" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Catalog synchronization...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginatedProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <SlidersHorizontal className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">Inventory catalog is empty</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedProducts.map((product, index) => (
                      <TableRow key={product.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                        <TableCell className="px-4 py-4 border-r border-slate-100">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0 shadow-sm group-hover:scale-110 transition-transform">
                              {product.images && product.images.length > 0 ? (
                                <img
                                  src={typeof product.images[0] === 'string' ? product.images[0] : (product.images[0] as { image: string }).image}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Store className="h-5 w-5 text-slate-200" />
                                </div>
                              )}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-normal text-slate-900 text-xs truncate block">{product.name}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Badge variant="outline" className="text-[8px] px-1 h-3.5 font-bold uppercase tracking-tight bg-slate-50 border-slate-200 text-slate-400 shrink-0">
                                  {product.source}
                                </Badge>
                                <span className="text-[9px] font-medium text-slate-300 truncate">SKU-{product.id}</span>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4 border-r border-slate-100">
                          <Badge variant="secondary" className="bg-slate-100 text-slate-500 font-semibold uppercase text-[9px] tracking-widest border-none">
                            {product.category_name}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-4 border-r border-slate-100 font-normal text-slate-900 text-xs">
                          ₦{parseFloat(product.price).toLocaleString()}
                        </TableCell>
                        <TableCell className="px-4 py-4 border-r border-slate-100">
                          <div className="flex flex-col">
                            <span className={`text-xs font-normal ${Number(product.quantity) <= 5 ? 'text-red-500' : 'text-slate-600'}`}>
                              {product.quantity} Units
                            </span>
                            {Number(product.quantity) <= 5 && (
                              <span className="text-[8px] font-black uppercase text-red-500 tracking-widest mt-0.5">Low Stock Alert</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4 border-r border-slate-100">
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-2">
                              <div className={`h-1.5 w-1.5 rounded-full ${product.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{product.is_active ? 'Active' : 'Archived'}</span>
                            </div>
                            {product.is_master_visible && (
                              <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black w-fit h-4 tracking-tighter">
                                MASTER HUB
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => handleEdit(product)} className="text-primary hover:text-primary/80 transition-colors p-1.5 hover:bg-primary/5 rounded-full">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleDelete(product.id)} className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Aggregated Catalog: {totalProducts} items verified
              </div>
              <div className="flex items-center gap-1 ml-auto">
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <Button 
                      key={page} 
                      variant={currentPage === page ? 'default' : 'outline'} 
                      size="sm" 
                      className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500'}`}
                      onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    >
                      {page}
                    </Button>
                  );
                })}
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Global Upload Loader Overlay */}
      {submitting && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex flex-col items-center justify-center text-white">
          <div className="h-16 w-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-6 shadow-[0_0_20px_rgba(var(--primary),0.5)]" />
          <h2 className="text-2xl font-black uppercase tracking-widest animate-pulse">Processing Media...</h2>
          <p className="text-sm font-bold text-white/70 mt-3 max-w-xs text-center leading-relaxed">
            Please wait while we trim and optimize your videos for the marketplace.
          </p>
          <div className="mt-8 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
          </div>
        </div>
      )}
    </div>
  );
}
