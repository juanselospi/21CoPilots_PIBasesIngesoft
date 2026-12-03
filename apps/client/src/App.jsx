import { BrowserRouter, Navigate, Routes, Route } from 'react-router'
import SessionProvider from './context/SessionProvider.jsx'
import CartProvider from './context/CartProvider.jsx'
import StoreLayout from './components/store-layout/StoreLayout.jsx'
import AdminRoute from './components/admin-route/AdminRoute.jsx'
import AuditorRoute from './components/auditor-route/AuditorRoute.jsx'
import SessionRoute from './components/session-route/SessionRoute.jsx'
import ClientRoute from './components/client-route/ClientRoute.jsx'
import AccessLayout from './components/access-layout/AccessLayout.jsx'
import Home from './pages/home/Home.jsx'
import Catalog from './pages/catalog/Catalog.jsx'
import ProductDetail from './pages/product-detail/ProductDetail.jsx'
import Cart from './pages/cart/Cart.jsx'
import Checkout from './pages/checkout/Checkout.jsx'
import OrderConfirmation from './pages/checkout/OrderConfirmation.jsx'
import Invoice from './pages/invoice/Invoice.jsx'
import MyOrders from './pages/my-orders/MyOrders.jsx'
import MyOrderDetail from './pages/my-orders/MyOrderDetail.jsx'
import MyAccount from './pages/my-account/MyAccount.jsx'
import Products from './pages/products/Products.jsx'
import Families from './pages/families/Families.jsx'
import Merchandise from './pages/merchandise/Merchandise.jsx'
import Orders from './pages/orders/Orders.jsx'
import Sales from './pages/sales/Sales.jsx'
import OrderDetail from './pages/orders/OrderDetail.jsx'
import Settings from './pages/settings/Settings.jsx'
import Reports from './pages/reports/Reports.jsx'
import AuditorLog from './pages/audit/AuditorLog.jsx'
import Access from './pages/access/Access.jsx'
import ForgotPassword from './pages/access/ForgotPassword.jsx'
import Contact from './pages/contact/Contact.jsx'
import ResetPassword from './pages/access/ResetPassword.jsx'
import { AUDITOR_PATH } from './routes.js'

function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <CartProvider>
          <Routes>
            <Route element={<StoreLayout />}>
              <Route index element={<Home />} />
              <Route path='catalogo' element={<Catalog />} />
              <Route path='catalogo/:category' element={<Catalog />} />
              <Route path='producto/:sku' element={<ProductDetail />} />
              <Route path='carrito' element={<Cart />} />
              <Route path='finalizar-compra' element={<Checkout />} />
              <Route path='finalizar-compra/confirmacion' element={<OrderConfirmation />} />
              <Route path='contacto' element={<Contact />} />
              <Route element={<ClientRoute />}>
                <Route path='mis-pedidos' element={<MyOrders />} />
                <Route path='mis-pedidos/:numCarrito' element={<MyOrderDetail />} />
              </Route>
              <Route element={<SessionRoute />}>
                <Route path='mi-cuenta' element={<MyAccount />} />
                <Route path='pedidos/:numCarrito/factura' element={<Invoice />} />
              </Route>
            </Route>
            <Route element={<AccessLayout />}>
              <Route path='/acceso' element={<Access />} />
              <Route path='/recuperar-contrasena' element={<ForgotPassword />} />
              <Route path='/restablecer' element={<ResetPassword />} />
            </Route>
            <Route path='/admin' element={<AdminRoute />}>
              <Route path='productos' element={<Products />} />
              <Route path='familias' element={<Families />} />
              <Route path='mercancia' element={<Merchandise />} />
              <Route path='ventas' element={<Sales />} />
              <Route path='pedidos' element={<Orders />} />
              <Route path='pedidos/:correo/:numCarrito' element={<OrderDetail />} />
              <Route path='reportes' element={<Reports />} />
              <Route path='configuracion' element={<Settings />} />
            </Route>
            {/* El auditor solo consulta: la bitácora y los reportes, con sus filtros y su exportación */}
            <Route path={AUDITOR_PATH} element={<AuditorRoute />}>
              <Route index element={<Navigate to='bitacora' replace />} />
              <Route path='bitacora' element={<AuditorLog />} />
              <Route path='reportes' element={<Reports />} />
            </Route>
          </Routes>
        </CartProvider>
      </SessionProvider>
    </BrowserRouter>
  )
}

export default App
