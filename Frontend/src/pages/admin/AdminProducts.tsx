import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Search, MoreHorizontal, Eye, Ban, CheckCircle, Pencil, Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';

const initialProducts = [
  { id: '1', name: 'Wireless Headphones Pro', shop: 'TechZone Store', price: 45000, stock: 23, status: 'Active', featured: true, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&h=100&fit=crop' },
  { id: '2', name: 'Smart Watch Series 5', shop: 'GadgetWorld', price: 85000, stock: 12, status: 'Active', featured: true, category: 'Electronics', image: 'https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=100&h=100&fit=crop' },
  { id: '3', name: 'Premium Leather Bag', shop: 'Fashion Hub', price: 32000, stock: 45, status: 'Active', featured: false, category: 'Fashion', image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&h=100&fit=crop' },
  { id: '4', name: 'Running Shoes Elite', shop: 'Sports Max', price: 28000, stock: 0, status: 'Out of Stock', featured: false, category: 'Sports', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&h=100&fit=crop' },
  { id: '5', name: 'Organic Face Cream', shop: 'Beauty Glow', price: 15000, stock: 67, status: 'Active', featured: true, category: 'Beauty', image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=100&h=100&fit=crop' },
  { id: '6', name: 'Bluetooth Speaker Mini', shop: 'TechZone Store', price: 18000, stock: 34, status: 'Pending', featured: false, category: 'Electronics', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=100&h=100&fit=crop' },
];

type Product = typeof initialProducts[0];

export default function AdminProducts() {
  const [products, setProducts] = useState(initialProducts);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', stock: '', category: '' });

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.shop.toLowerCase().includes(searchQuery.toLowerCase())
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
      <div>
        <h2 className="text-2xl font-bold">Products Management</h2>
        <p className="text-muted-foreground">View and moderate all products across shops.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{products.length}</p><p className="text-sm text-muted-foreground">Total Products</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{products.filter(p => p.status === 'Active').length}</p><p className="text-sm text-muted-foreground">Active</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{products.filter(p => p.featured).length}</p><p className="text-sm text-muted-foreground">Featured</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{products.filter(p => p.status === 'Pending').length}</p><p className="text-sm text-muted-foreground">Pending Review</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div><CardTitle>All Products</CardTitle><CardDescription>Moderate and manage product listings</CardDescription></div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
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
              {filteredProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <img src={product.image} alt="" className="w-8 h-8 rounded object-cover" />
                      <span className="font-medium">{product.name}</span>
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
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewProduct(product)}><Eye className="h-4 w-4 mr-2" />View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(product)}><Pencil className="h-4 w-4 mr-2" />Edit Product</DropdownMenuItem>
                        {product.status === 'Pending' && <DropdownMenuItem className="text-green-500" onClick={() => handleStatusChange(product.id, 'Active')}><CheckCircle className="h-4 w-4 mr-2" />Approve</DropdownMenuItem>}
                        {product.status === 'Active' && <DropdownMenuItem className="text-yellow-500" onClick={() => handleStatusChange(product.id, 'Pending')}><Ban className="h-4 w-4 mr-2" />Suspend</DropdownMenuItem>}
                        <DropdownMenuItem className="text-destructive" onClick={() => setDeleteProduct(product)}><Trash2 className="h-4 w-4 mr-2" />Remove Product</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
