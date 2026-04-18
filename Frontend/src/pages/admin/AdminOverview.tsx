import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Store,
  Package,
  ShoppingCart,
  DollarSign,
  Users,
  TrendingUp,
  TrendingDown,
  ArrowRight,
} from 'lucide-react';

const stats = [
  { label: 'Total Shops', value: '156', change: '+12', trend: 'up', icon: Store },
  { label: 'Total Products', value: '2,450', change: '+89', trend: 'up', icon: Package },
  { label: 'Total Orders', value: '1,234', change: '+156', trend: 'up', icon: ShoppingCart },
  { label: 'Platform Revenue', value: '₦8,450,000', change: '+23%', trend: 'up', icon: DollarSign },
  { label: 'Active Users', value: '892', change: '+45', trend: 'up', icon: Users },
];

const recentShops = [
  { id: '1', name: 'TechZone Store', owner: 'John Doe', plan: 'Premium', products: 45, status: 'Active' },
  { id: '2', name: 'Fashion Hub', owner: 'Sarah Smith', plan: 'Free', products: 23, status: 'Active' },
  { id: '3', name: 'Home Essentials', owner: 'Mike Brown', plan: 'Premium', products: 67, status: 'Active' },
  { id: '4', name: 'GadgetWorld', owner: 'Ada Nwosu', plan: 'Free', products: 12, status: 'Pending' },
];

const recentOrders = [
  { id: '#ORD-5001', shop: 'TechZone Store', customer: 'Customer A', amount: 125000, status: 'Completed' },
  { id: '#ORD-5002', shop: 'Fashion Hub', customer: 'Customer B', amount: 45000, status: 'Pending' },
  { id: '#ORD-5003', shop: 'Home Essentials', customer: 'Customer C', amount: 89000, status: 'Completed' },
  { id: '#ORD-5004', shop: 'GadgetWorld', customer: 'Customer D', amount: 32000, status: 'Processing' },
];

export default function AdminOverview() {
  return (
    <div className="space-y-6">
      {/* Welcome */}
      {/* Header Removed */}
      <div className="flex justify-center">
        <Button variant="link" className="text-primary font-normal uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
          Platform Summary Report
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <stat.icon className="h-5 w-5 text-primary" />
                <span className={`text-xs flex items-center gap-1 ${stat.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                  {stat.trend === 'up' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {stat.change}
                </span>
              </div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Shops & Orders */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Shops */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Shops</CardTitle>
              <CardDescription>Newly registered shops</CardDescription>
            </div>
            <Link to="/master-admin/shops">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shop</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentShops.map((shop) => (
                  <TableRow key={shop.id}>
                    <TableCell>
                      <div>
                        <p className="text-primary">{shop.name}</p>
                        <p className="text-xs text-muted-foreground">{shop.owner}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={shop.plan === 'Premium' ? 'default' : 'secondary'}>
                        {shop.plan}
                      </Badge>
                    </TableCell>
                    <TableCell>{shop.products}</TableCell>
                    <TableCell>
                      <Badge variant={shop.status === 'Active' ? 'outline' : 'secondary'}>
                        {shop.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest platform orders</CardDescription>
            </div>
            <Link to="/master-admin/orders">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Shop</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="text-primary">{order.id}</TableCell>
                    <TableCell>{order.shop}</TableCell>
                    <TableCell>₦{order.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={order.status === 'Completed' ? 'default' : order.status === 'Pending' ? 'secondary' : 'outline'}
                        className={order.status === 'Completed' ? 'bg-green-500' : ''}
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link to="/master-admin/shops">
            <Button variant="outline">
              <Store className="h-4 w-4 mr-2" />
              Manage Shops
            </Button>
          </Link>
          <Link to="/master-admin/products">
            <Button variant="outline">
              <Package className="h-4 w-4 mr-2" />
              View Products
            </Button>
          </Link>
          <Link to="/master-admin/users">
            <Button variant="outline">
              <Users className="h-4 w-4 mr-2" />
              Manage Users
            </Button>
          </Link>
          <Link to="/master-admin/analytics">
            <Button variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
