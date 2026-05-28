import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiCall } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Search, Plus } from 'lucide-react';

const BorrowersList = () => {
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    email: '',
    address: '',
    guarantor_name: '',
    guarantor_phone: ''
  });

  const { data: borrowers, isLoading } = useQuery({
    queryKey: ['borrowers'],
    queryFn: () => apiCall('/loans/borrowers/', 'GET')
  });

  const createBorrower = useMutation({
    mutationFn: (data: typeof formData) => apiCall('/loans/borrowers/', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrowers'] });
      setIsAddOpen(false);
      setFormData({ full_name: '', phone_number: '', email: '', address: '', guarantor_name: '', guarantor_phone: '' });
      toast({ title: 'Success', description: 'Borrower added successfully' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.message || 'Failed to add borrower', variant: 'destructive' });
    }
  });

  const filtered = borrowers?.filter((b: any) => 
    b.full_name.toLowerCase().includes(search.toLowerCase()) || 
    b.phone_number.includes(search)
  ) || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search borrowers..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            className="pl-8 bg-white" 
          />
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Add Borrower</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Borrower</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label>Full Name *</Label>
                <Input value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label>Phone Number *</Label>
                <Input value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label>Address</Label>
                <Input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Guarantor Name</Label>
                  <Input value={formData.guarantor_name} onChange={e => setFormData({...formData, guarantor_name: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label>Guarantor Phone</Label>
                  <Input value={formData.guarantor_phone} onChange={e => setFormData({...formData, guarantor_phone: e.target.value})} />
                </div>
              </div>
              <Button 
                className="w-full" 
                onClick={() => createBorrower.mutate(formData)}
                disabled={!formData.full_name || !formData.phone_number || createBorrower.isPending}
              >
                {createBorrower.isPending ? 'Saving...' : 'Save Borrower'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-white w-full overflow-x-auto">
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>Guarantor</TableHead>
              <TableHead>Date Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No borrowers found.</TableCell></TableRow>
            ) : (
              filtered.map((b: any) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.full_name}</TableCell>
                  <TableCell>{b.phone_number}</TableCell>
                  <TableCell className="truncate max-w-[150px]">{b.address || '-'}</TableCell>
                  <TableCell>{b.guarantor_name ? `${b.guarantor_name} (${b.guarantor_phone})` : '-'}</TableCell>
                  <TableCell>{new Date(b.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default BorrowersList;
