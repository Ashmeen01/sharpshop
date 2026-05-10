import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, X, ShoppingCart, Trash2, Receipt, ArrowRight, Loader2, Edit2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { CurrencyInput } from '@/components/CurrencyInput';

interface Product {
  id: number;
  name: string;
  price: string;
  quantity: number;
  barcode?: string;
}

interface Customer {
  id: number;
  name: string;
  balance: number; // positive = owes money, negative = has credit
}

interface CartItem {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface AccountType {
  id: number;
  name: string;
  account_number: string;
}

export default function NewSale() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Current input rows (using string for inputs to allow clearing 0)
  const [inputRows, setInputRows] = useState<{product: string, quantity: string | number, unit_price: string | number}[]>([
    { product: '', quantity: 1, unit_price: '' }
  ]);
  
  // Cart items
  const [cart, setCart] = useState<CartItem[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Payment details (using string for inputs to allow clearing 0)
  const [paymentDetails, setPaymentDetails] = useState({
    amount_paid: '' as string | number,
    discount: '' as string | number,
    payment_method: 'Cash Payment',
    account_type: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [customerData, productsData, accountTypesData] = await Promise.all([
        apiCall(`/customers/list/${customerId}/`, 'GET'),
        apiCall('/products/in-stock/', 'GET'),
        apiCall('/customers/account-types/', 'GET')
      ]);
      setCustomer(customerData);
      setAvailableProducts(productsData);
      setAccountTypes(accountTypesData);
      
      // Auto-select "Cash" account if exists
      if (accountTypesData.length > 0) {
        const cashAcc = accountTypesData.find((a: AccountType) => a.name.toLowerCase().includes('cash'));
        if (cashAcc) {
          setPaymentDetails(prev => ({ ...prev, account_type: cashAcc.id.toString() }));
        } else {
          setPaymentDetails(prev => ({ ...prev, account_type: accountTypesData[0].id.toString() }));
        }
      }
    } catch (err) {
      toast.error('Failed to load data');
      navigate('/dashboard/shop-customers');
    } finally {
      setLoading(false);
    }
  }, [customerId, navigate]);

