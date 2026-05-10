import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Users, Store, Package, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';

const monthlyData = [
  { month: 'Jan', shops: 45, orders: 234, revenue: 2340000 },
  { month: 'Feb', shops: 52, orders: 289, revenue: 2890000 },
  { month: 'Mar', shops: 61, orders: 345, revenue: 3450000 },
  { month: 'Apr', shops: 78, orders: 412, revenue: 4120000 },
  { month: 'May', shops: 95, orders: 523, revenue: 5230000 },
  { month: 'Jun', shops: 112, orders: 634, revenue: 6340000 },
];

const topShops = [
  { name: 'Beauty Glow', revenue: 4100000, orders: 312 },
  { name: 'Home Essentials', revenue: 3200000, orders: 234 },
  { name: 'TechZone Store', revenue: 2450000, orders: 156 },
  { name: 'Fashion Hub', revenue: 890000, orders: 45 },
  { name: 'Sports Max', revenue: 780000, orders: 67 },
];

const topCategories = [
  { name: 'Electronics', products: 450, percentage: 28 },
  { name: 'Fashion', products: 380, percentage: 24 },
  { name: 'Home & Garden', products: 290, percentage: 18 },
  { name: 'Beauty', products: 250, percentage: 16 },
  { name: 'Sports', products: 180, percentage: 14 },
];

export default function AdminAnalytics() {
  const currentMonth = monthlyData[monthlyData.length - 1];
  const previousMonth = monthlyData[monthlyData.length - 2];

  const shopGrowth = ((currentMonth.shops - previousMonth.shops) / previousMonth.shops * 100).toFixed(1);
  const orderGrowth = ((currentMonth.orders - previousMonth.orders) / previousMonth.orders * 100).toFixed(1);
  const revenueGrowth = ((currentMonth.revenue - previousMonth.revenue) / previousMonth.revenue * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header Removed */}
      <div className="flex justify-center">
        <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
          Detailed Analytics Report
        </Button>
      </div>

      {/* Growth Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <Store className="h-5 w-5 text-primary" />
              <span className="text-sm flex items-center gap-1 text-green-500">
                <TrendingUp className="h-4 w-4" />
                +{shopGrowth}%
              </span>
            </div>
            <p className="text-3xl font-medium">{currentMonth.shops}</p>
            <p className="text-sm text-muted-foreground">Total Shops (This Month)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              <span className="text-sm flex items-center gap-1 text-green-500">
                <TrendingUp className="h-4 w-4" />
                +{orderGrowth}%
              </span>
            </div>
            <p className="text-3xl font-medium">{currentMonth.orders}</p>
            <p className="text-sm text-muted-foreground">Orders (This Month)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <span className="text-sm flex items-center gap-1 text-green-500">
                <TrendingUp className="h-4 w-4" />
                +{revenueGrowth}%
              </span>
            </div>
            <p className="text-3xl font-medium">₦{(currentMonth.revenue / 1000000).toFixed(1)}M</p>
            <p className="text-sm text-muted-foreground">Revenue (This Month)</p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Growth</CardTitle>
          <CardDescription>Platform growth over the last 6 months</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {monthlyData.map((data, idx) => (
              <div key={data.month} className="flex items-center gap-4">
                <span className="w-10 text-sm font-medium">{data.month}</span>
                <div className="flex-1 h-8 bg-secondary rounded-lg overflow-hidden">
                  <div 
                    className="h-full bg-primary rounded-lg transition-all"
                    style={{ width: `${(data.revenue / 6340000) * 100}%` }}
                  />
                </div>
                <span className="w-24 text-sm text-right">₦{(data.revenue / 1000000).toFixed(1)}M</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Shops & Categories */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Performing Shops</CardTitle>
            <CardDescription>By revenue this month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topShops.map((shop, idx) => (
                <div key={shop.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-medium">{shop.name}</p>
                      <p className="text-xs text-muted-foreground">{shop.orders} orders</p>
                    </div>
                  </div>
                  <span className="font-medium">₦{(shop.revenue / 1000000).toFixed(1)}M</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Categories</CardTitle>
            <CardDescription>By number of products</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topCategories.map((cat) => (
                <div key={cat.name} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{cat.name}</span>
                    <span className="text-muted-foreground">{cat.products} products ({cat.percentage}%)</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
