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
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Users</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Manage platform access and privileges.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 px-4 font-semibold bg-primary hover:bg-primary/90 text-white rounded-sm">
                <Plus className="h-4 w-4 mr-2" />
                Add New User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
              <DialogHeader className="space-y-3">
                <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
                  <UserIcon className="w-8 h-8 text-primary" />
                </div>
                <DialogTitle className="text-3xl font-medium text-primary tracking-tight">Create User</DialogTitle>
                <p className="text-slate-500 font-medium text-sm">Provision a new account on the platform.</p>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Full Name</Label>
                  <Input required value={newUser.full_name} onChange={e => setNewUser({...newUser, full_name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Email Address</Label>
                  <Input type="email" required value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Phone Number</Label>
                  <Input required value={newUser.phone_number} onChange={e => setNewUser({...newUser, phone_number: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Password</Label>
                  <Input type="password" required value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                </div>
                <div className="flex items-center gap-6 pt-2">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="add_staff" checked={newUser.is_staff} onChange={e => setNewUser({...newUser, is_staff: e.target.checked})} className="rounded-sm border-slate-300 text-primary focus:ring-primary/20" />
                    <Label htmlFor="add_staff" className="text-xs font-medium text-slate-600">Admin Staff</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="add_vendor" checked={newUser.is_vendor} onChange={e => setNewUser({...newUser, is_vendor: e.target.checked})} className="rounded-sm border-slate-300 text-primary focus:ring-primary/20" />
                    <Label htmlFor="add_vendor" className="text-xs font-medium text-slate-600">Is Vendor</Label>
                  </div>
                </div>
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="h-12 rounded-xl flex-1 font-medium">Cancel</Button>
                  <Button type="submit" className="h-12 rounded-xl flex-1 font-medium bg-primary text-white">Create User</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                value={searchQuery} 
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
                className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" 
                placeholder="Search by name or email..." 
              />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          {/* Report Link */}
          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              User Directory Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1000px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-10">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">User Identity</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[18%]">Role & Access</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[14%]">Entity Status</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Member Since</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[8%]">Status</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[10%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                        <span className="text-xs text-muted-foreground font-medium">Scanning directory...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <UserIcon className="h-10 w-10 text-muted-foreground/25" />
                        <span className="text-sm text-muted-foreground italic">No matching users found.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((user, index) => {
                    const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                      <tr key={user.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                        <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-medium text-primary truncate block">{user.full_name}</span>
                            <span className="text-[10px] text-muted-foreground truncate block">{user.email}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-wrap gap-1">
                            {user.is_staff && (
                              <Badge className="text-[9px] bg-red-500 hover:bg-red-600 h-4 px-1.5 font-bold uppercase tracking-tighter">Admin</Badge>
                            )}
                            <Badge variant={user.is_vendor ? "default" : "outline"} className={`text-[9px] h-4 px-1.5 font-bold uppercase tracking-tighter ${user.is_vendor ? 'bg-primary' : 'text-slate-500 border-slate-200'}`}>
                              {user.is_vendor ? 'Vendor' : 'Customer'}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 overflow-hidden">
                          <span className="block truncate">{user.is_vendor ? (user.shop_name || 'Pending Shop') : 'Public User'}</span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-500 border-r border-border/20 whitespace-nowrap">
                          {user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 text-center">
                          <Badge variant="outline" className={`text-[9px] h-4 px-1.5 font-bold uppercase tracking-tighter ${user.is_active ? 'border-green-500 text-green-600 bg-green-50' : 'border-red-500 text-red-600 bg-red-50'}`}>
                            {user.is_active ? 'Active' : 'Banned'}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-slate-400 hover:text-primary"
                              onClick={() => handleToggleActive(user)}
                              title={user.is_active ? 'Deactivate User' : 'Activate User'}
                            >
                              {user.is_active ? <Ban className="h-3.5 w-3.5 text-destructive" /> : <CheckCircle className="h-3.5 w-3.5 text-green-500" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => handleEditClick(user)} title="Edit Privileges">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block">
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                Showing {paginatedUsers.length} of {filteredUsers.length} platform users
              </p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
            </div>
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
                  <p className="text-sm font-medium">Vendor Status</p>
                  <p className="text-[10px] text-muted-foreground">Grants access to vendor dashboard tools</p>
                </div>
                <input type="checkbox" checked={editUser.is_vendor} onChange={e => setEditUser({...editUser, is_vendor: e.target.checked})} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Staff Privileges</p>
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
