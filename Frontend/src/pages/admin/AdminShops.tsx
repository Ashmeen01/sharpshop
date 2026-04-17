import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Search, MoreHorizontal, Eye, Ban, CheckCircle, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const initialShops = [
  { id: '1', name: 'TechZone Store', owner: 'John Doe', email: 'john@email.com', phone: '+234 801 234 5678', plan: 'Premium', products: 45, orders: 156, revenue: 2450000, status: 'Active', createdAt: '2024-01-15', description: 'Electronics and gadgets store' },
  { id: '2', name: 'Fashion Hub', owner: 'Sarah Smith', email: 'sarah@email.com', phone: '+234 802 345 6789', plan: 'Free', products: 23, orders: 45, revenue: 890000, status: 'Active', createdAt: '2024-01-18', description: 'Trendy fashion items' },
  { id: '3', name: 'Home Essentials', owner: 'Mike Brown', email: 'mike@email.com', phone: '+234 803 456 7890', plan: 'Premium', products: 67, orders: 234, revenue: 3200000, status: 'Active', createdAt: '2024-01-10', description: 'Home and garden supplies' },
  { id: '4', name: 'GadgetWorld', owner: 'Ada Nwosu', email: 'ada@email.com', phone: '+234 804 567 8901', plan: 'Free', products: 12, orders: 8, revenue: 120000, status: 'Pending', createdAt: '2024-01-20', description: 'Latest gadgets' },
  { id: '5', name: 'Beauty Glow', owner: 'Grace Eze', email: 'grace@email.com', phone: '+234 805 678 9012', plan: 'Premium', products: 89, orders: 312, revenue: 4100000, status: 'Active', createdAt: '2024-01-05', description: 'Beauty and skincare products' },
  { id: '6', name: 'Sports Max', owner: 'Chidi Obi', email: 'chidi@email.com', phone: '+234 806 789 0123', plan: 'Free', products: 34, orders: 67, revenue: 780000, status: 'Suspended', createdAt: '2024-01-12', description: 'Sports equipment and gear' },
];

type Shop = typeof initialShops[0];

