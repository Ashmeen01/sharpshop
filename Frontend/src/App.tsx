import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { PageTransition } from "@/components/layout/PageTransition";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { HelmetProvider } from 'react-helmet-async';

// Pages
import Index from "./pages/Index";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Category from "./pages/Category";
import Product from "./pages/Product";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Shops from "./pages/Shops";
import SubShop from "./pages/SubShop";
import SubShopProduct from "./pages/SubShopProduct";
import SubShopCart from "./pages/SubShopCart";
import SubShopCheckout from "./pages/SubShopCheckout";
import Deals from "./pages/Deals";
import Search from "./pages/Search";
import Pricing from "./pages/Pricing";
import Help from "./pages/Help";
import Contact from "./pages/Contact";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import About from "./pages/About";
import NotFound from "./pages/NotFound";
import MyOrders from "./pages/MyOrders";
import PaymentVerify from "./pages/PaymentVerify";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Vendor Dashboard
import DashboardLayout from "./pages/dashboard/DashboardLayout";
import Overview from "./pages/dashboard/Overview";
import Products from "./pages/dashboard/Products";
import Orders from "./pages/dashboard/Orders";
import Expenses from "./pages/dashboard/Expenses";
import Reports from "./pages/dashboard/Reports";
import Settings from "./pages/dashboard/Settings";
import Categories from "./pages/dashboard/Categories";
import Shelves from "./pages/dashboard/Shelves";
import ShelfDetails from "./pages/dashboard/ShelfDetails";
import ShelfItemHistory from "./pages/dashboard/ShelfItemHistory";
import ShopCustomers from "./pages/dashboard/ShopCustomers";
import ShopPayments from "./pages/dashboard/ShopPayments";
import ShopDebtors from "./pages/dashboard/ShopDebtors";
import ShopAccountType from "./pages/dashboard/ShopAccountType";
import CustomerDetail from "./pages/dashboard/CustomerDetail";
import NewSale from "./pages/dashboard/NewSale";
import Billing from "./pages/dashboard/Billing";
import SaleDetail from "./pages/dashboard/SaleDetail";
import Items from "./pages/dashboard/Items";
import NewItem from "./pages/dashboard/NewItem";
import EditItem from "./pages/dashboard/EditItem";
import InventoryCategories from "./pages/dashboard/InventoryCategories";
import Profit from "./pages/dashboard/Profit";
import MostSoldItem from "./pages/dashboard/MostSoldItem";
import Suppliers from "./pages/dashboard/Suppliers";
import Purchases from "./pages/dashboard/Purchases";
import NewPurchase from "./pages/dashboard/NewPurchase";
import PurchaseDetail from "./pages/dashboard/PurchaseDetail";
import SupplierPayments from "./pages/dashboard/SupplierPayments";
import SupplierCreditors from "./pages/dashboard/SupplierCreditors";
import SupplierDetail from "./pages/dashboard/SupplierDetail";
import Production from "./pages/dashboard/Production";
import ExpenseCategories from "./pages/dashboard/ExpenseCategories";
import LoansDashboard from "./pages/dashboard/loans/LoansDashboard";
import OrderDetail from "./pages/dashboard/OrderDetail";
import VendorAnalytics from "./pages/dashboard/VendorAnalytics";

