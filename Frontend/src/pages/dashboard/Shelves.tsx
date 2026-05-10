import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Search, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';

interface Shelf {
  id: number;
  name: string;
  items_count: number;
  created_at: string;
}

export default function Shelves() {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [shelfNames, setShelfNames] = useState<string[]>(['']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Edit State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editShelfId, setEditShelfId] = useState<number | null>(null);
  const [editShelfName, setEditShelfName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  
  const { toast } = useToast();
  const navigate = useNavigate();

  const fetchShelves = async () => {
    try {
      setLoading(true);
      const data = await apiCall('/inventory/shelves/');
      setShelves(data);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load shelves', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShelves();
  }, []);

  const handleCreateShelf = async () => {
    const validNames = shelfNames.map(n => n.trim()).filter(n => n !== '');
    if (validNames.length === 0) {
      toast({ title: 'Validation Error', description: 'Please enter at least one shelf name', variant: 'destructive' });
      return;
    }

    try {
      setIsSubmitting(true);
      const promises = validNames.map(name => apiCall('/inventory/shelves/', 'POST', { name }));
      await Promise.all(promises);
      toast({ title: 'Success', description: 'Shelves created successfully' });
      setIsAddModalOpen(false);
      setShelfNames(['']);
      fetchShelves();
    } catch (err: any) {
      const errorMsg = err.name ? err.name[0] : err.error || 'Failed to create one or more shelves';
      toast({ title: 'Error', description: errorMsg, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddField = () => {
    setShelfNames([...shelfNames, '']);
  };

  const handleRemoveField = (index: number) => {
    if (shelfNames.length > 1) {
      const newNames = [...shelfNames];
      newNames.splice(index, 1);
      setShelfNames(newNames);
    }
  };

  const updateShelfName = (index: number, value: string) => {
    const newNames = [...shelfNames];
    newNames[index] = value;
    setShelfNames(newNames);
  };

  const openEditModal = (shelf: Shelf) => {
    setEditShelfId(shelf.id);
    setEditShelfName(shelf.name);
    setIsEditModalOpen(true);
  };

  const handleUpdateShelf = async () => {
    if (!editShelfName.trim() || !editShelfId) {
      toast({ title: 'Validation Error', description: 'Shelf name is required', variant: 'destructive' });
      return;
    }

    try {
      setIsEditing(true);
      await apiCall(`/inventory/shelves/${editShelfId}/`, 'PATCH', { name: editShelfName });
      toast({ title: 'Success', description: 'Shelf updated successfully' });
      setIsEditModalOpen(false);
      fetchShelves();
    } catch (err: any) {
      const errorMsg = err.name ? err.name[0] : err.error || 'Failed to update shelf';
      toast({ title: 'Error', description: errorMsg, variant: 'destructive' });
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteShelf = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this shelf? All items in it will be unassigned from this shelf.")) return;
    try {
      await apiCall(`/inventory/shelves/${id}/`, 'DELETE');
      toast({ title: 'Success', description: 'Shelf deleted' });
      fetchShelves();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to delete shelf', variant: 'destructive' });
    }
  };

  const [searchQuery, setSearchQuery] = useState('');

  const filteredShelves = shelves.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredShelves.length / ITEMS_PER_PAGE));
  const paginated = filteredShelves.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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
        <a 
          href="#" 
          target="_blank" 
          rel="noopener noreferrer"
          className="group hover:scale-105 transition-all duration-300 text-center cursor-pointer"
        >
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Shelf Management</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Shelf Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <Button 
                  onClick={() => setIsAddModalOpen(true)}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Add New Shelf</span>
                </Button>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredShelves.length}</span> active shelf units
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter shelves by name..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Live Warehouse Layout</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[800px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">SN</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Shelf Title</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-center uppercase">Items Capacity</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Search className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No shelves found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((shelf, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={shelf.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[300px]">
                            {shelf.name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100 text-center">
                            {shelf.items_count} items
                          </TableCell>
                          <TableCell className="px-2 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button 
                                onClick={() => navigate(`/dashboard/shelves/${shelf.id}`)}
                                variant="outline" 
                                size="sm" 
                                className="h-7 px-2 text-[10px] font-semibold uppercase bg-slate-50 text-slate-600 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-sm gap-1.5"
                              >
                                <Eye className="h-3 w-3" /> View
                              </Button>
                              <button
                                onClick={() => openEditModal(shelf)}
                                className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteShelf(shelf.id)}
                                className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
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
                Showing {paginated.length} of {filteredShelves.length} records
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

      <Dialog open={isAddModalOpen} onOpenChange={(open) => {
        setIsAddModalOpen(open);
        if (!open) setShelfNames(['']);
      }}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-medium">Add New Shelf</DialogTitle>
            <DialogDescription className="text-sm">Enter unique shelf identifiers (e.g., A1, B2).</DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {shelfNames.map((name, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input 
                  placeholder="Shelf Name (e.g., A1)" 
                  value={name} 
                  onChange={(e) => updateShelfName(index, e.target.value.toUpperCase())} 
                  className="flex-1 h-9 text-sm px-3"
                />
                {shelfNames.length > 1 && (
                  <Button variant="ghost" size="icon" onClick={() => handleRemoveField(index)} className="text-destructive hover:bg-destructive/10 shrink-0 h-9 w-9">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          <DialogFooter className="flex-col sm:flex-row sm:justify-between gap-3 mt-4">
            <Button variant="outline" onClick={handleAddField} className="w-full sm:w-auto self-start h-9 text-sm px-4">
              <Plus className="h-4 w-4 mr-2" /> Add Field
            </Button>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="flex-1 sm:flex-none h-9 text-sm px-4">Cancel</Button>
              <Button onClick={handleCreateShelf} disabled={isSubmitting} className="flex-1 sm:flex-none h-9 text-sm px-4">
                {isSubmitting ? 'Saving...' : 'Save Shelves'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-medium">Edit Shelf</DialogTitle>
            <DialogDescription className="text-sm">Update the name of this shelf.</DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-3">
            <Input 
              placeholder="Shelf Name (e.g., A1)" 
              value={editShelfName} 
              onChange={(e) => setEditShelfName(e.target.value.toUpperCase())} 
              className="w-full h-9 text-sm px-3"
            />
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)} className="h-9 text-sm px-4">Cancel</Button>
            <Button onClick={handleUpdateShelf} disabled={isEditing} className="h-9 text-sm px-4">
              {isEditing ? 'Saving...' : 'Update Shelf'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
