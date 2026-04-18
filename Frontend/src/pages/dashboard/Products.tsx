import { useState, useEffect } from 'react';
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
import { useAuth } from '@/hooks/useAuth';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface ProductRow {
  id: string; // temporary frontend ID
  name: string;
  category: string;
  price: string;
  quantity: string;
  description: string;
  images: File[];
  is_active: boolean;
  vendor_id?: string;
}

export default function Products() {
  const { user } = useAuth();
  const [productsList, setProductsList] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [vendors, setVendors] = useState<any[]>([]);
  const itemsPerPage = 10;

  // Bulk Upload State
  const [rows, setRows] = useState<ProductRow[]>([
    { id: '1', name: '', category: '', price: '', quantity: '1', description: '', images: [], is_active: true }
  ]);
  const [submitting, setSubmitting] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      // Use the new products app endpoint
      const data = await apiCall('/products/vendor/', 'GET');
      setProductsList(data);
    } catch (error) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await apiCall('/products/categories/', 'GET');
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch categories');
    }
  };

  const fetchVendors = async () => {
    if (!user?.is_staff) return;
    try {
      const data = await apiCall('/vendors/admin/vendors/', 'GET');
      setVendors(data);
    } catch (error) {
      console.error('Failed to fetch vendors');
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchVendors();
  }, [user]);

  const addRow = () => {
    setRows([...rows, { 
      id: Math.random().toString(36).substr(2, 9), 
      name: '', 
      category: '', 
      price: '', 
      quantity: '1', 
      description: '', 
      images: [], 
      is_active: true 
    }]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter(row => row.id !== id));
  };

  const updateRow = (id: string, field: keyof ProductRow, value: any) => {
    setRows(rows.map(row => row.id === id ? { ...row, [field]: value } : row));
  };

  const handleImageChange = (id: string, files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    setRows(rows.map(row => row.id === id ? { ...row, images: [...row.images, ...newFiles] } : row));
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
        if (row.vendor_id) {
          formData.append('vendor', row.vendor_id);
        }
        
        row.images.forEach((file) => {
          formData.append('images', file);
        });

        await apiCall('/products/create/', 'POST', formData, true); // true for isFormData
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
      setRows([{ id: '1', name: '', category: '', price: '', quantity: '1', description: '', images: [], is_active: true }]);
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
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  const filteredProducts = (productsList || []).filter(product =>
    product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.category_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      {/* Header with Search and Add */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-primary tracking-tight">Product Inventory</h2>
          <p className="text-sm text-muted-foreground font-medium">Manage your shop items and bulk upload new products.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search inventory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full sm:w-[250px] bg-white border-border/50"
            />
          </div>
          
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                <PackagePlus className="h-4 w-4 mr-2" />
                Add New Items
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] md:max-w-4xl max-h-[90vh] overflow-y-auto p-0 border-none bg-secondary/20">
              <div className="bg-white p-6 rounded-t-lg sticky top-0 z-10 border-b">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <PackagePlus className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-black text-primary">Bulk Product Upload</DialogTitle>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">Add one or more products to your shop</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {rows.map((row, index) => (
                  <Card key={row.id} className="border border-border/50 shadow-sm relative overflow-visible">
                    <CardHeader className="py-3 px-4 bg-slate-50/50 flex flex-row items-center justify-between border-b border-border/30">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="h-5 w-5 rounded-full p-0 flex items-center justify-center font-bold">
                          {index + 1}
                        </Badge>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Product Details</span>
                      </div>
                      {rows.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-destructive hover:bg-destructive/10" 
                          onClick={() => removeRow(row.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                      {/* Row Inputs */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-5 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Product Name *</Label>
                          <Input 
                            value={row.name}
                            onChange={e => updateRow(row.id, 'name', e.target.value)}
                            placeholder="e.g. Nike Air Max"
                            className="bg-slate-50 border-border/40 focus:bg-white transition-all h-10 font-bold text-primary"
                          />
                        </div>
                        {user?.is_staff && (
                          <div className="md:col-span-3 space-y-1.5">
                            <Label className="text-[10px] font-bold uppercase text-muted-foreground">Vendor *</Label>
                            <select 
                              className="w-full h-10 px-3 rounded-md border border-border/40 bg-slate-50 text-sm focus:ring-1 focus:ring-primary font-bold text-primary"
                              value={row.vendor_id || ''}
                              onChange={e => updateRow(row.id, 'vendor_id', e.target.value)}
                            >
                              <option value="">Select Vendor</option>
                              {vendors.map(v => <option key={v.id} value={v.id}>{v.business_name}</option>)}
                            </select>
                          </div>
                        )}
                        <div className={user?.is_staff ? "md:col-span-4 space-y-1.5" : "md:col-span-3 space-y-1.5"}>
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
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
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
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Images</Label>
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
                            <label className="aspect-square rounded-lg border-2 border-dashed border-border/60 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group">
                              <Upload className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                              <span className="text-[8px] font-black uppercase tracking-tighter mt-1">Upload</span>
                              <input 
                                type="file" 
                                multiple 
                                accept="image/*" 
                                className="hidden" 
                                onChange={e => handleImageChange(row.id, e.target.files)}
                              />
                            </label>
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
        </div>
      </div>

      {/* Main Inventory Card */}
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500 py-4 pl-6">Product Details</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Category</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Price (₦)</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Inventory</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Visibility</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500 text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Loading Catalog...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20">
                      <div className="flex flex-col items-center gap-2">
                        <PackagePlus className="h-10 w-10 text-muted-foreground/30" />
                        <span className="text-sm font-bold text-muted-foreground italic">No products in your catalog yet.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedProducts.map(product => (
                    <TableRow key={product.id} className="group hover:bg-slate-50/30 transition-colors">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-border/40 shrink-0 shadow-sm">
                            {product.images && product.images.length > 0 ? (
                              <img src={product.images[0].image} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Store className="h-5 w-5 text-slate-300" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-black text-primary leading-tight">{product.name}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Badge variant="outline" className="text-[8px] px-1 h-4 font-black uppercase tracking-tighter bg-slate-50">
                                {product.source}
                              </Badge>
                              <span className="text-[10px] font-bold text-muted-foreground">ID: {product.id}</span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-slate-100 text-slate-700 font-bold uppercase text-[9px]">
                          {product.category_name}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-black text-slate-900">
                        ₦{parseFloat(product.price).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className={`text-sm font-black ${product.quantity <= 5 ? 'text-destructive' : 'text-slate-700'}`}>
                            {product.quantity} Units
                          </span>
                          {product.quantity <= 5 && (
                            <span className="text-[8px] font-black uppercase text-destructive tracking-widest">Critically Low</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${product.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span className="text-[10px] font-bold uppercase">{product.is_active ? 'Public' : 'Hidden'}</span>
                          </div>
                          {product.is_master_visible && (
                            <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black w-fit h-4">
                              MASTER SHOP
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10" onClick={() => handleEdit(product)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive hover:bg-destructive/10" 
                            onClick={() => handleDelete(product.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-border/40">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  {[...Array(totalPages)].map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink 
                        onClick={() => setCurrentPage(i + 1)}
                        isActive={currentPage === i + 1}
                        className="cursor-pointer font-bold"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
