import { ProductCard } from './ProductCard';

const mockProducts = [
  {
    id: '1',
    name: 'Wireless Bluetooth Headphones Pro',
    price: 45000,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    vendorId: 'sharpshop',
    vendorName: 'SharpShop',
    isPremium: true,
    discount: 15,
    previewImages: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1524678606370-a47ad25cb82a?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '2',
    name: 'Smart Watch Series 5',
    price: 85000,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    vendorId: 'techzone',
    vendorName: 'TechZone Store',
    isPremium: true,
    previewImages: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '3',
    name: 'Premium Leather Laptop Bag',
    price: 32000,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
    vendorId: 'sharpshop',
    vendorName: 'SharpShop',
    isPremium: true,
    discount: 20,
    previewImages: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1622560480654-d96214fdc887?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '4',
    name: 'Portable Power Bank 20000mAh',
    price: 15000,
    image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop',
    vendorId: 'gadgetworld',
    vendorName: 'Gadget World',
    isPremium: true,
    previewImages: [
      'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1618478594486-c65b899c4936?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '5',
    name: 'Sport Running Shoes',
    price: 18500,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
    vendorId: 'sharpshop',
    vendorName: 'SharpShop',
    isPremium: true,
    previewImages: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1534105615256-13940a56ff44?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '6',
    name: 'Wireless Charging Pad',
    price: 12000,
    image: 'https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?w=400&h=400&fit=crop',
    vendorId: 'techzone',
    vendorName: 'TechZone Store',
    isPremium: true,
    discount: 10,
    previewImages: [
      'https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1622782914767-404fb9ab3f57?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '7',
    name: 'Premium Coffee Maker',
    price: 55000,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop',
    vendorId: 'homeessentials',
    vendorName: 'Home Essentials',
    isPremium: true,
    previewImages: [
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefda?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1459755486867-b55449bb39ff?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1497515114889-2e3ef2fa5dba?w=400&h=400&fit=crop',
    ],
  },
  {
    id: '8',
    name: 'Fitness Tracker Band',
    price: 25000,
    image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=400&h=400&fit=crop',
    vendorId: 'sharpshop',
    vendorName: 'SharpShop',
    isPremium: true,
    previewImages: [
      'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1557438159-51eec7a6c9e8?w=400&h=400&fit=crop',
    ],
  },
];

export function FeaturedProducts() {
  return (
    <section className="py-6">
      <div className="container-main">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold mb-1">Featured Products</h2>
          </div>
          <a href="/category/all" className="text-primary hover:underline text-sm font-medium">
            View All →
          </a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
          {mockProducts.slice(0, 5).map(product => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <a href="/category/all" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-8 py-2">
            Read More
          </a>
        </div>
      </div>
    </section>
  );
}
