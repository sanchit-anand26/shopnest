import { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Home from "../pages/Home/Home.jsx";
import Cart from "../pages/Cart/Cart.jsx";
import Product from "../pages/Product/Product.jsx";
import Shop from "../pages/Shop/Shop.jsx";
import Wishlist from "../pages/Wishlist/Wishlist.jsx";
import Login from "../pages/Login/Login.jsx";
import Signup from "../pages/Signup/Signup.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import NotFound from "../pages/NotFound/NotFound.jsx";

// Rarely visited or heavy pages load on demand, so the first page view downloads less code.
const ForgotPassword = lazy(() => import("../pages/ForgotPassword/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("../pages/ResetPassword/ResetPassword.jsx"));
const Checkout = lazy(() => import("../pages/Checkout/Checkout.jsx"));
const Orders = lazy(() => import("../pages/Orders/Orders.jsx"));
const Profile = lazy(() => import("../pages/Profile/Profile.jsx"));
const Admin = lazy(() => import("../pages/Admin/Admin.jsx"));
const Compare = lazy(() => import("../pages/Compare/Compare.jsx"));
const About = lazy(() => import("../pages/About/About.jsx"));
const Contact = lazy(() => import("../pages/Contact/Contact.jsx"));
const FAQ = lazy(() => import("../pages/FAQ/FAQ.jsx"));
const Policy = lazy(() => import("../pages/Policy/Policy.jsx"));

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
