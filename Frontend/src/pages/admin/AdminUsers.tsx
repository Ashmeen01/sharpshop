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
import { Search, MoreHorizontal, Eye, Ban, Mail, Pencil, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const initialUsers = [
  { id: '1', name: 'John Doe', email: 'john@email.com', phone: '+234 801 234 5678', role: 'Vendor', shop: 'TechZone Store', plan: 'Premium', status: 'Active', joined: '2024-01-15' },
  { id: '2', name: 'Sarah Smith', email: 'sarah@email.com', phone: '+234 802 345 6789', role: 'Vendor', shop: 'Fashion Hub', plan: 'Free', status: 'Active', joined: '2024-01-18' },
  { id: '3', name: 'Mike Brown', email: 'mike@email.com', phone: '+234 803 456 7890', role: 'Vendor', shop: 'Home Essentials', plan: 'Premium', status: 'Active', joined: '2024-01-10' },
  { id: '4', name: 'Ada Nwosu', email: 'ada@email.com', phone: '+234 804 567 8901', role: 'Vendor', shop: 'GadgetWorld', plan: 'Free', status: 'Pending', joined: '2024-01-20' },
  { id: '5', name: 'Grace Eze', email: 'grace@email.com', phone: '+234 805 678 9012', role: 'Vendor', shop: 'Beauty Glow', plan: 'Premium', status: 'Active', joined: '2024-01-05' },
  { id: '6', name: 'Admin User', email: 'admin@sharpshop.com', phone: '+234 803 593 2192', role: 'Admin', shop: '-', plan: '-', status: 'Active', joined: '2024-01-01' },
];

type UserType = typeof initialUsers[0];

export default function AdminUsers() {
  const [users, setUsers] = useState(initialUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewUser, setViewUser] = useState<UserType | null>(null);
  const [editUser, setEditUser] = useState<UserType | null>(null);
  const [suspendUser, setSuspendUser] = useState<UserType | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', role: '' });

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openEdit = (u: UserType) => {
    setEditForm({ name: u.name, email: u.email, phone: u.phone, role: u.role });
    setEditUser(u);
  };

  const handleEditSave = () => {
    if (!editUser) return;
    setUsers(prev => prev.map(u => u.id === editUser.id ? { ...u, ...editForm } : u));
    setEditUser(null);
    toast.success('User updated');
  };

  const handleSuspend = () => {
    if (!suspendUser) return;
    const newStatus = suspendUser.status === 'Active' ? 'Suspended' : 'Active';
    setUsers(prev => prev.map(u => u.id === suspendUser.id ? { ...u, status: newStatus } : u));
    setSuspendUser(null);
    toast.success(`User ${newStatus === 'Active' ? 'activated' : 'suspended'}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Users Management</h2>
        <p className="text-muted-foreground">Manage all platform users and vendors.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{users.length}</p><p className="text-sm text-muted-foreground">Total Users</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{users.filter(u => u.role === 'Vendor').length}</p><p className="text-sm text-muted-foreground">Vendors</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{users.filter(u => u.plan === 'Premium').length}</p><p className="text-sm text-muted-foreground">Premium Users</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{users.filter(u => u.status === 'Active').length}</p><p className="text-sm text-muted-foreground">Active</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div><CardTitle>All Users</CardTitle><CardDescription>Platform users and their accounts</CardDescription></div>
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
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div><p className="font-medium">{user.name}</p><p className="text-xs text-muted-foreground">{user.email}</p></div>
                  </TableCell>
                  <TableCell><Badge variant={user.role === 'Admin' ? 'default' : 'secondary'}>{user.role}</Badge></TableCell>
                  <TableCell>{user.shop}</TableCell>
                  <TableCell>{user.plan !== '-' ? <Badge variant={user.plan === 'Premium' ? 'default' : 'outline'}>{user.plan}</Badge> : '-'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={user.status === 'Active' ? 'border-green-500 text-green-500' : user.status === 'Pending' ? 'border-yellow-500 text-yellow-500' : 'border-red-500 text-red-500'}>
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.joined}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewUser(user)}><Eye className="h-4 w-4 mr-2" />View Profile</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(user)}><Pencil className="h-4 w-4 mr-2" />Edit User</DropdownMenuItem>
                        <DropdownMenuItem><Mail className="h-4 w-4 mr-2" />Send Email</DropdownMenuItem>
                        {user.role !== 'Admin' && (
                          <DropdownMenuItem className={user.status === 'Active' ? 'text-destructive' : 'text-green-500'} onClick={() => setSuspendUser(user)}>
                            {user.status === 'Active' ? <><Ban className="h-4 w-4 mr-2" />Suspend</> : <><CheckCircle className="h-4 w-4 mr-2" />Activate</>}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* View Profile */}
      <Dialog open={!!viewUser} onOpenChange={() => setViewUser(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>User Profile</DialogTitle></DialogHeader>
          {viewUser && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground">Name</p><p className="font-medium">{viewUser.name}</p></div>
              <div><p className="text-muted-foreground">Email</p><p className="font-medium">{viewUser.email}</p></div>
              <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{viewUser.phone}</p></div>
              <div><p className="text-muted-foreground">Role</p><Badge variant={viewUser.role === 'Admin' ? 'default' : 'secondary'}>{viewUser.role}</Badge></div>
              <div><p className="text-muted-foreground">Shop</p><p className="font-medium">{viewUser.shop}</p></div>
              <div><p className="text-muted-foreground">Plan</p><p className="font-medium">{viewUser.plan}</p></div>
              <div><p className="text-muted-foreground">Status</p><Badge variant="outline">{viewUser.status}</Badge></div>
              <div><p className="text-muted-foreground">Joined</p><p className="font-medium">{viewUser.joined}</p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit User */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Email</Label><Input value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Phone</Label><Input value={editForm.phone} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button onClick={handleEditSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend/Activate Confirm */}
      <AlertDialog open={!!suspendUser} onOpenChange={() => setSuspendUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{suspendUser?.status === 'Active' ? 'Suspend' : 'Activate'} User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {suspendUser?.status === 'Active' ? 'suspend' : 'activate'} "{suspendUser?.name}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSuspend}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
