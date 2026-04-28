import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Search, Eye, Ban, Mail, Pencil, CheckCircle, Plus, ShieldAlert, User as UserIcon, ShieldCheck, Store } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface User {
  id: number;
  email: string;
  full_name: string;
  phone_number: string;
  is_staff: boolean;
  is_vendor: boolean;
  is_active: boolean;
  date_joined: string;
  shop_name?: string;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [newUser, setNewUser] = useState({
    email: '',
    full_name: '',
    phone_number: '',
    password: '',
    is_staff: false,
    is_vendor: false
  });

  const [editUser, setEditUser] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    is_staff: false,
    is_vendor: false,
    is_active: true
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/auth/admin/users/', 'GET');
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/auth/admin/users/', 'POST', newUser);
      toast.success('User created successfully');
      setIsAddOpen(false);
      fetchUsers();
      setNewUser({
        email: '',
        full_name: '',
        phone_number: '',
        password: '',
        is_staff: false,
        is_vendor: false
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast.error(err.message || 'Failed to create user');
    }
  };

  const handleEditClick = (user: User) => {
    setSelectedUser(user);
    setEditUser({
      full_name: user.full_name || '',
      email: user.email || '',
      phone_number: user.phone_number || '',
      is_staff: user.is_staff,
      is_vendor: user.is_vendor,
      is_active: user.is_active
    });
    setIsEditOpen(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall(`/auth/admin/users/${selectedUser.id}/`, 'PATCH', editUser);
      toast.success('User updated successfully');
      setIsEditOpen(false);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user');
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      await apiCall(`/auth/admin/users/${user.id}/`, 'PATCH', { is_active: !user.is_active });
      toast.success(`User ${user.is_active ? 'disabled' : 'enabled'} successfully`);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
    }
  };

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="pl-9" 
            placeholder="Search users..." 
          />
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add New User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New User Account</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateUser} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input required value={newUser.full_name} onChange={e => setNewUser({...newUser, full_name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input type="email" required value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input required value={newUser.phone_number} onChange={e => setNewUser({...newUser, phone_number: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" required value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="add_staff" checked={newUser.is_staff} onChange={e => setNewUser({...newUser, is_staff: e.target.checked})} />
                  <Label htmlFor="add_staff">Grant Admin Access</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="add_vendor" checked={newUser.is_vendor} onChange={e => setNewUser({...newUser, is_vendor: e.target.checked})} />
                  <Label htmlFor="add_vendor">Register as Vendor</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                <Button type="submit">Create User</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-center mb-6">
            <span className="text-xs font-bold tracking-widest text-primary uppercase border-b-2 border-primary pb-1">
              User Directory
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User Identity</TableHead>
                  <TableHead>Role Type</TableHead>
                  <TableHead>Entity Status</TableHead>
                  <TableHead>Member Since</TableHead>
                  <TableHead>Account Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10">Loading users...</TableCell></TableRow>
                ) : paginatedUsers.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10">No users found.</TableCell></TableRow>
                ) : (
                  paginatedUsers.map((user) => (
                    <TableRow key={user.id} className="group">
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">{user.full_name}</span>
                          <span className="text-xs text-muted-foreground">{user.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {user.is_staff && (
                            <Badge variant="default" className="text-[10px] w-fit bg-red-500">
                              <ShieldAlert className="h-3 w-3 mr-1" /> Staff
                            </Badge>
                          )}
                          <Badge variant={user.is_vendor ? "secondary" : "outline"} className="text-[10px] w-fit">
                            {user.is_vendor ? <Store className="h-3 w-3 mr-1" /> : <UserIcon className="h-3 w-3 mr-1" />}
                            {user.is_vendor ? 'Vendor' : 'Customer'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs font-bold text-slate-500">
                          {user.is_vendor ? (user.shop_name || 'No Shop Assigned') : 'Public User'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={user.is_active ? 'border-green-500 text-green-500 bg-green-50' : 'border-red-500 text-red-500 bg-red-50'}>
                          {user.is_active ? 'Active' : 'Banned'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleToggleActive(user)}
                          >
                            {user.is_active ? <Ban className="h-4 w-4 text-destructive" /> : <CheckCircle className="h-4 w-4 text-green-500" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditClick(user)}><Pencil className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modify User Privileges</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateUser} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={editUser.full_name} onChange={e => setEditUser({...editUser, full_name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={editUser.email} onChange={e => setEditUser({...editUser, email: e.target.value})} />
            </div>
            <div className="space-y-4 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Vendor Status</p>
                  <p className="text-[10px] text-muted-foreground">Grants access to vendor dashboard tools</p>
                </div>
                <input type="checkbox" checked={editUser.is_vendor} onChange={e => setEditUser({...editUser, is_vendor: e.target.checked})} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Staff Privileges</p>
                  <p className="text-[10px] text-muted-foreground">Full platform administrative access</p>
                </div>
                <input type="checkbox" checked={editUser.is_staff} onChange={e => setEditUser({...editUser, is_staff: e.target.checked})} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit">Update Identity</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
