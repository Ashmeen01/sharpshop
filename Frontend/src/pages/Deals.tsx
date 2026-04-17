import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { ProductCard } from '@/components/products/ProductCard';
import { Percent } from 'lucide-react';

const dealProducts = [
  { id: '1', name: 'Wireless Headphones Pro', price: 129.99, image: '/placeholder.svg', vendorId: 'techzone', vendorName: 'TechZone', discount: 38 },
  { id: '2', name: 'Smart Watch Series 5', price: 299.99, image: '/placeholder.svg', vendorId: 'gadgethub', vendorName: 'GadgetHub', discount: 33 },
  { id: '3', name: 'Premium Leather Bag', price: 149.99, image: '/placeholder.svg', vendorId: 'stylecraft', vendorName: 'StyleCraft', discount: 40 },
  { id: '4', name: 'Fitness Tracker Band', price: 69.99, image: '/placeholder.svg', vendorId: 'fitgear', vendorName: 'FitGear', discount: 43 },
  { id: '5', name: 'Bluetooth Speaker Mini', price: 49.99, image: '/placeholder.svg', vendorId: 'soundwave', vendorName: 'SoundWave', discount: 40 },
  { id: '6', name: 'Portable Charger 20000mAh', price: 59.99, image: '/placeholder.svg', vendorId: 'powerup', vendorName: 'PowerUp', discount: 42 },
];

export default function Deals() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MasterNavbar />
      
      <main className="flex-1">
        <div className="container-main py-8">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-4">
              <Percent className="h-5 w-5" />
              <span className="font-semibold">Hot Deals</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-3">Today's Best Deals</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Grab these amazing discounts before they're gone. New deals added daily.
            </p>
          </div>

          {/* Deals Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {dealProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                price={product.price}
                image={product.image}
                vendorId={product.vendorId}
                vendorName={product.vendorName}
                discount={product.discount}
              />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