  useEffect(() => {
    fetchData();
    // Load from localStorage with validation
    const savedCart = localStorage.getItem(`sharpshop_cart_${customerId}`);
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        // Basic validation to prevent crashes from old versions
        if (Array.isArray(parsed)) {
          const validated = parsed.filter(item => 
            item && typeof item.product_id === 'number' && typeof item.subtotal === 'number'
          );
          if (validated.length !== parsed.length) {
            console.warn('Filtered out incompatible cart items');
          }
          setCart(validated);
        }
      } catch (e) {
        console.error('Failed to parse saved cart', e);
        localStorage.removeItem(`sharpshop_cart_${customerId}`);
      }
    }
  }, [customerId, fetchData]);

  // Sync cart to localStorage
  useEffect(() => {
    if (!loading) {
      localStorage.setItem(`sharpshop_cart_${customerId}`, JSON.stringify(cart));
    }
  }, [cart, customerId, loading]);

  const addRow = () => {
    setInputRows([...inputRows, { product: '', quantity: 1, unit_price: '' }]);
  };

  const removeRow = (index: number) => {
    if (inputRows.length > 1) {
      setInputRows(inputRows.filter((_, i) => i !== index));
    } else {
      setInputRows([{ product: '', quantity: 1, unit_price: '' }]);
    }
  };

  const updateRow = (index: number, field: string, value: string | number) => {
    const newRows = [...inputRows];
    if (field === 'product') {
      const targetProduct = availableProducts.find(p => {
        const displayString = `${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`;
        return displayString === value;
      }) || availableProducts.find(p => p.id.toString() === String(value));

      if (targetProduct) {
        newRows[index] = { ...newRows[index], product: value, unit_price: targetProduct.price };
      } else {
        newRows[index] = { ...newRows[index], product: value };
      }
    } else if (field === 'quantity') {
      const prodId = newRows[index].product;
      if (prodId) {
        const prod = availableProducts.find(p => p.id.toString() === prodId);
        if (prod && Number(value) > prod.quantity) {
          toast.warning(`Only ${prod.quantity} items available in stock`);
        }
      }
      newRows[index] = { ...newRows[index], [field]: value };
    } else {
      newRows[index] = { ...newRows[index], [field]: value };
    }
    setInputRows(newRows);
  };

  const addToCart = () => {
    const validRows = inputRows.filter(row => row.product !== '' && Number(row.quantity) > 0);
    if (validRows.length === 0) {
      toast.error('Please select at least one product with quantity > 0');
      return;
    }

    try {
      const newCartItems: CartItem[] = validRows.map(row => {
        const targetProduct = availableProducts.find(p => {
          const displayString = `${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`;
          return displayString === row.product;
        }) || availableProducts.find(p => p.id.toString() === String(row.product));

        const qty = Number(row.quantity);
        const price = Number(row.unit_price) || 0;
        
        if (targetProduct && qty > targetProduct.quantity) {
          throw new Error(`${targetProduct.name}: Only ${targetProduct.quantity} available in stock`);
        }

        return {
          product_id: targetProduct?.id || parseInt(row.product),
          product_name: targetProduct?.name || 'Unknown',
          quantity: qty,
          unit_price: price,
          subtotal: qty * price
        };
      });

      if (editingIndex !== null) {
        // Replace existing item
        const updatedCart = [...cart];
        updatedCart[editingIndex] = newCartItems[0];
        setCart(updatedCart);
        setEditingIndex(null);
        toast.success('Item updated in cart');
      } else {
        // Merge logic
        setCart(prevCart => {
          const updatedCart = [...prevCart];
          newCartItems.forEach(newItem => {
            const existingIndex = updatedCart.findIndex(item => item.product_id === newItem.product_id);
            if (existingIndex !== -1) {
              const newQty = updatedCart[existingIndex].quantity + newItem.quantity;
              
              // Validation for merged quantity
              const prod = availableProducts.find(p => p.id === newItem.product_id);
              if (prod && newQty > prod.quantity) {
                 toast.error(`Cannot add more ${prod.name}. Max stock reached.`);
                 return;
              }

              updatedCart[existingIndex] = {
                ...updatedCart[existingIndex],
                quantity: newQty,
                subtotal: newQty * updatedCart[existingIndex].unit_price
              };
            } else {
              updatedCart.push(newItem);
            }
          });
          return updatedCart;
        });
        toast.success('Cart updated');
      }

      setInputRows([{ product: '', quantity: 1, unit_price: '' }]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Validation error';
      toast.error(message);
    }
  };

  const editCartItem = (index: number) => {
    const item = cart[index];
    setInputRows([{ product: item.product_id.toString(), quantity: item.quantity, unit_price: item.unit_price }]);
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
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  };

  const calculateNetTotal = () => {
    return calculateTotal() - Number(paymentDetails.discount || 0);
  };

  // How much the customer still owes for THIS sale
  const balanceDue = calculateNetTotal() - Number(paymentDetails.amount_paid || 0);

  // What their account balance will be after this sale is recorded
  // positive = they owe money, negative = they have credit
  const currentBalance = customer?.balance || 0;
  const newCustomerBalance = currentBalance + balanceDue;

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
        total_amount: calculateTotal(), // Send Gross Total
        amount_paid: Number(paymentDetails.amount_paid || 0),
        discount: Number(paymentDetails.discount || 0),
        payment_method: paymentDetails.payment_method,
        account_type: paymentDetails.account_type || null,
        status: 'Confirmed'
      });
      toast.success('Sale recorded successfully');
      localStorage.removeItem(`sharpshop_cart_${customerId}`);
      navigate('/dashboard/billing');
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
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="mt-1">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-xl font-medium text-slate-800 tracking-tight">New Sale</h1>
          <p className="text-slate-500 font-medium text-xs">
            Ordering for: <span className="text-slate-900 font-medium">{customer?.name}</span>
          </p>
        </div>
      </div>

      {/* Add Items Card */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-4">
          <h2 className="text-xs font-medium text-slate-800 uppercase tracking-wider">Add Items</h2>
          
          <div className="space-y-4">
            {inputRows.map((row, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-12 md:col-span-7 space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Item</Label>
                  <div className="relative">
                    <Input
                      list={`sale-item-list-${index}`}
                      value={row.product}
                      onChange={(e) => updateRow(index, 'product', e.target.value)}
                      placeholder="Search name or barcode..."
                      className="bg-slate-50 border-slate-100 h-10 rounded-lg text-xs"
                    />
                    <datalist id={`sale-item-list-${index}`}>
                      {availableProducts.map(p => (
                        <option 
                          key={p.id} 
                          value={`${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`}
                        />
                      ))}
                    </datalist>
                  </div>
                </div>
                <div className="col-span-5 md:col-span-2 space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Qty</Label>
                  <Input 
                    type="number" 
                    value={row.quantity} 
                    onFocus={(e) => e.target.select()}
                    onChange={e => updateRow(index, 'quantity', e.target.value)}
                    className="bg-slate-50 border-slate-100 h-10 rounded-lg"
                  />
                </div>
                <div className="col-span-5 md:col-span-2 space-y-1">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Price (₦)</Label>
                  <CurrencyInput
                    placeholder="0.00"
                    value={row.unit_price}
                    onValueChange={(val) => updateRow(index, 'unit_price', val)}
                    className="bg-slate-50 border-slate-100 h-10 rounded-lg text-xs w-full px-3"
                  />
                </div>
                <div className="col-span-2 md:col-span-1 flex justify-end pb-1">
                  <Button variant="ghost" size="icon" onClick={() => removeRow(index)} className="text-slate-300 hover:text-red-500 h-8 w-8 transition-colors">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={addRow} className="h-9 px-4 rounded-lg font-medium text-[11px] gap-2 border-slate-200">
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </Button>
            <Button onClick={addToCart} className="h-9 px-4 rounded-lg font-medium text-[11px] gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
              <ShoppingCart className="h-3.5 w-3.5" />
              {editingIndex !== null ? 'Update Cart' : 'Add to Cart'}
            </Button>
            {editingIndex !== null && (
              <Button variant="ghost" onClick={() => { setEditingIndex(null); setInputRows([{ product: '', quantity: 1, unit_price: '' }]); }} className="h-9 px-3 rounded-lg font-medium text-[11px] text-slate-500">
                Cancel Edit
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cart Card */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-xs font-medium text-slate-800 uppercase tracking-wider">Cart ({cart.length} items)</h2>
          </div>
          
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="border-none">
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 w-16">SN</TableHead>
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9">Item</TableHead>
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9">Qty</TableHead>
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9">Price</TableHead>
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9">Total</TableHead>
                <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cart.map((item, index) => (
                <TableRow key={index} className={`border-b border-slate-50 ${editingIndex === index ? 'bg-primary/5' : ''}`}>
                  <TableCell className="py-3 text-slate-500 text-xs">{index + 1}</TableCell>
                  <TableCell className="py-3 font-normal text-slate-800 text-xs">{item.product_name}</TableCell>
                  <TableCell className="py-3 text-slate-600 text-xs">{item.quantity}</TableCell>
                  <TableCell className="py-3 text-slate-600 text-xs">₦{(item.unit_price || 0).toLocaleString()}</TableCell>
                  <TableCell className="py-3 text-slate-900 font-medium text-xs">₦{(item.subtotal || 0).toLocaleString()}</TableCell>
                  <TableCell className="py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => editCartItem(index)} className="text-primary hover:text-primary/80 h-7 w-7 transition-colors">
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => removeFromCart(index)} className="text-slate-400 hover:text-red-500 h-7 w-7 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {cart.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-400 font-medium text-xs">
                    Cart is empty
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            {cart.length > 0 && (
              <TableFooter className="bg-slate-50 border-t border-slate-100">
                <TableRow className="hover:bg-slate-50">
                  <TableCell colSpan={4} className="h-10 font-medium uppercase tracking-widest text-[9px] text-slate-500 pl-6">Subtotal</TableCell>
                  <TableCell className="h-10 text-sm font-medium text-slate-900">₦{(calculateTotal() || 0).toLocaleString()}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>

          {cart.length > 0 && (
            <div className="p-6 border-t border-slate-100 bg-white">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-1 w-8 bg-primary rounded-full" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-[0.2em]">Payment Handling</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Discount Section - Separated visually */}
                <div className="space-y-2 p-3 bg-slate-50/50 rounded-lg border border-slate-100">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <Info className="h-3 w-3 text-primary" /> Discount (₦)
                  </Label>
                  <CurrencyInput 
                    value={paymentDetails.discount}
                    onValueChange={val => setPaymentDetails({...paymentDetails, discount: val})}
                    className="bg-white border-slate-200 h-10 rounded-sm font-bold text-xs text-primary focus-visible:ring-primary/20"
                    placeholder="0.00"
                  />
                  <p className="text-[9px] text-slate-400 font-medium leading-relaxed italic">Reduces the total amount owed.</p>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Amount Paid (₦)</Label>
                  <CurrencyInput 
                    value={paymentDetails.amount_paid}
                    onValueChange={val => setPaymentDetails({...paymentDetails, amount_paid: val})}
                    className="bg-white border-slate-200 h-10 rounded-sm font-bold text-slate-900 text-xs focus-visible:ring-primary/20"
                    placeholder="0.00"
                  />
                  <p className="text-[9px] text-slate-400 font-medium">Actual cash/transfer received.</p>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Method</Label>
                  <Select 
                    value={paymentDetails.payment_method} 
                    onValueChange={(val) => setPaymentDetails({...paymentDetails, payment_method: val})}
                  >
                    <SelectTrigger className="bg-white border-slate-200 h-10 rounded-sm font-semibold text-xs focus:ring-primary/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash Payment">Cash Payment</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      <SelectItem value="Card Payment">Card Payment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Account/Bank</Label>
                  <Select 
                    value={paymentDetails.account_type} 
                    onValueChange={(val) => setPaymentDetails({...paymentDetails, account_type: val})}
                  >
                    <SelectTrigger className="bg-white border-slate-200 h-10 rounded-sm font-semibold text-xs focus:ring-primary/20">
                      <SelectValue placeholder="Select account..." />
                    </SelectTrigger>
                    <SelectContent>
                      {accountTypes.map(acc => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>
                          {acc.name} {acc.account_number ? `(${acc.account_number})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-primary/10 overflow-hidden">
                {/* Existing credit notice */}
                {currentBalance < 0 && (
                  <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100 flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-medium text-emerald-700/70 uppercase tracking-widest">Wallet Credit</p>
                      <p className="text-base font-semibold text-emerald-700">₦{Math.abs(currentBalance).toLocaleString()}</p>
                    </div>
                    <p className="text-[9px] text-emerald-600 font-medium max-w-[160px] text-right">Will be applied automatically when they don't pay in full</p>
                  </div>
                )}
                {/* Existing debt notice */}
                {currentBalance > 0 && (
                  <div className="px-4 py-3 bg-red-50 border-b border-red-100 flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-medium text-red-600/70 uppercase tracking-widest">Outstanding Debt</p>
                      <p className="text-base font-semibold text-red-600">₦{currentBalance.toLocaleString()}</p>
                    </div>
                    <p className="text-[9px] text-red-500 font-medium max-w-[160px] text-right">New sale will add to this balance</p>
                  </div>
                )}

                <div className="p-4 bg-primary/5 flex justify-between items-center">
                  <div className="space-y-0.5">
                    <p className="text-[9px] font-medium text-primary/60 uppercase tracking-widest">Net Total Due</p>
                    <p className="text-xl font-semibold text-primary">₦{(calculateNetTotal() || 0).toLocaleString()}</p>
                    {Number(paymentDetails.amount_paid || 0) > 0 && (
                      <p className="text-[9px] text-slate-500 font-medium">Paid: ₦{Number(paymentDetails.amount_paid).toLocaleString()} &nbsp;&bull;&nbsp; Still owes: ₦{Math.max(0, balanceDue).toLocaleString()}</p>
                    )}
                  </div>
                  <div className="text-right space-y-0.5">
                    <p className="text-[9px] font-medium text-slate-400 uppercase tracking-widest">New Account Balance</p>
                    <p className={`text-base font-bold ${
                      newCustomerBalance > 0 ? 'text-red-600' :
                      newCustomerBalance < 0 ? 'text-emerald-600' :
                      'text-slate-900'
                    }`}>
                      {newCustomerBalance > 0
                        ? `–₦${newCustomerBalance.toLocaleString()}`
                        : newCustomerBalance < 0
                        ? `+₦${Math.abs(newCustomerBalance).toLocaleString()} credit`
                        : '₦0 (Settled)'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-start gap-3">
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting || cart.length === 0}
              className="h-10 px-6 rounded-lg font-medium text-xs gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
            >
              {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              Confirm Sale
            </Button>
            <Button 
              variant="outline"
              onClick={clearCart} 
              disabled={isSubmitting || cart.length === 0}
              className="h-10 px-6 rounded-lg font-medium text-xs gap-2 border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all shadow-sm"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
