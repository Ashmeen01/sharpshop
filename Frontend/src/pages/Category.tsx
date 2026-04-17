import { useParams } from 'react-router-dom';
import { Filter, SlidersHorizontal } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/products/ProductCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const mockProducts = [
  { id: '1', name: 'Wireless Bluetooth Headphones Pro', price: 45000, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: true, discount: 15 },
  { id: '2', name: 'Smart Watch Series 5', price: 85000, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop', vendorId: 'techzone', vendorName: 'TechZone Store', isPremium: true },
  { id: '3', name: 'Premium Leather Laptop Bag', price: 32000, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: true, discount: 20 },
  { id: '4', name: 'Portable Power Bank 20000mAh', price: 15000, image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop', vendorId: 'gadgetworld', vendorName: 'Gadget World', isPremium: true },
  { id: '5', name: 'Minimalist Desk Lamp', price: 18500, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: true },
  { id: '6', name: 'Wireless Charging Pad', price: 12000, image: 'https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?w=400&h=400&fit=crop', vendorId: 'techzone', vendorName: 'TechZone Store', isPremium: true, discount: 10 },
  { id: '7', name: 'Premium Coffee Maker', price: 55000, image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop', vendorId: 'homeessentials', vendorName: 'Home Essentials', isPremium: true },
  { id: '8', name: 'Fitness Tracker Band', price: 25000, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: true },
  { id: '9', name: 'Mechanical Keyboard RGB', price: 35000, image: 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=400&h=400&fit=crop', vendorId: 'techzone', vendorName: 'TechZone Store', isPremium: true },
  { id: '10', name: 'Wireless Mouse Pro', price: 18000, image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop', vendorId: 'gadgetworld', vendorName: 'Gadget World', isPremium: true, discount: 5 },
  { id: '11', name: 'USB-C Hub 7-in-1', price: 22000, image: 'https://images.unsplash.com/photo-1625723044792-44de16ccb4e9?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: true },
  { id: '12', name: 'Laptop Stand Aluminum', price: 15000, image: 'https://images.unsplash.com/photo-1527443060795-0402a18106c2?w=400&h=400&fit=crop', vendorId: 'homeessentials', vendorName: 'Home Essentials', isPremium: true },
];

const categoryNames: Record<string, string> = {
  'electronics': 'Electronics',
  'fashion': 'Fashion',
  'home-garden': 'Home & Garden',
  'sports': 'Sports',
  'beauty': 'Beauty',
  'all': 'All Products',
};

function FilterSidebar() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold mb-3">Price Range</h3>
        <div className="space-y-2">
          {['Under ₦10,000', '₦10,000 - ₦25,000', '₦25,000 - ₦50,000', 'Above ₦50,000'].map(range => (
            <div key={range} className="flex items-center space-x-2">
              <Checkbox id={range} />
              <Label htmlFor={range} className="text-sm font-normal cursor-pointer">{range}</Label>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-semibold mb-3">Seller Type</h3>
        <div className="space-y-2">
          {['Premium Sellers', 'All Sellers'].map(type => (
            <div key={type} className="flex items-center space-x-2">
              <Checkbox id={type} />
              <Label htmlFor={type} className="text-sm font-normal cursor-pointer">{type}</Label>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-semibold mb-3">Discount</h3>
        <div className="space-y-2">
          {['On Sale', '10% off or more', '20% off or more'].map(discount => (
            <div key={discount} className="flex items-center space-x-2">
              <Checkbox id={discount} />
              <Label htmlFor={discount} className="text-sm font-normal cursor-pointer">{discount}</Label>
            </div>
          ))}
        </div>
      </div>
      <Button className="w-full">Apply Filters</Button>
    </div>
  );
}

export default function Category() {
  const { slug } = useParams();
  const categoryName = categoryNames[slug || 'all'] || 'Products';

  return (
    <div className="min-h-screen flex flex-col">
      <MasterNavbar />
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">{categoryName}</h1>
              <p className="text-muted-foreground">{mockProducts.length} products found</p>
            </div>
            <div className="flex items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">
                    <FilterSidebar />
                  </div>
                </SheetContent>
              </Sheet>
              <Select defaultValue="featured">
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="newest">Newest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid lg:grid-cols-[240px_1fr] gap-8">
            {/* Desktop Filters */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 bg-card rounded-xl border border-border p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Filter className="h-4 w-4" />
                  <h2 className="font-semibold">Filters</h2>
                </div>
                <FilterSidebar />
              </div>
            </aside>

            {/* Product Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {mockProducts.map(product => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
