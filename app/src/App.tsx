import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'

// Carga diferida: cada pantalla se descarga solo cuando se visita (mejor rendimiento en móviles).
const Catalog = lazy(() => import('./pages/Catalog'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const BuildPc = lazy(() => import('./pages/BuildPc'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Advisor = lazy(() => import('./pages/Advisor'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Wishlist = lazy(() => import('./pages/Lists').then((m) => ({ default: m.Wishlist })))
const Compare = lazy(() => import('./pages/Lists').then((m) => ({ default: m.Compare })))
const NotFound = lazy(() => import('./pages/NotFound'))

// Panel de administración: un paquete aparte que los clientes nunca descargan
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AdminLogin = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLogin })))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminProducts = lazy(() => import('./pages/admin/Products'))
const AdminProductForm = lazy(() => import('./pages/admin/ProductForm'))
const AdminSheetSync = lazy(() => import('./pages/admin/SheetSync'))
const AdminTechSheets = lazy(() => import('./pages/admin/TechSheets'))
const AdminPricing = lazy(() => import('./pages/admin/Pricing'))
const AdminOrders = lazy(() => import('./pages/admin/Orders'))
const AdminReviews = lazy(() => import('./pages/admin/Reviews').then((m) => ({ default: m.Reviews })))
const AdminSettings = lazy(() => import('./pages/admin/Settings'))
const AdminQuotes = lazy(() => import('./pages/admin/Quotes'))
const AdminPcPrices = lazy(() => import('./pages/admin/PcPrices'))
const AdminAppSellers = lazy(() => import('./pages/admin/AppSellers'))
const AdminTechi = lazy(() => import('./pages/admin/Techi'))
const AdminSubscribers = lazy(() => import('./pages/admin/Reviews').then((m) => ({ default: m.Subscribers })))

const page = (el: ReactNode) => <Suspense fallback={<div className="min-h-[60vh]" />}>{el}</Suspense>

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/catalogo', element: page(<Catalog />) },
      { path: '/catalogo/:category', element: page(<Catalog />) },
      { path: '/producto/:slug', element: page(<ProductPage />) },
      { path: '/arma-tu-pc', element: page(<BuildPc />) },
      { path: '/checkout', element: page(<Checkout />) },
      { path: '/asesor', element: page(<Advisor />) },
      { path: '/pedido', element: page(<TrackOrder />) },
      { path: '/favoritos', element: page(<Wishlist />) },
      { path: '/comparar', element: page(<Compare />) },
      { path: '*', element: page(<NotFound />) },
    ],
  },
  { path: '/admin/login', element: page(<AdminLogin />) },
  {
    path: '/admin',
    element: page(<AdminLayout />),
    children: [
      { index: true, element: page(<Dashboard />) },
      { path: 'pedidos', element: page(<AdminOrders />) },
      { path: 'cotizaciones', element: page(<AdminQuotes />) },
      { path: 'precios-pc', element: page(<AdminPcPrices />) },
      { path: 'app', element: page(<AdminAppSellers />) },
      { path: 'productos', element: page(<AdminProducts />) },
      { path: 'productos/hoja', element: page(<AdminSheetSync />) },
      { path: 'productos/:id', element: page(<AdminProductForm />) },
      { path: 'precios', element: page(<AdminPricing />) },
      { path: 'fichas', element: page(<AdminTechSheets />) },
      { path: 'resenas', element: page(<AdminReviews />) },
      { path: 'suscriptores', element: page(<AdminSubscribers />) },
      { path: 'configuracion', element: page(<AdminSettings />) },
      { path: 'techi', element: page(<AdminTechi />) },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
