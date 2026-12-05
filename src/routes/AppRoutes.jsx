import { Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Home from "../pages/Home/Home.jsx";
import Cart from "../pages/Cart/Cart.jsx";
import Product from "../pages/Product/Product.jsx";
import Shop from "../pages/Shop/Shop.jsx";
import Wishlist from "../pages/Wishlist/Wishlist.jsx";
import Login from "../pages/Login/Login.jsx";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword.jsx";
import ResetPassword from "../pages/ResetPassword/ResetPassword.jsx";
import Signup from "../pages/Signup/Signup.jsx";
import Checkout from "../pages/Checkout/Checkout.jsx";
import Orders from "../pages/Orders/Orders.jsx";
import Profile from "../pages/Profile/Profile.jsx";
import Admin from "../pages/Admin/Admin.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import NotFound from "../pages/NotFound/NotFound.jsx";
import Compare from "../pages/Compare/Compare.jsx";
import About from "../pages/About/About.jsx";
import Contact from "../pages/Contact/Contact.jsx";
import FAQ from "../pages/FAQ/FAQ.jsx";
import Policy from "../pages/Policy/Policy.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/privacy" element={<Policy slug="privacy" />} />
        <Route path="/terms" element={<Policy slug="terms" />} />
        <Route path="/shipping" element={<Policy slug="shipping" />} />
        <Route path="/returns" element={<Policy slug="returns" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
