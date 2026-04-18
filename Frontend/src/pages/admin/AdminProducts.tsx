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
      {/* Header Removed */}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" placeholder="Search products..." />
        </div>
      </div>
      {/* Stats Cards Removed */}

      <Card>
        <CardHeader className="hidden">
        </CardHeader>
        <CardContent>
          <div className="flex justify-center mb-4">
            <Button variant="link" className="text-primary font-normal uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
              Product Report
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                        <img src={product.image} alt="" className="w-full h-full object-cover" />
                      </div>
                      <span className="text-primary">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{product.shop}</TableCell>
                  <TableCell>₦{product.price.toLocaleString()}</TableCell>
                  <TableCell>{product.stock}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={product.status === 'Active' ? 'border-green-500 text-green-500' : product.status === 'Pending' ? 'border-yellow-500 text-yellow-500' : 'border-red-500 text-red-500'}>
                      {product.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <button onClick={() => toggleFeatured(product.id)}>
                      <Star className={`h-4 w-4 ${product.featured ? 'fill-warning text-warning' : 'text-muted-foreground'}`} />
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setViewProduct(product)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(product)}><Pencil className="h-4 w-4" /></Button>
                      {product.status === 'Pending' && <Button variant="ghost" size="icon" className="text-green-500 hover:text-green-600" onClick={() => handleStatusChange(product.id, 'Active')}><CheckCircle className="h-4 w-4" /></Button>}
                      {product.status === 'Active' && <Button variant="ghost" size="icon" className="text-yellow-500 hover:text-yellow-600" onClick={() => handleStatusChange(product.id, 'Pending')}><Ban className="h-4 w-4" /></Button>}
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setDeleteProduct(product)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50">
                <TableCell className="text-primary uppercase">Summary</TableCell>
                <TableCell>{products.length} Products</TableCell>
                <TableCell colSpan={1} />
                <TableCell className="text-primary text-lg">{products.reduce((sum, p) => sum + p.stock, 0)} Units</TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          </Table>

          {totalPages > 1 && (
            <div className="mt-4">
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
                        className="cursor-pointer"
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
