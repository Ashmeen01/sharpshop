import { useState, useEffect } from 'react';
import { Plus, Search, UserPlus, Users, ShoppingBag, ShoppingCart, Eye, Edit2, Trash2, Phone, MapPin, Mail, CreditCard, Wallet, Receipt, Loader2, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  balance: string;
  total_purchases: number;
  sale_count: number;
  created_at: string;
}

interface Product {
  id: number;
  name: string;
  price: string;
  quantity: number;
}

export default function ShopCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  // Form States
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', email: '', address: '' });
  
  // Sale Form States
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [saleItems, setSaleItems] = useState<{product: string, product_name: string, quantity: number, unit_price: number}[]>([{ product: '', product_name: '', quantity: 1, unit_price: 0 }]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');

  const fetchCustomers = async () => {
    try {
      const data = await apiCall('/inventory/customers/', 'GET');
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
      await apiCall('/inventory/customers/', 'POST', customerForm);
      toast.success('Customer registered successfully');
      setIsCustomerModalOpen(false);
      setCustomerForm({ name: '', phone: '', email: '', address: '' });
      fetchCustomers();
    } catch (err: any) {
      toast.error(err.message || 'Failed to register customer');
    }
  };

  const handleMakeSale = async () => {
    if (!selectedCustomer) return;
    
    try {
      const total = saleItems.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0);
      await apiCall('/inventory/sales/', 'POST', {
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
    c.phone.includes(searchQuery) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const calculateSaleTotal = () => {
    return saleItems.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0) - discount;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Customers</h1>
          <p className="text-muted-foreground font-medium text-sm mt-1">
            {customers.length} registered customers
          </p>
        </div>
        <Button onClick={() => setIsCustomerModalOpen(true)} className="h-12 px-8 rounded-xl font-black text-sm gap-2 bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4" />
          Register Customer
        </Button>
      </div>

      {/* Stats Cards (Kept for better UX, but moved down if needed) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center">
            <Users className="h-6 w-6 text-blue-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Customers</p>
            <p className="text-2xl font-black text-slate-900">{customers.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 flex items-center justify-center">
            <Wallet className="h-6 w-6 text-amber-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Debt</p>
            <p className="text-2xl font-black text-slate-900">₦{customers.reduce((acc, c) => acc + parseFloat(c.balance), 0).toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center">
            <ShoppingBag className="h-6 w-6 text-emerald-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Transactions</p>
            <p className="text-2xl font-black text-slate-900">{customers.reduce((acc, c) => acc + c.sale_count, 0)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 flex items-center justify-center">
            <Receipt className="h-6 w-6 text-indigo-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">In-Store Volume</p>
            <p className="text-2xl font-black text-slate-900">₦{customers.reduce((acc, c) => acc + c.total_purchases, 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:w-[400px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by name, phone, address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-11 bg-slate-50 border border-slate-100 rounded-xl focus-visible:ring-primary/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-20 text-center space-y-4">
            <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Loading Customers...</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-[#fcfdfd] border-y border-slate-200">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-slate-600 font-medium h-12 w-16">SN</TableHead>
                <TableHead className="text-slate-600 font-medium h-12">Customer Name</TableHead>
                <TableHead className="text-slate-600 font-medium h-12">Phone</TableHead>
                <TableHead className="text-slate-600 font-medium h-12">Balance (₦)</TableHead>
                <TableHead className="text-slate-600 font-medium h-12">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer, index) => (
                <TableRow key={customer.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100">
                  <TableCell className="text-slate-600 py-4">{index + 1}</TableCell>
                  <TableCell className="text-slate-800 py-4">{customer.name}</TableCell>
                  <TableCell className="text-slate-600 py-4">{customer.phone}</TableCell>
                  <TableCell className="text-slate-800 py-4">
                    ₦{parseFloat(customer.balance).toLocaleString()}
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { setSelectedCustomer(customer); setIsSaleModalOpen(true); }}
                        className="h-8 px-3 py-1 text-[13px] rounded-md border-slate-200 text-slate-700 font-normal gap-1.5 hover:bg-slate-50 bg-white shadow-sm"
                      >
                        <ShoppingCart className="h-3.5 w-3.5 text-slate-500" />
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
                        className="h-8 px-3 py-1 text-[13px] rounded-md border-slate-200 text-slate-700 font-normal gap-1.5 hover:bg-slate-50 bg-white shadow-sm"
                      >
                        <Edit2 className="h-3.5 w-3.5 text-slate-500" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 px-3 py-1 text-[13px] rounded-md border-red-200 text-red-500 font-normal gap-1.5 hover:bg-red-50 bg-white shadow-sm"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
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
                      <p className="font-black uppercase tracking-widest text-xs">No customers found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Modals */}
      
      {/* Register Customer Modal */}
      <Dialog open={isCustomerModalOpen} onOpenChange={setIsCustomerModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-primary tracking-tight">Register Customer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateCustomer} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Full Name</Label>
              <Input 
                required
                value={customerForm.name}
                onChange={e => setCustomerForm({...customerForm, name: e.target.value})}
                placeholder="Ahmad Karofi"
                className="h-12 rounded-2xl bg-slate-50 border-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Phone Number</Label>
                <Input 
                  required
                  value={customerForm.phone}
                  onChange={e => setCustomerForm({...customerForm, phone: e.target.value})}
                  placeholder="0803..."
                  className="h-12 rounded-2xl bg-slate-50 border-none"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email (Optional)</Label>
                <Input 
                  type="email"
                  value={customerForm.email}
                  onChange={e => setCustomerForm({...customerForm, email: e.target.value})}
                  placeholder="customer@example.com"
                  className="h-12 rounded-2xl bg-slate-50 border-none"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Physical Address</Label>
              <Input 
                value={customerForm.address}
                onChange={e => setCustomerForm({...customerForm, address: e.target.value})}
                placeholder="Shop 12, Main Market..."
                className="h-12 rounded-2xl bg-slate-50 border-none"
              />
            </div>
            <DialogFooter className="pt-6">
              <Button type="submit" className="w-full h-12 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20">
                Complete Registration
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Sale Modal */}
      <Dialog open={isSaleModalOpen} onOpenChange={setIsSaleModalOpen}>
        <DialogContent className="sm:max-w-[700px] rounded-[3rem] overflow-hidden p-0">
          <div className="bg-emerald-600 p-8 text-white">
            <h3 className="text-3xl font-black tracking-tight italic">Record Shop Sale</h3>
            <p className="text-white/70 font-bold text-sm uppercase tracking-widest flex items-center gap-2 mt-1">
              <ShoppingCart className="h-4 w-4" />
              Customer: {selectedCustomer?.name}
            </p>
          </div>
          
          <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Line Items</Label>
                <Button variant="ghost" size="sm" onClick={addSaleItem} className="text-emerald-600 font-bold gap-1">
                  <Plus className="h-4 w-4" /> Add Item
                </Button>
              </div>
              
              {saleItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="col-span-6 space-y-1.5">
                    <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Product</Label>
                    <Select onValueChange={(val) => updateSaleItem(index, 'product', val)}>
                      <SelectTrigger className="bg-white rounded-xl border-none h-10 shadow-sm">
                        <SelectValue placeholder="Select from Inventory" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableProducts.map(p => (
                          <SelectItem key={p.id} value={p.id.toString()}>{p.name} (₦{p.price})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Qty</Label>
                    <Input 
                      type="number" 
                      value={item.quantity} 
                      onChange={e => updateSaleItem(index, 'quantity', parseInt(e.target.value))}
                      className="bg-white rounded-xl border-none h-10 shadow-sm"
                    />
                  </div>
                  <div className="col-span-3 space-y-1.5">
                    <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Price (₦)</Label>
                    <Input 
                      type="number" 
                      value={item.unit_price} 
                      onChange={e => updateSaleItem(index, 'unit_price', parseFloat(e.target.value))}
                      className="bg-white rounded-xl border-none h-10 shadow-sm"
                    />
                  </div>
                  <div className="col-span-1 pb-1">
                    <Button variant="ghost" size="icon" onClick={() => setSaleItems(saleItems.filter((_, i) => i !== index))} className="text-red-400 hover:text-red-500">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-100">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Physical Cash</SelectItem>
                      <SelectItem value="transfer">Bank Transfer</SelectItem>
                      <SelectItem value="card">POS / Card</SelectItem>
                      <SelectItem value="credit">Owe / Credit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Amount Paid (₦)</Label>
                  <Input 
                    type="number"
                    value={amountPaid}
                    onChange={e => setAmountPaid(parseFloat(e.target.value))}
                    className="h-12 rounded-2xl bg-slate-50 border-none font-black text-emerald-600"
                  />
                </div>
              </div>
              
              <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col justify-between shadow-xl shadow-slate-200">
                <div className="flex justify-between items-start">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Total Summary</p>
                  <Receipt className="h-4 w-4 text-white/20" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-white/60">
                    <span>Subtotal</span>
                    <span>₦{(calculateSaleTotal() + discount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-red-400">
                    <span>Discount</span>
                    <span>-₦{discount.toLocaleString()}</span>
                  </div>
                  <div className="pt-2 mt-2 border-t border-white/10 flex justify-between items-end">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Final Total</span>
                    <span className="text-3xl font-black italic tracking-tighter">₦{calculateSaleTotal().toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Internal Notes</Label>
              <Input 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Any special instructions or reference..."
                className="h-12 rounded-2xl bg-slate-50 border-none"
              />
            </div>
          </div>

          <div className="p-8 bg-slate-50 border-t border-slate-100">
            <Button onClick={handleMakeSale} className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-emerald-200 bg-emerald-600 hover:bg-emerald-700">
              Finalize & Complete Sale
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