export default function AdminShops() {
  const [shops, setShops] = useState(initialShops);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewShop, setViewShop] = useState<Shop | null>(null);
  const [editShop, setEditShop] = useState<Shop | null>(null);
  const [deleteShop, setDeleteShop] = useState<Shop | null>(null);
  const [editForm, setEditForm] = useState({ name: '', owner: '', email: '', phone: '', plan: '', description: '' });

  const filteredShops = shops.filter(shop =>
    shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shop.owner.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStatusChange = (shopId: string, newStatus: string) => {
    setShops(prev => prev.map(s => s.id === shopId ? { ...s, status: newStatus } : s));
    toast.success(`Shop status updated to ${newStatus}`);
  };

  const openEdit = (shop: Shop) => {
    setEditForm({ name: shop.name, owner: shop.owner, email: shop.email, phone: shop.phone, plan: shop.plan, description: shop.description });
    setEditShop(shop);
  };

  const handleEditSave = () => {
    if (!editShop) return;
    setShops(prev => prev.map(s => s.id === editShop.id ? { ...s, ...editForm } : s));
    setEditShop(null);
    toast.success('Shop updated successfully');
  };

  const handleDelete = () => {
    if (!deleteShop) return;
    setShops(prev => prev.filter(s => s.id !== deleteShop.id));
    setDeleteShop(null);
    toast.success('Shop deleted successfully');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Shops Management</h2>
        <p className="text-muted-foreground">View and manage all registered shops on the platform.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{shops.length}</p><p className="text-sm text-muted-foreground">Total Shops</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{shops.filter(s => s.plan === 'Premium').length}</p><p className="text-sm text-muted-foreground">Premium Shops</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{shops.filter(s => s.status === 'Active').length}</p><p className="text-sm text-muted-foreground">Active Shops</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{shops.filter(s => s.status === 'Pending').length}</p><p className="text-sm text-muted-foreground">Pending Approval</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div><CardTitle>All Shops</CardTitle><CardDescription>Manage shop accounts and subscriptions</CardDescription></div>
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
                <TableHead>Shop</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredShops.map((shop) => (
                <TableRow key={shop.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{shop.name}</p>
                      <p className="text-xs text-muted-foreground">{shop.owner} • {shop.email}</p>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant={shop.plan === 'Premium' ? 'default' : 'secondary'}>{shop.plan}</Badge></TableCell>
                  <TableCell>{shop.products}</TableCell>
                  <TableCell>{shop.orders}</TableCell>
                  <TableCell>₦{shop.revenue.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={shop.status === 'Active' ? 'border-green-500 text-green-500' : shop.status === 'Pending' ? 'border-yellow-500 text-yellow-500' : 'border-red-500 text-red-500'}>
                      {shop.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewShop(shop)}><Eye className="h-4 w-4 mr-2" />View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(shop)}><Pencil className="h-4 w-4 mr-2" />Edit Shop</DropdownMenuItem>
                        <DropdownMenuItem asChild><Link to={`/shop/${shop.id}`}><ExternalLink className="h-4 w-4 mr-2" />Visit Shop</Link></DropdownMenuItem>
                        {shop.status === 'Pending' && <DropdownMenuItem className="text-green-500" onClick={() => handleStatusChange(shop.id, 'Active')}><CheckCircle className="h-4 w-4 mr-2" />Approve</DropdownMenuItem>}
                        {shop.status === 'Active' && <DropdownMenuItem className="text-yellow-500" onClick={() => handleStatusChange(shop.id, 'Suspended')}><Ban className="h-4 w-4 mr-2" />Suspend</DropdownMenuItem>}
                        {shop.status === 'Suspended' && <DropdownMenuItem className="text-green-500" onClick={() => handleStatusChange(shop.id, 'Active')}><CheckCircle className="h-4 w-4 mr-2" />Reactivate</DropdownMenuItem>}
                        <DropdownMenuItem className="text-destructive" onClick={() => setDeleteShop(shop)}><Trash2 className="h-4 w-4 mr-2" />Delete Shop</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={!!viewShop} onOpenChange={() => setViewShop(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Shop Details</DialogTitle></DialogHeader>
          {viewShop && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-muted-foreground">Shop Name</p><p className="font-medium">{viewShop.name}</p></div>
                <div><p className="text-muted-foreground">Owner</p><p className="font-medium">{viewShop.owner}</p></div>
                <div><p className="text-muted-foreground">Email</p><p className="font-medium">{viewShop.email}</p></div>
                <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{viewShop.phone}</p></div>
                <div><p className="text-muted-foreground">Plan</p><Badge variant={viewShop.plan === 'Premium' ? 'default' : 'secondary'}>{viewShop.plan}</Badge></div>
                <div><p className="text-muted-foreground">Status</p><Badge variant="outline">{viewShop.status}</Badge></div>
                <div><p className="text-muted-foreground">Products</p><p className="font-medium">{viewShop.products}</p></div>
                <div><p className="text-muted-foreground">Orders</p><p className="font-medium">{viewShop.orders}</p></div>
                <div><p className="text-muted-foreground">Revenue</p><p className="font-medium">₦{viewShop.revenue.toLocaleString()}</p></div>
                <div><p className="text-muted-foreground">Created</p><p className="font-medium">{viewShop.createdAt}</p></div>
              </div>
              <div><p className="text-muted-foreground text-sm">Description</p><p className="text-sm">{viewShop.description}</p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editShop} onOpenChange={() => setEditShop(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Shop</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Shop Name</Label><Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Owner</Label><Input value={editForm.owner} onChange={e => setEditForm(p => ({ ...p, owner: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Email</Label><Input value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Phone</Label><Input value={editForm.phone} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Description</Label><Input value={editForm.description} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditShop(null)}>Cancel</Button>
            <Button onClick={handleEditSave}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteShop} onOpenChange={() => setDeleteShop(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Shop</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete "{deleteShop?.name}"? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
