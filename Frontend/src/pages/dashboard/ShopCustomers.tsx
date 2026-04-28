import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, UserPlus, Users, ShoppingBag, ShoppingCart, Eye, Edit2, Trash2, Phone, MapPin, Mail, CreditCard, Wallet, Receipt, Loader2, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  name: string; // Method field from serializer
  phone_no: string;
  email_address: string;
  address: string;
  balance: string;
  status: string;
  created_at: string;
}

interface Product {
  id: number;
  name: string;
  price: string;
  quantity: number;
}

export default function ShopCustomers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  // Form States
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState({ 
    first_name: '', 
    last_name: '', 
    phone: '', 
    email: '', 
    address: ''
  });
  
  // Sale Form States
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [saleItems, setSaleItems] = useState<{product: string, product_name: string, quantity: number, unit_price: number}[]>([{ product: '', product_name: '', quantity: 1, unit_price: 0 }]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');

  const fetchCustomers = async () => {
    try {
      const data = await apiCall('/customers/list/', 'GET');
      setCustomers(data);
    } catch (err) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const data = await apiCall('/products/vendor/', 'GET');
      setAvailableProducts(data);
    } catch (err) {
      console.error('Failed to load products');
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
  }, []);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/customers/list/', 'POST', {
        first_name: customerForm.first_name,
        last_name: customerForm.last_name,
        phone_no: customerForm.phone,
        email_address: customerForm.email,
        address: customerForm.address
      });
      toast.success('Customer registered successfully');
      setIsCustomerModalOpen(false);
      setCustomerForm({ first_name: '', last_name: '', phone: '', email: '', address: '' });
      fetchCustomers();
    } catch (err: any) {
      toast.error(err.message || 'Failed to register customer');
    }
  };

  const handleMakeSale = async () => {
    if (!selectedCustomer) return;
    
    try {
      const total = saleItems.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0);
      await apiCall('/customers/sales/', 'POST', {
        customer: selectedCustomer.id,
        items: saleItems,
        payment_method: paymentMethod,
        amount_paid: amountPaid,
        discount: discount,
        notes: notes
      });
      toast.success('Sale recorded successfully');
      setIsSaleModalOpen(false);
      fetchCustomers();
      // Reset sale form
      setSaleItems([{ product: '', product_name: '', quantity: 1, unit_price: 0 }]);
      setAmountPaid(0);
      setDiscount(0);
    } catch (err: any) {
      toast.error(err.message || 'Failed to record sale');
    }
  };

  const addSaleItem = () => {
    setSaleItems([...saleItems, { product: '', product_name: '', quantity: 1, unit_price: 0 }]);
  };

  const updateSaleItem = (index: number, field: string, value: any) => {
    const newItems = [...saleItems];
    if (field === 'product') {
      const prod = availableProducts.find(p => p.id.toString() === value);
      if (prod) {
        newItems[index] = { ...newItems[index], product: value, product_name: prod.name, unit_price: parseFloat(prod.price) };
      }
    } else {
      newItems[index] = { ...newItems[index], [field]: value };
    }
    setSaleItems(newItems);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone_no && c.phone_no.includes(searchQuery)) ||
    (c.email_address && c.email_address.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const calculateSaleTotal = () => {
    return saleItems.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0) - discount;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="p-6 pb-0">
            {/* Centered Header */}
            <div className="flex flex-col items-center justify-center space-y-1 mb-6">
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Customers</h1>
              <Button variant="link" className="text-primary h-auto p-0 font-normal uppercase tracking-widest text-[10px] underline decoration-1 underline-offset-4">
                Customers Report
              </Button>
              <p className="text-slate-400 font-medium text-[10px] uppercase tracking-widest mt-1">
                {customers.length} registered customers
              </p>
            </div>

            {/* Actions Row */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Search by name, phone, address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-10 bg-slate-50 border-slate-100 rounded-lg focus-visible:ring-primary/20"
                />
              </div>
              <Button onClick={() => setIsCustomerModalOpen(true)} className="w-full md:w-auto h-10 px-6 rounded-lg font-bold text-sm gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                <Plus className="h-4 w-4" />
                Register Customer
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="p-20 text-center space-y-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Loading Customers...</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-[#fcfdfd] border-y border-slate-100">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-slate-500 font-semibold h-11 w-16 text-xs uppercase tracking-wider">SN</TableHead>
                  <TableHead className="text-slate-500 font-semibold h-11 text-xs uppercase tracking-wider">Customer Name</TableHead>
                  <TableHead className="text-slate-500 font-semibold h-11 text-xs uppercase tracking-wider">Phone</TableHead>
                  <TableHead className="text-slate-500 font-semibold h-11 text-xs uppercase tracking-wider">Balance (₦)</TableHead>
                  <TableHead className="text-slate-500 font-semibold h-11 text-xs uppercase tracking-wider text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>

              {filteredCustomers.map((customer, index) => (
                <TableRow key={customer.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100">
                  <TableCell className="text-slate-600 py-3">{index + 1}</TableCell>
                  <TableCell className="text-slate-800 font-medium py-3">{customer.name}</TableCell>
                  <TableCell className="text-slate-600 py-3">{customer.phone_no}</TableCell>
                  <TableCell className="text-slate-800 font-medium py-3">
                    ₦{parseFloat(customer.balance || '0').toLocaleString()}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex items-center justify-center gap-4">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => navigate(`/dashboard/new-sale/${customer.id}`)} 
                        className="text-primary hover:bg-primary hover:text-primary-foreground border-primary/20 h-8 rounded-md transition-all"
                      >
                        <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
                        Sale
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { setSelectedCustomer(customer); setIsDetailModalOpen(true); }}
                        className="h-8 px-3 py-1 text-[13px] rounded-md border-slate-200 text-slate-700 font-normal gap-1.5 hover:bg-slate-50 bg-white shadow-sm"
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-500" />
                        View
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-amber-600 hover:bg-amber-500 hover:text-white border-amber-200 h-8 rounded-md transition-all"
                      >
                        <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:bg-red-500 hover:text-white border-red-200 h-8 rounded-md transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredCustomers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-300">
                      <Users className="h-12 w-12" />
                      <p className="font-bold uppercase tracking-widest text-xs">No customers found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      
      {/* Register Customer Modal */}
      <Dialog open={isCustomerModalOpen} onOpenChange={setIsCustomerModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-800 tracking-tight">Register Customer</DialogTitle>

          </DialogHeader>
          <form onSubmit={handleCreateCustomer} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">First Name</Label>
                <Input 
                  required
                  value={customerForm.first_name}
                  onChange={e => setCustomerForm({...customerForm, first_name: e.target.value})}
                  className="h-11 rounded-lg bg-slate-50 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">Last Name</Label>
                <Input 
                  required
                  value={customerForm.last_name}
                  onChange={e => setCustomerForm({...customerForm, last_name: e.target.value})}
                  className="h-11 rounded-lg bg-slate-50 border-slate-200"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">Phone Number</Label>
                <Input 
                  required
                  value={customerForm.phone}
                  onChange={e => setCustomerForm({...customerForm, phone: e.target.value})}
                  className="h-11 rounded-lg bg-slate-50 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">Email (Optional)</Label>
                <Input 
                  type="email"
                  value={customerForm.email}
                  onChange={e => setCustomerForm({...customerForm, email: e.target.value})}
                  className="h-11 rounded-lg bg-slate-50 border-slate-200"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-600">Physical Address</Label>
              <Input 
                value={customerForm.address}
                onChange={e => setCustomerForm({...customerForm, address: e.target.value})}
                className="h-11 rounded-lg bg-slate-50 border-slate-200"
              />
            </div>
            <DialogFooter className="pt-6">
              <Button type="submit" className="w-full h-11 rounded-lg font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                Complete Registration
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}

