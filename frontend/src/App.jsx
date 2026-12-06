import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import RequireAuth from './components/auth/RequireAuth'
import BrandLoader from './components/brand/BrandLoader'

// Inner pages are code-split so the homepage loads as fast as possible.
const Shop = lazy(() => import('./pages/Shop'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Collections = lazy(() => import('./pages/Collections'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const Bag = lazy(() => import('./pages/Bag'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Account = lazy(() => import('./pages/Account'))
const OrderDetail = lazy(() => import('./pages/OrderDetail'))
const MyOrders = lazy(() => import('./pages/MyOrders'))
const Profile = lazy(() => import('./pages/Profile'))
const Addresses = lazy(() => import('./pages/Addresses'))
const Checkout = lazy(() => import('./pages/Checkout'))
const SearchResults = lazy(() => import('./pages/SearchResults'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Welcome = lazy(() => import('./pages/Welcome'))

// Customer authentication (standalone layouts)
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/PasswordReset').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazy(() => import('./pages/auth/PasswordReset').then((m) => ({ default: m.ResetPassword })))

// Admin portal — separate layout, code-split away from the storefront
const AdminRoute = lazy(() => import('./components/admin/AdminRoute'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminProducts = lazy(() => import('./pages/admin/Products'))
const AdminProductEditor = lazy(() => import('./pages/admin/ProductEditor'))
const AdminInventory = lazy(() => import('./pages/admin/Inventory'))
const AdminCategories = lazy(() => import('./pages/admin/Categories'))
const AdminOrders = lazy(() => import('./pages/admin/Orders'))
const AdminOrderDetail = lazy(() => import('./pages/admin/AdminOrderDetail'))
const AdminCustomers = lazy(() => import('./pages/admin/Customers'))
const AdminCustomerDetail = lazy(() => import('./pages/admin/Customers').then((m) => ({ default: m.CustomerDetail })))
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'))

export default function App() {
  return (
    <Suspense fallback={<BrandLoader fullScreen />}>
      <Routes>
        {/* Branded entry & authentication */}
        <Route path="welcome" element={<Welcome />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password/:token" element={<ResetPassword />} />

        {/* Admin portal */}
        <Route path="admin/login" element={<AdminLogin />} />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductEditor />} />
          <Route path="products/:id" element={<AdminProductEditor />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="customers/:id" element={<AdminCustomerDetail />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>

        {/* Storefront — members only: guests are sent to the welcome screen */}
        <Route element={<Layout />}>
          {/* Legal & help pages stay public (linked from registration) */}
          <Route path="pages/:slug" element={<InfoPage />} />
          <Route element={<RequireAuth />}>
            <Route index element={<Home />} />
            <Route path="shop/:category" element={<Shop />} />
            <Route path="product/:slug" element={<ProductDetail />} />
            <Route path="search" element={<SearchResults />} />
            <Route path="collections" element={<Collections />} />
            <Route path="bag" element={<Bag />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="account" element={<Account />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="account/orders" element={<MyOrders />} />
            <Route path="account/orders/:id" element={<OrderDetail />} />
            <Route path="account/profile" element={<Profile />} />
            <Route path="account/addresses" element={<Addresses />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
