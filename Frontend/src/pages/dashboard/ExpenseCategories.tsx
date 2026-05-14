import { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Loader2, 
  Package,
  Tag,
  Clock
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Category {
  id: number;
  name: string;
  created_at?: string;
}

export default function ExpenseCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  const [newName, setNewName] = useState('');

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiCall('/expenses/categories/', 'GET');
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch error", err);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/expenses/categories/', 'POST', { name: newName });
      toast.success("Category added successfully");
      setIsAddOpen(false);
      setNewName('');
      fetchCategories();
    } catch (err) {
      toast.error("Failed to add category");
    }
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      await apiCall(`/expenses/categories/${editingCategory.id}/`, 'PATCH', { name: editingCategory.name });
      toast.success("Category updated successfully");
      setIsEditOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error("Failed to update category");
    }
  };

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / ITEMS_PER_PAGE));
  const paginated = filteredCategories.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
      <div className="flex flex-col items-center justify-center space-y-4 pt-4">
        <div className="text-center">
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">Expense Categories</h1>
          <p className="text-[10px] font-semibold text-primary/60 uppercase tracking-[0.2em] mt-1">Classification Management</p>
        </div>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-2 mb-1">
                  <Tag className="h-4 w-4 text-primary" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Inventory Segments</span>
                </div>
                <div className="flex flex-col gap-1">
                   <span className="text-xl font-light text-primary tracking-tight">{categories.length} Classes</span>
                </div>
              </div>

              {/* ACTION & PAGINATION */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-4">
                  <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger asChild>
                      <Button className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto">
                        <Plus className="h-4 w-4" />
                        <span className="text-[11px] font-black uppercase tracking-widest">Add Category</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md rounded-[2rem] p-8 border-none shadow-2xl">
                      <DialogHeader className="space-y-3 text-center">
                        <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
                          <Tag className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                          <DialogTitle className="text-2xl font-light text-primary tracking-tight">New Category</DialogTitle>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Classification Segment Entry</p>
                        </div>
                      </DialogHeader>
                      <form onSubmit={handleAddCategory} className="space-y-6 py-6">
                        <div className="space-y-2">
                          <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Category Name *</Label>
                          <Input 
                            required
                            placeholder="e.g. Utilities, Logistics" 
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                          />
                        </div>
                        <DialogFooter className="pt-4 gap-3">
                          <Button type="button" variant="ghost" className="rounded-xl h-12 flex-1 font-bold text-slate-400" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                          <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-12 flex-1 shadow-lg shadow-primary/20 transition-all">Confirm Entry</Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>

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
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Visualizing <span className="text-slate-900 font-semibold">{filteredCategories.length}</span> active taxonomies
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter categories by name..." 
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Global Classification Feed</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[700px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase">Category Title</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase text-center">Record Time</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No categories found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((cat, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={cat.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100">
                            {cat.name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 text-center">
                            <span className="font-medium">
                              {cat.created_at ? new Date(cat.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                            </span>
                          </TableCell>
                          <TableCell className="px-2 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button 
                                onClick={() => { setEditingCategory(cat); setIsEditOpen(true); }}
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-amber-500 hover:text-amber-600 hover:bg-amber-50 rounded-full transition-all"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {filteredCategories.length} records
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

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md rounded-[2rem] p-8 border-none shadow-2xl">
          <DialogHeader className="space-y-3 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto">
              <Edit className="w-8 h-8 text-amber-500" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-light text-primary tracking-tight">Edit Category</DialogTitle>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Refine Taxonomy</p>
            </div>
          </DialogHeader>
          {editingCategory && (
            <form onSubmit={handleUpdateCategory} className="space-y-6 py-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Category Name *</Label>
                <Input 
                  required
                  value={editingCategory.name} 
                  onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })} 
                  className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium" 
                />
              </div>
              <DialogFooter className="pt-4 gap-3">
                <Button type="button" variant="ghost" className="rounded-xl h-12 flex-1 font-bold text-slate-400" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-12 flex-1 shadow-lg shadow-primary/20 transition-all">Save Changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
