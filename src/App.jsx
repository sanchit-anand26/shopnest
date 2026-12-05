import { ProductProvider } from "./context/ProductContext.jsx";
import { CouponProvider } from "./context/CouponContext.jsx";
import { SavedProvider } from "./context/SavedContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { WishlistProvider } from "./context/WishlistContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { OrderProvider } from "./context/OrderContext.jsx";
import { ReviewProvider } from "./context/ReviewContext.jsx";
import { AddressProvider } from "./context/AddressContext.jsx";
import { CompareProvider } from "./context/CompareContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";

export default function App() {
  return (
    <ThemeProvider>
    <ToastProvider>
      <AuthProvider>
        <ProductProvider>
          <CouponProvider>
          <SavedProvider>
          <CartProvider>
            <WishlistProvider>
              <OrderProvider>
                <AddressProvider>
                  <ReviewProvider>
                    <CompareProvider>
                      <AppRoutes />
                    </CompareProvider>
                  </ReviewProvider>
                </AddressProvider>
              </OrderProvider>
            </WishlistProvider>
          </CartProvider>
          </SavedProvider>
          </CouponProvider>
        </ProductProvider>
      </AuthProvider>
    </ToastProvider>
    </ThemeProvider>
  );
}
