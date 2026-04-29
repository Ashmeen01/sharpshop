import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, X, ShoppingCart, Trash2, Receipt, ArrowRight, Loader2, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Product {
  id: number;
  name: string;
  price: string;
  quantity: number;
}

interface Customer {
  id: number;
  name: string;
}

interface CartItem {
  product: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export default function NewSale() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Current input rows
  const [inputRows, setInputRows] = useState<{product: string, quantity: number, unit_price: number}[]>([
    { product: '', quantity: 1, unit_price: 0 }
  ]);
  
  // Cart items
  const [cart, setCart] = useState<CartItem[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [customerData, productsData] = await Promise.all([
        apiCall(`/customers/list/${customerId}/`, 'GET'),
        apiCall('/products/vendor/', 'GET')
      ]);
      setCustomer(customerData);
      setAvailableProducts(productsData);
    } catch (err) {
      toast.error('Failed to load data');
      navigate('/dashboard/shop-customers');
    } finally {
      setLoading(false);
    }
  }, [customerId, navigate]);

  useEffect(() => {
    fetchData();
    // Load from localStorage
    const savedCart = localStorage.getItem(`sharpshop_cart_${customerId}`);
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, [customerId, fetchData]);

  // Sync cart to localStorage
  useEffect(() => {
    if (!loading) {
      localStorage.setItem(`sharpshop_cart_${customerId}`, JSON.stringify(cart));
    }
  }, [cart, customerId, loading]);

  const addRow = () => {
    setInputRows([...inputRows, { product: '', quantity: 1, unit_price: 0 }]);
  };

  const removeRow = (index: number) => {
    setInputRows(inputRows.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: string, value: string | number) => {
    const newRows = [...inputRows];
    if (field === 'product') {
      const prod = availableProducts.find(p => p.id.toString() === value);
      if (prod) {
        newRows[index] = { ...newRows[index], product: value, unit_price: parseFloat(prod.price) };
      }
    } else {
      newRows[index] = { ...newRows[index], [field]: value };
    }
    setInputRows(newRows);
  };

  const addToCart = () => {
    const validRows = inputRows.filter(row => row.product !== '');
    if (validRows.length === 0) {
      toast.error('Please select at least one product');
      return;
    }

    const newCartItems: CartItem[] = validRows.map(row => {
      const prod = availableProducts.find(p => p.id.toString() === row.product);
      return {
        product: row.product,
        product_name: prod?.name || 'Unknown',
        quantity: row.quantity,
        unit_price: row.unit_price,
        total: row.quantity * row.unit_price
      };
    });

    if (editingIndex !== null) {
      // Replace existing item (Standard update)
      const updatedCart = [...cart];
      updatedCart[editingIndex] = newCartItems[0];
      setCart(updatedCart);
      setEditingIndex(null);
      toast.success('Item updated in cart');
    } else {
      // Merge logic: Check if item already exists in cart
      setCart(prevCart => {
        const updatedCart = [...prevCart];
        newCartItems.forEach(newItem => {
          const existingIndex = updatedCart.findIndex(item => item.product === newItem.product);
          if (existingIndex !== -1) {
            // Update quantity of existing item
            updatedCart[existingIndex] = {
              ...updatedCart[existingIndex],
              quantity: updatedCart[existingIndex].quantity + newItem.quantity,
              total: (updatedCart[existingIndex].quantity + newItem.quantity) * updatedCart[existingIndex].unit_price
            };
          } else {
            // Add as new row
            updatedCart.push(newItem);
          }
        });
        return updatedCart;
      });
      toast.success('Cart updated');
    }

    setInputRows([{ product: '', quantity: 1, unit_price: 0 }]);
  };

  const editCartItem = (index: number) => {
    const item = cart[index];
    // Add to input rows
    setInputRows([{ product: item.product, quantity: item.quantity, unit_price: item.unit_price }]);
    setEditingIndex(index);
    toast.info('Editing item...');
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
    toast.info('Item removed');
  };

  const clearCart = () => {
    if (window.confirm('Are you sure you want to clear the cart?')) {
      setCart([]);
      localStorage.removeItem(`sharpshop_cart_${customerId}`);
      toast.info('Cart cleared');
    }
  };

  const calculateTotal = () => {
    return cart.reduce((acc, item) => acc + item.total, 0);
  };

  const handleSubmit = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiCall('/customers/sales/', 'POST', {
        customer: customerId,
        items: cart,
        total_amount: calculateTotal(),
        status: 'Confirmed'
      });
      toast.success('Sale recorded successfully');
      navigate('/dashboard/shop-customers');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to record sale';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="mt-1">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">New Sale</h1>
          <p className="text-slate-500 font-medium text-sm">
            Ordering for: <span className="text-slate-900 font-bold">{customer?.name}</span>
          </p>
        </div>
      </div>

      {/* Add Items Card */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-6 space-y-6">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Add Items</h2>
          
          <div className="space-y-4">
            {inputRows.map((row, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-12 md:col-span-7 space-y-1.5">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item</Label>
                  <Select value={row.product} onValueChange={(val) => updateRow(index, 'product', val)}>
                    <SelectTrigger className="bg-slate-50 border-slate-100 h-11 rounded-lg">
                      <SelectValue placeholder="Select product..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableProducts.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-5 md:col-span-2 space-y-1.5">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Qty</Label>
                  <Input 
                    type="number" 
                    value={row.quantity} 
                    onChange={e => updateRow(index, 'quantity', parseInt(e.target.value))}
                    className="bg-slate-50 border-slate-100 h-11 rounded-lg"
                  />
                </div>
                <div className="col-span-5 md:col-span-2 space-y-1.5">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Price (₦)</Label>
                  <Input 
                    type="number" 
                    value={row.unit_price} 
                    onChange={e => updateRow(index, 'unit_price', parseFloat(e.target.value))}
                    className="bg-slate-50 border-slate-100 h-11 rounded-lg"
                  />
                </div>
                <div className="col-span-2 md:col-span-1 flex justify-end pb-1.5">
                  <Button variant="ghost" size="icon" onClick={() => removeRow(index)} className="text-red-300 hover:text-red-500 h-8 w-8">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={addRow} className="h-10 px-6 rounded-lg font-bold text-xs gap-2 border-slate-200">
              <Plus className="h-4 w-4" />
              Add Row
            </Button>
            <Button onClick={addToCart} className="h-10 px-6 rounded-lg font-bold text-xs gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
              <ShoppingCart className="h-4 w-4" />
              {editingIndex !== null ? 'Update Cart' : 'Add to Cart'}
            </Button>
            {editingIndex !== null && (
              <Button variant="ghost" onClick={() => { setEditingIndex(null); setInputRows([{ product: '', quantity: 1, unit_price: 0 }]); }} className="h-10 px-4 rounded-lg font-bold text-xs text-slate-500">
                Cancel Edit
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cart Card */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="p-6">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Cart ({cart.length} items)</h2>
          </div>
          
          <Table>
            <TableHeader className="bg-slate-50 border-y border-slate-100">
              <TableRow>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10 w-16">SN</TableHead>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10">Item</TableHead>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10">Qty</TableHead>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10">Price</TableHead>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10">Total</TableHead>
                <TableHead className="text-[10px] font-bold text-slate-500 uppercase tracking-widest h-10 text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cart.map((item, index) => (
                <TableRow key={index} className={`border-b border-slate-50 ${editingIndex === index ? 'bg-amber-50' : ''}`}>
                  <TableCell className="py-4 text-slate-500">{index + 1}</TableCell>
                  <TableCell className="py-4 font-normal text-slate-800">{item.product_name}</TableCell>
                  <TableCell className="py-4 text-slate-600">{item.quantity}</TableCell>
                  <TableCell className="py-4 text-slate-600">₦{item.unit_price.toLocaleString()}</TableCell>
                  <TableCell className="py-4 text-slate-900 font-medium">₦{item.total.toLocaleString()}</TableCell>
                  <TableCell className="py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => editCartItem(index)} className="text-amber-500 hover:text-amber-600">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => removeFromCart(index)} className="text-red-400 hover:text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {cart.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-400 font-medium text-sm">
                    Cart is empty
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            {cart.length > 0 && (
              <TableFooter className="bg-slate-50 border-t border-slate-100">
                <TableRow className="hover:bg-slate-50">
                  <TableCell colSpan={4} className="h-12 font-medium uppercase tracking-widest text-[10px] text-slate-500 pl-6">Total Amount</TableCell>
                  <TableCell className="h-12 text-base font-semibold text-slate-900">₦{calculateTotal().toLocaleString()}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
          
          <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-start gap-4">
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting || cart.length === 0}
              className="h-12 px-8 rounded-xl font-bold text-sm gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Confirm Order
            </Button>
            <Button 
              variant="outline"
              onClick={clearCart} 
              disabled={isSubmitting || cart.length === 0}
              className="h-12 px-8 rounded-xl font-bold text-sm gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