// Admin Dashboard (Legacy/Reference)
import AdminShops from "./pages/admin/AdminShops";
import AdminVendors from "./pages/admin/AdminVendors";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminPayments from "./pages/admin/AdminPayments";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <ErrorBoundary>
                <PageTransition>
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Index />} />
                    <Route path="/signin" element={<SignIn />} />
                    <Route path="/signup" element={<SignUp />} />
                    <Route path="/category/:slug" element={<Category />} />
                    <Route path="/product/:slug" element={<Product />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/shops" element={<Shops />} />
                    <Route path="/deals" element={<Deals />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/pricing" element={<Pricing />} />
                    <Route path="/help" element={<Help />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/shop/:shopId" element={<SubShop />} />
                    <Route path="/shop/:shopId/product/:slug" element={<SubShopProduct />} />
                    <Route path="/shop/:shopId/cart" element={<SubShopCart />} />
                    <Route path="/shop/:shopId/checkout" element={<SubShopCheckout />} />
                    <Route path="/my-orders" element={<MyOrders />} />
                    <Route path="/payment/verify/:reference" element={<PaymentVerify />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* Unified Dashboard Routes */}
                    <Route path="/dashboard" element={<DashboardLayout />}>
                      <Route index element={<Overview />} />
                      <Route path="products" element={<Products />} />
                      <Route path="categories" element={<Categories />} />
                      <Route path="shelves" element={<Shelves />} />
                      <Route path="shelves/:id" element={<ShelfDetails />} />
                      <Route path="shelves/items/:id/history" element={<ShelfItemHistory />} />
                      <Route path="items" element={<Items />} />
                      <Route path="items/new" element={<NewItem />} />
                      <Route path="items/edit/:id" element={<EditItem />} />
                      <Route path="inventory-categories" element={<InventoryCategories />} />
                      <Route path="profit" element={<Profit />} />
                      <Route path="most-sold-items" element={<MostSoldItem />} />
                      <Route path="orders" element={<Orders />} />
                      <Route path="orders/:id" element={<OrderDetail />} />
                      <Route path="expenses" element={<Expenses />} />
                      <Route path="reports" element={<Reports />} />
                      <Route path="settings" element={<Settings />} />
                      <Route path="vendors" element={<AdminVendors />} />
                      <Route path="shops" element={<AdminShops />} />
                      <Route path="users" element={<AdminUsers />} />
                      <Route path="analytics" element={<AdminAnalytics />} />
                      <Route path="subscriptions" element={<AdminPayments />} />
                      <Route path="shop-customers" element={<ShopCustomers />} />
                      <Route path="shop-payments" element={<ShopPayments />} />
                      <Route path="shop-debtors" element={<ShopDebtors />} />
                      <Route path="shop-account-type" element={<ShopAccountType />} />
                      <Route path="shop-customers/:id" element={<CustomerDetail />} />
                      <Route path="billing" element={<Billing />} />
                      <Route path="billing/:id" element={<SaleDetail />} />
                      <Route path="new-sale/:customerId" element={<NewSale />} />
                      <Route path="suppliers" element={<Suppliers />} />
                      <Route path="suppliers/:id" element={<SupplierDetail />} />
                      <Route path="new-purchase/:supplierId" element={<NewPurchase />} />
                      <Route path="purchases" element={<Purchases />} />
                      <Route path="purchases/:id" element={<PurchaseDetail />} />
                      <Route path="supplier-payments" element={<SupplierPayments />} />
                      <Route path="supplier-creditors" element={<SupplierCreditors />} />
                      <Route path="expense-categories" element={<ExpenseCategories />} />
                      <Route path="production" element={<Production />} />
                      <Route path="loans" element={<LoansDashboard />} />
                      <Route path="vendor-analytics" element={<VendorAnalytics />} />
                    </Route>

                    {/* Admin Specific Routes (Unified) */}
                    <Route path="/master-admin" element={<DashboardLayout />}>
                      <Route index element={<Overview />} />
                      <Route path="products" element={<Products />} />
                      <Route path="categories" element={<Categories />} />
                      <Route path="shops" element={<AdminShops />} />
                      <Route path="users" element={<AdminUsers />} />
                      <Route path="settings" element={<AdminSettings />} />
                    </Route>

                    {/* Redirects */}
                    <Route path="/admin/*" element={<Navigate to="/master-admin" replace />} />

                    {/* Catch-all */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </PageTransition>
              </ErrorBoundary>
              <WhatsAppButton />
            </BrowserRouter>
          </TooltipProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
