import { useState, useEffect } from 'react';
import { Save, MessageCircle, CreditCard, Store, User, Power, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

export default function Settings() {
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [shopData, setShopData] = useState<any>(null);

  const fetchShopSettings = async () => {
    setLoading(true);
    try {
      // Get dashboard status which includes shop slug
      const status = await apiCall('/vendors/dashboard/', 'GET');
      if (status.shop_slug) {
        const details = await apiCall(`/vendors/shop/public/${status.shop_slug}/`, 'GET');
        setShopData({
          ...details,
          is_active: status.shop_is_active
        });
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
      await apiCall('/vendors/shop/create/', 'PATCH', {
        shop_name: shopData.name,
        phone: shopData.phone,
        email: shopData.email,
        address: shopData.address,
        description: shopData.description,
        is_active: shopData.is_active
      });
      toast.success('Shop settings updated successfully');
      fetchShopSettings();
    } catch (error) {
      toast.error('Failed to update shop');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setIsSaving(true);
    try {
      const newStatus = !shopData.is_active;
      await apiCall('/vendors/shop/create/', 'PATCH', { is_active: newStatus });
      toast.success(`Shop ${newStatus ? 'activated' : 'deactivated'} successfully`);
      setShopData({...shopData, is_active: newStatus});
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
        <h2 className="text-2xl font-black text-primary">Store Control Center</h2>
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
                <CardTitle className="text-lg font-black text-primary">Store Identity</CardTitle>
                <CardDescription>Update your public store information.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveShop} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="shopName">Store Name</Label>
                    <Input 
                      id="shopName" 
                      value={shopData?.name || ''} 
                      onChange={e => setShopData({...shopData, name: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Business Phone</Label>
                      <Input 
                        id="phone" 
                        value={shopData?.phone || ''} 
                        onChange={e => setShopData({...shopData, phone: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Public Email</Label>
                      <Input 
                        id="email" 
                        value={shopData?.email || ''} 
                        onChange={e => setShopData({...shopData, email: e.target.value})}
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
                  <Button type="submit" className="font-bold h-12 px-8" disabled={isSaving}>
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? 'Updating...' : 'Sync Changes'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-border/50 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-border/50">
                  <CardTitle className="text-sm font-black uppercase tracking-widest text-primary">Presence Control</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 text-center space-y-4">
                  <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${shopData?.is_active ? 'bg-green-100' : 'bg-red-100'}`}>
                    {shopData?.is_active ? <Power className="h-8 w-8 text-green-600" /> : <PowerOff className="h-8 w-8 text-red-600" />}
                  </div>
                  <div>
                    <p className="font-black text-primary uppercase">Store Status: {shopData?.is_active ? 'LIVE' : 'OFFLINE'}</p>
                    <p className="text-xs text-muted-foreground font-medium">
                      {shopData?.is_active 
                        ? 'Your store is currently visible to customers on the marketplace.' 
                        : 'Your store is hidden. Customers cannot view your products.'}
                    </p>
                  </div>
                  <Button 
                    variant={shopData?.is_active ? 'destructive' : 'default'} 
                    className="w-full font-bold h-11" 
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
              <CardTitle className="text-lg font-black text-primary">WhatsApp Ordering</CardTitle>
              <CardDescription>Direct-to-chat ordering settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp Number</Label>
                <Input id="whatsapp" defaultValue="+234 812 345 6789" placeholder="+234..." className="h-11" />
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight">Include country code. Customers will message this number.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="welcomeMsg">Auto-Welcome Template</Label>
                <Textarea 
                  id="welcomeMsg" 
                  rows={3} 
                  defaultValue="Hello! Thanks for shopping with us. How can I help you today?" 
                />
              </div>
              <Button onClick={() => toast.success("WhatsApp synced")} className="font-bold">
                <Save className="h-4 w-4 mr-2" /> Sync Template
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payment">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-black text-primary">Settlement Account</CardTitle>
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
              <Button onClick={() => toast.success("Payment info updated")} className="font-bold">
                <Save className="h-4 w-4 mr-2" /> Update Settlement Info
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-black text-primary">Identity Settings</CardTitle>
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
              <Button onClick={() => toast.success("Password updated")} className="font-bold">
                <Save className="h-4 w-4 mr-2" /> Save Account Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
