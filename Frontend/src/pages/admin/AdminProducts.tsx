import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Search, Eye, Ban, CheckCircle, Pencil, Trash2, Star } from 'lucide-react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from 'sonner';

const initialProducts = [
  { id: '1', name: 'Wireless Headphones Pro', shop: 'TechZone Store', price: 45000, stock: 23, status: 'Active', featured: true, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&h=100&fit=crop' },
  { id: '2', name: 'Smart Watch Series 5', shop: 'GadgetWorld', price: 85000, stock: 12, status: 'Active', featured: true, category: 'Electronics', image: 'https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=100&h=100&fit=crop' },
  { id: '3', name: 'Premium Leather Bag', shop: 'Fashion Hub', price: 32000, stock: 45, status: 'Active', featured: false, category: 'Fashion', image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&h=100&fit=crop' },
  { id: '4', name: 'Running Shoes Elite', shop: 'Sports Max', price: 28000, stock: 0, status: 'Out of Stock', featured: false, category: 'Sports', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&h=100&fit=crop' },
  { id: '5', name: 'Organic Face Cream', shop: 'Beauty Glow', price: 15000, stock: 67, status: 'Active', featured: true, category: 'Beauty', image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=100&h=100&fit=crop' },
  { id: '6', name: 'Bluetooth Speaker Mini', shop: 'TechZone Store', price: 18000, stock: 34, status: 'Pending', featured: false, category: 'Electronics', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=100&h=100&fit=crop' },
  { id: '7', name: 'Mechanical Keyboard RGB', shop: 'GadgetWorld', price: 25000, stock: 15, status: 'Active', featured: false, category: 'Electronics', image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=100&h=100&fit=crop' },
  { id: '8', name: 'Designer Sunglasses', shop: 'Fashion Hub', price: 12000, stock: 20, status: 'Active', featured: false, category: 'Fashion', image: 'https://images.unsplash.com/photo-1511499767390-90342f16b127?w=100&h=100&fit=crop' },
  { id: '9', name: 'Fitness Tracker', shop: 'Sports Max', price: 15000, stock: 50, status: 'Active', featured: true, category: 'Sports', image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=100&h=100&fit=crop' },
  { id: '10', name: 'Luxury Perfume', shop: 'Beauty Glow', price: 45000, stock: 10, status: 'Active', featured: false, category: 'Beauty', image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=100&h=100&fit=crop' },
  { id: '11', name: 'Gaming Mouse Wireless', shop: 'TechZone Store', price: 22000, stock: 18, status: 'Active', featured: false, category: 'Electronics', image: 'https://images.unsplash.com/photo-1527664557558-a2b352fc3961?w=100&h=100&fit=crop' },
  { id: '12', name: 'Denim Jacket', shop: 'Fashion Hub', price: 18000, stock: 25, status: 'Active', featured: false, category: 'Fashion', image: 'https://images.unsplash.com/photo-1523205771623-e0faa4d2813d?w=100&h=100&fit=crop' },
];

type Product = typeof initialProducts[0];

export default function AdminProducts() {
  const [products, setProducts] = useState(initialProducts);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', stock: '', category: '' });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.shop.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleFeatured = (id: string) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, featured: !p.featured } : p));
    toast.success('Featured status updated');
  };

  const openEdit = (p: Product) => {
    setEditForm({ name: p.name, price: String(p.price), stock: String(p.stock), category: p.category });
    setEditProduct(p);
  };

  const handleEditSave = () => {
    if (!editProduct) return;
    setProducts(prev => prev.map(p => p.id === editProduct.id ? { ...p, name: editForm.name, price: Number(editForm.price), stock: Number(editForm.stock), category: editForm.category } : p));
    setEditProduct(null);
    toast.success('Product updated');
  };

  const handleDelete = () => {
    if (!deleteProduct) return;
    setProducts(prev => prev.filter(p => p.id !== deleteProduct.id));
    setDeleteProduct(null);
    toast.success('Product removed');
  };

  const handleStatusChange = (id: string, status: string) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, status } : p));
    toast.success(`Product status changed to ${status}`);
  };

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Products</CardTitle>
            <CardDescription className="mt-1 text-xs">All products across vendor shops.</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products..." className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          {/* Report Link */}
          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              Product Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-10">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">Product</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Shop</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Price</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[8%]">Stock</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[10%]">Status</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[8%]">Featured</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[12%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product, index) => {
                  const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr key={product.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                      <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-sm overflow-hidden bg-muted border border-border shrink-0">
                            <img src={product.image} alt="" className="w-full h-full object-cover" />
                          </div>
                          <span className="text-xs font-medium text-primary truncate block">{product.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 overflow-hidden"><span className="block truncate">{product.shop}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 border-r border-border/20 whitespace-nowrap">₦{product.price.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 text-center">{product.stock}</td>
                      <td className="px-3 py-2.5 border-r border-border/20 text-center">
                        <Badge variant="outline" className={`text-[9px] ${product.status === 'Active' ? 'border-green-500 text-green-500' : product.status === 'Pending' ? 'border-yellow-500 text-yellow-500' : 'border-red-500 text-red-500'}`}>
                          {product.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 border-r border-border/20 text-center">
                        <button onClick={() => toggleFeatured(product.id)}>
                          <Star className={`h-4 w-4 ${product.featured ? 'fill-warning text-warning' : 'text-muted-foreground'}`} />
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => setViewProduct(product)}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500 hover:text-amber-700 hover:bg-amber-50" onClick={() => openEdit(product)}><Pencil className="h-3.5 w-3.5" /></Button>
                          {product.status === 'Pending' && <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500 hover:text-green-700 hover:bg-green-50" onClick={() => handleStatusChange(product.id, 'Active')}><CheckCircle className="h-3.5 w-3.5" /></Button>}
                          {product.status === 'Active' && <Button variant="ghost" size="icon" className="h-7 w-7 text-yellow-500 hover:text-yellow-700 hover:bg-yellow-50" onClick={() => handleStatusChange(product.id, 'Pending')}><Ban className="h-3.5 w-3.5" /></Button>}
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => setDeleteProduct(product)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginatedProducts.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-16">
                    <span className="text-sm text-muted-foreground italic">No products found.</span>
                  </td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/50 bg-slate-50/50">
                  <td className="px-4 py-3 text-[10px] font-semibold text-primary uppercase" colSpan={1}>Summary</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{products.length} Products</td>
                  <td colSpan={2}></td>
                  <td className="px-4 py-3 text-sm font-medium text-primary">{products.reduce((sum, p) => sum + p.stock, 0)} Units</td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block">
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Showing {paginatedProducts.length} of {filteredProducts.length} products</p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* View Dialog */}
      <Dialog open={!!viewProduct} onOpenChange={() => setViewProduct(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Product Details</DialogTitle></DialogHeader>
          {viewProduct && (
            <div className="space-y-3">
              <img src={viewProduct.image} alt="" className="w-full h-48 rounded-lg object-cover" />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-muted-foreground">Name</p><p className="font-medium">{viewProduct.name}</p></div>
                <div><p className="text-muted-foreground">Shop</p><p className="font-medium">{viewProduct.shop}</p></div>
                <div><p className="text-muted-foreground">Price</p><p className="font-medium">₦{viewProduct.price.toLocaleString()}</p></div>
                <div><p className="text-muted-foreground">Stock</p><p className="font-medium">{viewProduct.stock}</p></div>
                <div><p className="text-muted-foreground">Category</p><p className="font-medium">{viewProduct.category}</p></div>
                <div><p className="text-muted-foreground">Status</p><Badge variant="outline">{viewProduct.status}</Badge></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={() => setEditProduct(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Product</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Price (₦)</Label><Input type="number" value={editForm.price} onChange={e => setEditForm(p => ({ ...p, price: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Stock</Label><Input type="number" value={editForm.stock} onChange={e => setEditForm(p => ({ ...p, stock: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Category</Label><Input value={editForm.category} onChange={e => setEditForm(p => ({ ...p, category: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditProduct(null)}>Cancel</Button>
            <Button onClick={handleEditSave}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteProduct} onOpenChange={() => setDeleteProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Product</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to remove "{deleteProduct?.name}"? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
