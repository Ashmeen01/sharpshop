import { useState } from 'react';
import { apiCall } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Store, CheckCircle, Hash } from 'lucide-react';

export default function ShopSetupForm({ onUpdate }: { onUpdate: () => void }) {
    const [shopName, setShopName] = useState('');
    const [slug, setSlug] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [description, setDescription] = useState('');
    const [logo, setLogo] = useState<File | null>(null);
    const [storeTagline, setStoreTagline] = useState('');
    const [storeWebsite, setStoreWebsite] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('shop_name', shopName);
            if (slug) formData.append('slug', slug);
            formData.append('phone', phone);
            formData.append('email', email);
            formData.append('address', address);
            formData.append('description', description);
            if (logo) formData.append('logo', logo);

            // Append new store settings fields
            formData.append('store_name', shopName);
            formData.append('store_phone', phone);
            formData.append('store_email', email);
            formData.append('store_address', address);
            formData.append('store_tagline', storeTagline);
            formData.append('store_website', storeWebsite);
            if (logo) formData.append('store_logo', logo); // Use logo as default store logo

            await apiCall('/vendors/shop/create/', 'POST', formData);
            onUpdate(); // Reload to enter unlocked dashboard mode!
        } catch (err: any) {
            setError(err.message || 'Failed to create shop.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-secondary/30 py-12 px-4 flex flex-col items-center justify-center font-outfit">
            <Card className="max-w-2xl w-full border-t-4 border-t-primary shadow-xl">
                <CardHeader className="text-center space-y-2">
                    <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-2">
                        <Store className="w-8 h-8 text-primary" />
                    </div>
                    <CardTitle className="text-3xl font-medium">Design Your Shop</CardTitle>
                    <CardDescription className="text-base text-muted-foreground">
                        Your subscription is active! It's time to set up your public shop profile. You can only create one shop.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {error && (
                            <div className="bg-destructive/10 text-destructive p-3 rounded-lg text-sm font-medium border border-destructive/20 animate-in fade-in">
                                {error}
                            </div>
                        )}
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Shop Name <span className="text-destructive">*</span></Label>
                                <Input 
                                    placeholder="E.g., Sharp Styles" 
                                    value={shopName} 
                                    onChange={(e) => setShopName(e.target.value)} 
                                    required 
                                    className="bg-background"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1 flex items-center justify-between">
                                    <span>Custom URL Slug</span>
                                    <span className="font-normal text-[10px] lowercase text-muted-foreground">(Optional)</span>
                                </Label>
                                <div className="relative">
                                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input 
                                        placeholder="sharp-styles" 
                                        value={slug} 
                                        onChange={(e) => setSlug(e.target.value)} 
                                        className="pl-9 bg-background"
                                    />
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Business Phone Contact</Label>
                                <Input placeholder="08000..." value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-background"/>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Business Support Email</Label>
                                <Input type="email" placeholder="contact@shop.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-background"/>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Shop Logo</Label>
                            <Input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => setLogo(e.target.files?.[0] || null)} 
                                className="bg-background cursor-pointer"
                            />
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Store Tagline <span className="font-normal text-[10px] lowercase text-muted-foreground">(Optional)</span></Label>
                                <Input 
                                    placeholder="e.g. Your one-stop shop for phones" 
                                    value={storeTagline} 
                                    onChange={(e) => setStoreTagline(e.target.value)} 
                                    className="bg-background"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Store Website <span className="font-normal text-[10px] lowercase text-muted-foreground">(Optional)</span></Label>
                                <Input 
                                    placeholder="e.g. https://sharpshop.ng/styles" 
                                    value={storeWebsite} 
                                    onChange={(e) => setStoreWebsite(e.target.value)} 
                                    className="bg-background"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Public Shop Address</Label>
                            <Input placeholder="Physical address of your store" value={address} onChange={(e) => setAddress(e.target.value)} className="bg-background"/>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs uppercase font-medium text-muted-foreground ml-1">Shop Description</Label>
                            <Textarea 
                                placeholder="Tell customers what you sell..." 
                                className="min-h-[100px] resize-none bg-background"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>

                        <Button type="submit" className="w-full h-12 text-lg font-medium mt-4" disabled={loading}>
                            {loading ? 'INITIALIZING SHOP...' : (
                                <span className="flex items-center gap-2"><CheckCircle className="w-5 h-5"/> PUBLISH MY SHOP</span>
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
