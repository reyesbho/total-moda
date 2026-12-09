import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AdminRoute } from '@/components/custom/AdminRoute'
import { NotAuthenticatedRoute } from '@/components/custom/NotAuthenticatedRoute'
import { RequireRole } from '@/components/custom/RequireRole'

const ShopLayout = lazy(() => import('@/shop/layouts/ShopLayout'))
const AuthLayout = lazy(() => import('@/auth/layouts/AuthLayout'))
const AdminLayout = lazy(() => import('@/admin/layouts/AdminLayout'))

const LoginPage = lazy(() => import('@/auth/pages/LoginPage'))
const HomePage = lazy(() => import('@/shop/pages/HomePage'))
const ProductsPage = lazy(() => import('@/shop/pages/ProductsPage'))
const ProductDetailPage = lazy(() => import('@/shop/pages/ProductDetailPage'))
const DashboardPage = lazy(() => import('@/admin/pages/DashboardPage'))
const ProductsListPage = lazy(() => import('@/admin/pages/products/ProductsListPage'))
const ProductFormPage = lazy(() => import('@/admin/pages/products/ProductFormPage'))
const POSPage = lazy(() => import('@/admin/pages/sales/POSPage'))
const SalesListPage = lazy(() => import('@/admin/pages/sales/SalesListPage'))
const SaleDetailPage = lazy(() => import('@/admin/pages/sales/SaleDetailPage'))
const CategoriesPage = lazy(() => import('@/admin/pages/categories/CategoriesPage'))
const SubcategoriesPage = lazy(() => import('@/admin/pages/subcategories/SubcategoriesPage'))
const BrandsPage = lazy(() => import('@/admin/pages/brands/BrandsPage'))
const InventoryPage = lazy(() => import('@/admin/pages/inventory/InventoryPage'))
const DiscountsPage = lazy(() => import('@/admin/pages/discounts/DiscountsPage'))
const UsersPage = lazy(() => import('@/admin/pages/users/UsersPage'))
const ReportsPage = lazy(() => import('@/admin/pages/reports/ReportsPage'))
const CustomersListPage = lazy(() => import('@/admin/pages/customers/CustomersListPage'))
const CustomerDetailPage = lazy(() => import('@/admin/pages/customers/CustomerDetailPage'))

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <Suspense fallback={null}>
        <ShopLayout />
      </Suspense>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={null}>
            <HomePage />
          </Suspense>
        ),
      },
      {
        path: 'products',
        element: (
          <Suspense fallback={null}>
            <ProductsPage />
          </Suspense>
        ),
      },
      {
        path: 'products/:id',
        element: (
          <Suspense fallback={null}>
            <ProductDetailPage />
          </Suspense>
        ),
      },
    ],
  },
  {
    path: '/auth',
    element: (
      <NotAuthenticatedRoute>
        <Suspense fallback={null}>
          <AuthLayout />
        </Suspense>
      </NotAuthenticatedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="login" replace /> },
      {
        path: 'login',
        element: (
          <Suspense fallback={null}>
            <LoginPage />
          </Suspense>
        ),
      },
    ],
  },
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <Suspense fallback={null}>
          <AdminLayout />
        </Suspense>
      </AdminRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={null}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: 'sales/new',
        element: (
          <Suspense fallback={null}>
            <POSPage />
          </Suspense>
        ),
      },
      {
        path: 'sales/my',
        element: (
          <Suspense fallback={null}>
            <SalesListPage />
          </Suspense>
        ),
      },
      {
        path: 'sales/:id',
        element: (
          <Suspense fallback={null}>
            <SaleDetailPage />
          </Suspense>
        ),
      },
      {
        path: 'customers',
        element: (
          <Suspense fallback={null}>
            <CustomersListPage />
          </Suspense>
        ),
      },
      {
        path: 'customers/:id',
        element: (
          <Suspense fallback={null}>
            <CustomerDetailPage />
          </Suspense>
        ),
      },
      // Solo ADMIN: un cajero que escriba la URL ve "Acceso restringido" (el backend también lo rechaza)
      {
        element: <RequireRole roles={['ADMIN']} />,
        children: [
          {
            path: 'products',
            element: (
              <Suspense fallback={null}>
                <ProductsListPage />
              </Suspense>
            ),
          },
          {
            path: 'products/new',
            element: (
              <Suspense fallback={null}>
                <ProductFormPage />
              </Suspense>
            ),
          },
          {
            path: 'products/:id/edit',
            element: (
              <Suspense fallback={null}>
                <ProductFormPage />
              </Suspense>
            ),
          },
          {
            path: 'sales',
            element: (
              <Suspense fallback={null}>
                <SalesListPage />
              </Suspense>
            ),
          },
          {
            path: 'categories',
            element: (
              <Suspense fallback={null}>
                <CategoriesPage />
              </Suspense>
            ),
          },
          {
            path: 'subcategories',
            element: (
              <Suspense fallback={null}>
                <SubcategoriesPage />
              </Suspense>
            ),
          },
          {
            path: 'brands',
            element: (
              <Suspense fallback={null}>
                <BrandsPage />
              </Suspense>
            ),
          },
          {
            path: 'inventory',
            element: (
              <Suspense fallback={null}>
                <InventoryPage />
              </Suspense>
            ),
          },
          {
            path: 'discounts',
            element: (
              <Suspense fallback={null}>
                <DiscountsPage />
              </Suspense>
            ),
          },
          {
            path: 'users',
            element: (
              <Suspense fallback={null}>
                <UsersPage />
              </Suspense>
            ),
          },
          {
            path: 'reports',
            element: (
              <Suspense fallback={null}>
                <ReportsPage />
              </Suspense>
            ),
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
