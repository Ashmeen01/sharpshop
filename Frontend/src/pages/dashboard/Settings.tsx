import { useState, useEffect } from 'react';
import { Save, MessageCircle, CreditCard, Store, User, Power, PowerOff, Upload, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface ShopSettings {
  name: string;
  phone: string;
  whatsapp_number: string | null;
  email: string;
  address: string;
  description: string;
  logo: string | null;
  is_active: boolean;
  store_name: string;
  store_phone: string;
  store_email: string;
  store_address: string;
  store_logo: string | null;
  store_website: string;
  store_tagline: string;
}

export default function Settings() {
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [shopData, setShopData] = useState<ShopSettings | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [storeLogoFile, setStoreLogoFile] = useState<File | null>(null);
  const [storeLogoPreview, setStoreLogoPreview] = useState<string | null>(null);

  const fetchShopSettings = async () => {
    setLoading(true);
    try {
      // Get dashboard status which includes shop slug
      const status = await apiCall('/vendors/dashboard/', 'GET');
      if (status.shop_slug) {
        const details = await apiCall(`/vendors/shop/public/${status.shop_slug}/`, 'GET');
        setShopData({
          ...details,
          name: details.name,
          phone: details.phone,
          whatsapp_number: details.whatsapp_number,
          email: details.email,
          address: details.address,
          description: details.description,
          logo: details.logo,
          is_active: status.shop_is_active,
          store_name: details.store_name || details.name,
          store_phone: details.store_phone || details.phone,
          store_email: details.store_email || details.email,
          store_address: details.store_address || details.address,
          store_website: details.store_website || '',
          store_tagline: details.store_tagline || '',
          store_logo: details.store_logo || details.logo,
        });
        if (details.logo) setLogoPreview(details.logo);
        if (details.store_logo) setStoreLogoPreview(details.store_logo);
        else if (details.logo) setStoreLogoPreview(details.logo);
      }
    } catch (err) {
      console.error("Failed to load settings", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShopSettings();
  }, []);

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('shop_name', shopData?.name || '');
      formData.append('phone', shopData?.phone || '');
      formData.append('whatsapp_number', shopData?.whatsapp_number || '');
      formData.append('email', shopData?.email || '');
      formData.append('address', shopData?.address || '');
      formData.append('description', shopData?.description || '');
      formData.append('is_active', String(shopData?.is_active));
      
      // Append store fields
      formData.append('store_name', shopData?.store_name || '');
      formData.append('store_phone', shopData?.store_phone || '');
      formData.append('store_email', shopData?.store_email || '');
      formData.append('store_address', shopData?.store_address || '');
      formData.append('store_website', shopData?.store_website || '');
      formData.append('store_tagline', shopData?.store_tagline || '');
      
      if (logoFile) {
        formData.append('logo', logoFile);
      }
      if (storeLogoFile) {
        formData.append('store_logo', storeLogoFile);
      }

      await apiCall('/vendors/shop/create/', 'PATCH', formData);
      toast.success('Shop settings updated successfully');
      fetchShopSettings();
    } catch (error) {
      toast.error('Failed to update shop');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStoreLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setStoreLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setStoreLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleToggleActive = async () => {
    setIsSaving(true);
    try {
      const newStatus = !shopData?.is_active;
      await apiCall('/vendors/shop/create/', 'PATCH', { is_active: newStatus });
      toast.success(`Shop ${newStatus ? 'activated' : 'deactivated'} successfully`);
      if (shopData) {
        setShopData({...shopData, is_active: newStatus});
      }
    } catch (error) {
      toast.error('Failed to toggle shop status');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="h-[60vh] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-medium text-primary">Store Control Center</h2>
        <p className="text-muted-foreground font-medium">Manage your shop presence and account details.</p>
      </div>

      <Tabs defaultValue="shop" className="w-full">
        <TabsList className="mb-6 bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="shop" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <Store className="h-4 w-4 mr-2" /> Store
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <MessageCircle className="h-4 w-4 mr-2" /> WhatsApp
          </TabsTrigger>
          <TabsTrigger value="payment" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <CreditCard className="h-4 w-4 mr-2" /> Payouts
          </TabsTrigger>
          <TabsTrigger value="account" className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
            <User className="h-4 w-4 mr-2" /> Identity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="shop">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2 border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Store Identity</CardTitle>
                <CardDescription>Update your public store information.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveShop} className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-6 items-start">
                    <div className="space-y-4 shrink-0">
                      <Label>Store Logo</Label>
                      <div className="relative group">
                        <div className="w-32 h-32 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all group-hover:border-primary/50">
                          {logoPreview ? (
                            <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                          ) : (
                            <Upload className="h-8 w-8 text-slate-400" />
                          )}
                        </div>
                        <input 
                          type="file" 
                          id="logo-upload" 
                          className="hidden" 
                          accept="image/*"
                          onChange={handleLogoChange}
                        />
                        <Button 
                          type="button"
                          variant="secondary" 
                          size="sm" 
                          className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0 shadow-lg"
                          onClick={() => document.getElementById('logo-upload')?.click()}
                        >
                          <Upload className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex-1 space-y-4 w-full">
                      <div className="space-y-2">
                        <Label htmlFor="shopName">Store Name</Label>
                        <Input 
                          id="shopName" 
                          placeholder="e.g. Maimoon Phone Repair & Accessories"
                          value={shopData?.name || ''} 
                          onChange={e => setShopData({...shopData, name: e.target.value})}
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Public Email</Label>
                        <Input 
                          id="email" 
                          type="email"
                          placeholder="shop@example.com"
                          value={shopData?.email || ''} 
                          onChange={e => setShopData({...shopData, email: e.target.value})}
                          className="h-11"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5" /> Call Number
                      </Label>
                      <Input 
                        id="phone" 
                        placeholder="0800 000 0000"
                        value={shopData?.phone || ''} 
                        onChange={e => setShopData({...shopData, phone: e.target.value})}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp" className="flex items-center gap-2">
                        <MessageCircle className="h-3.5 w-3.5 text-green-600" /> WhatsApp Number (Optional)
                      </Label>
                      <Input 
                        id="whatsapp" 
                        placeholder="0800 000 0000"
                        value={shopData?.whatsapp_number || ''} 
                        onChange={e => setShopData({...shopData, whatsapp_number: e.target.value})}
                        className="h-11 border-green-100 focus-visible:ring-green-500"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Location Address</Label>
                    <Input 
                      id="address" 
                      value={shopData?.address || ''} 
                      onChange={e => setShopData({...shopData, address: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Store Bio</Label>
                    <Textarea 
                      id="description" 
                      rows={4} 
                      value={shopData?.description || ''} 
                      onChange={e => setShopData({...shopData, description: e.target.value})}
                    />
                  </div>

                  <div className="border-t border-slate-200 my-6 pt-6 space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-primary uppercase tracking-wider flex items-center gap-2">
                        <Store className="w-4 h-4" /> Invoice & PDF Branding Settings
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Customize how your business appears on PDF receipts, invoices, statements, and reports.
                      </p>
                    </div>

                    <div className="flex flex-col md:flex-row gap-6 items-start">
                      <div className="space-y-4 shrink-0">
                        <Label>PDF Store Logo</Label>
                        <div className="relative group">
                          <div className="w-32 h-32 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all group-hover:border-primary/50">
                            {storeLogoPreview ? (
                              <img src={storeLogoPreview} alt="PDF Logo" className="w-full h-full object-cover" />
                            ) : (
                              <Upload className="h-8 w-8 text-slate-400" />
                            )}
                          </div>
                          <input 
                            type="file" 
                            id="store-logo-upload" 
                            className="hidden" 
                            accept="image/*"
                            onChange={handleStoreLogoChange}
                          />
                          <Button 
                            type="button"
                            variant="secondary" 
                            size="sm" 
                            className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0 shadow-lg"
                            onClick={() => document.getElementById('store-logo-upload')?.click()}
                          >
                            <Upload className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex-1 space-y-4 w-full">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="storeName">PDF Store Name</Label>
                            <Input 
                              id="storeName" 
                              placeholder="If different from Store Name"
                              value={shopData?.store_name || ''} 
                              onChange={e => setShopData({...shopData, store_name: e.target.value})}
                              className="h-11"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="storeTagline">Store Tagline</Label>
                            <Input 
                              id="storeTagline" 
                              placeholder="e.g. Quality and affordable electronics"
                              value={shopData?.store_tagline || ''} 
                              onChange={e => setShopData({...shopData, store_tagline: e.target.value})}
                              className="h-11"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="storeWebsite">Store Website</Label>
                          <Input 
                            id="storeWebsite" 
                            placeholder="e.g. https://sharpshop.ng/my-store"
                            value={shopData?.store_website || ''} 
                            onChange={e => setShopData({...shopData, store_website: e.target.value})}
                            className="h-11"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="storePhone">PDF Support Phone</Label>
                        <Input 
                          id="storePhone" 
                          placeholder="Phone shown on PDFs"
                          value={shopData?.store_phone || ''} 
                          onChange={e => setShopData({...shopData, store_phone: e.target.value})}
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="storeEmail">PDF Support Email</Label>
                        <Input 
                          id="storeEmail" 
                          type="email"
                          placeholder="Email shown on PDFs"
                          value={shopData?.store_email || ''} 
                          onChange={e => setShopData({...shopData, store_email: e.target.value})}
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="storeAddress">PDF Address</Label>
                        <Input 
                          id="storeAddress" 
                          placeholder="Address shown on PDFs"
                          value={shopData?.store_address || ''} 
                          onChange={e => setShopData({...shopData, store_address: e.target.value})}
                          className="h-11"
                        />
                      </div>
                    </div>
                  </div>

                  <Button type="submit" className="font-medium h-12 px-8" disabled={isSaving}>
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? 'Updating...' : 'Sync Changes'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-border/50 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-border/50">
                  <CardTitle className="text-sm font-medium uppercase tracking-widest text-primary">Presence Control</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 text-center space-y-4">
                  <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${shopData?.is_active ? 'bg-green-100' : 'bg-red-100'}`}>
                    {shopData?.is_active ? <Power className="h-8 w-8 text-green-600" /> : <PowerOff className="h-8 w-8 text-red-600" />}
                  </div>
                  <div>
                    <p className="font-medium text-primary uppercase">Store Status: {shopData?.is_active ? 'LIVE' : 'OFFLINE'}</p>
                    <p className="text-xs text-muted-foreground font-medium">
                      {shopData?.is_active 
                        ? 'Your store is currently visible to customers on the marketplace.' 
                        : 'Your store is hidden. Customers cannot view your products.'}
                    </p>
                  </div>
                  <Button 
                    variant={shopData?.is_active ? 'destructive' : 'default'} 
                    className="w-full font-medium h-11" 
                    onClick={handleToggleActive}
                    disabled={isSaving}
                  >
                    {shopData?.is_active ? 'Go Offline' : 'Go Live'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="whatsapp">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium text-primary">WhatsApp Strategy</CardTitle>
              <CardDescription>Configure how customers interact with you via WhatsApp.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-green-50 rounded-xl border border-green-100 flex gap-4 items-start">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h4 className="font-medium text-green-900 text-sm">Direct-to-Chat Shopping</h4>
                  <p className="text-xs text-green-700 mt-1">
                    The WhatsApp number you set in <strong>Store Identity</strong> will be used for all "Chat with Vendor" buttons on your shop page.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="welcomeMsg">Auto-Welcome Template</Label>
                <Textarea 
                  id="welcomeMsg" 
                  rows={4} 
                  placeholder="Hello! I'm interested in your products..."
                  defaultValue="Hello! Thanks for shopping with us. How can I help you today?" 
                  className="resize-none"
                />
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">This message will be pre-filled when a customer clicks your WhatsApp link.</p>
              </div>
              <Button onClick={() => toast.success("WhatsApp template saved")} className="font-medium h-11 px-8">
                <Save className="h-4 w-4 mr-2" /> Sync Template
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium text-primary">Settlement Account</CardTitle>
              <CardDescription>Where we send your earnings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input id="bankName" defaultValue="Access Bank" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="accountNumber">Account Number</Label>
                  <Input id="accountNumber" defaultValue="0123456789" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountName">Account Holder Name</Label>
                <Input id="accountName" defaultValue="WearOriginal Global" />
              </div>
              <Button onClick={() => toast.success("Payment info updated")} className="font-medium">
                <Save className="h-4 w-4 mr-2" /> Update Settlement Info
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium text-primary">Identity Settings</CardTitle>
              <CardDescription>Manage your primary login credentials.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="email">Login Email</Label>
                <Input id="email" type="email" defaultValue="wearoriginal@gmail.com" />
              </div>
              <div className="space-y-2 border-t pt-4">
                <Label htmlFor="newPassword">Reset Password</Label>
                <Input id="newPassword" type="password" placeholder="New Password" />
              </div>
              <Button onClick={() => toast.success("Password updated")} className="font-medium">
                <Save className="h-4 w-4 mr-2" /> Save Account Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
