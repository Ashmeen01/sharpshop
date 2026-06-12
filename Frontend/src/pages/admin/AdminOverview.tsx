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
  { id: '1', name: 'TechZone Store', owner: 'John Doe', plan: 'Standard', products: 45, status: 'Active' },
  { id: '2', name: 'Fashion Hub', owner: 'Sarah Smith', plan: 'Free', products: 23, status: 'Active' },
  { id: '3', name: 'Home Essentials', owner: 'Mike Brown', plan: 'Standard', products: 67, status: 'Active' },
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
              <p className="text-2xl font-medium">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Shops & Orders */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Shops */}
        <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-row items-center justify-between py-3 px-4">
            <div>
              <CardTitle className="text-sm font-medium text-primary uppercase tracking-wider">Recent Shops</CardTitle>
              <CardDescription className="text-[10px]">Newly registered shops</CardDescription>
            </div>
            <Link to="/master-admin/shops">
              <Button variant="ghost" size="sm" className="h-8 text-[10px] text-slate-500 font-medium">
                View All <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="w-full">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-white">
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[40%]">Shop</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Plan</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Products</th>
                    <th className="text-center px-3 py-2.5 text-[10px] font-semibold text-slate-600 w-[20%]">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentShops.map((shop) => (
                    <tr key={shop.id} className="border-b border-border/30 hover:bg-slate-50/50 transition-colors">
                      <td className="px-3 py-2 border-r border-border/20 overflow-hidden">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <p className="text-xs font-medium text-primary truncate">{shop.name}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{shop.owner}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2 border-r border-border/20 text-center">
                        <Badge variant={shop.plan === 'Standard' ? 'default' : 'secondary'} className="text-[9px]">
                          {shop.plan}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600 border-r border-border/20 text-center">{shop.products}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge variant={shop.status === 'Active' ? 'outline' : 'secondary'} className={`text-[9px] ${shop.status === 'Active' ? 'border-green-500 text-green-500 bg-green-50' : ''}`}>
                          {shop.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-row items-center justify-between py-3 px-4">
            <div>
              <CardTitle className="text-sm font-medium text-primary uppercase tracking-wider">Recent Orders</CardTitle>
              <CardDescription className="text-[10px]">Latest platform orders</CardDescription>
            </div>
            <Link to="/master-admin/orders">
              <Button variant="ghost" size="sm" className="h-8 text-[10px] text-slate-500 font-medium">
                View All <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="w-full">
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-white">
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[25%]">Order</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[35%]">Shop</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Amount</th>
                    <th className="text-center px-3 py-2.5 text-[10px] font-semibold text-slate-600 w-[20%]">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-border/30 hover:bg-slate-50/50 transition-colors">
                      <td className="px-3 py-2 text-xs font-medium text-primary border-r border-border/20 truncate">{order.id}</td>
                      <td className="px-3 py-2 text-xs text-slate-600 border-r border-border/20 truncate">{order.shop}</td>
                      <td className="px-3 py-2 text-xs font-medium text-slate-700 border-r border-border/20 truncate">₦{order.amount.toLocaleString()}</td>
                      <td className="px-3 py-2 text-center">
                        <Badge 
                          className={`text-[9px] ${order.status === 'Completed' ? 'bg-green-500' : order.status === 'Pending' ? 'bg-yellow-500' : 'bg-blue-500'}`}
                        >
                          {order.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
