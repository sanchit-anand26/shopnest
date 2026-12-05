import { useState } from "react";
import { Link } from "react-router-dom";
import { FiMenu, FiX, FiShoppingCart, FiHeart, FiUser, FiMoon, FiSun } from "react-icons/fi";
import { useCart } from "../../context/CartContext.jsx";
import { useWishlist } from "../../context/WishlistContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const { ids } = useWishlist();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const close = () => setOpen(false);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex items-center justify-center rounded-lg p-2 text-xl text-slate-700 hover:bg-slate-100 hover:text-indigo-600"
      >
        {open ? <FiX /> : <FiMenu />}
      </button>

      {open && (
        <div className="fixed inset-x-0 top-[57px] z-40 border-b border-slate-200 bg-white px-4 py-4 shadow-lg">
          <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
            <Link to="/" onClick={close} className="rounded px-2 py-1.5 hover:bg-slate-50 hover:text-indigo-600">
              Home
            </Link>
            <Link to="/shop" onClick={close} className="rounded px-2 py-1.5 hover:bg-slate-50 hover:text-indigo-600">
              Shop
            </Link>
            <Link to="/wishlist" onClick={close} className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-slate-50 hover:text-indigo-600">
              <span className="flex items-center gap-2">
                <FiHeart /> Wishlist
              </span>
              {ids.length > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
                  {ids.length}
                </span>
              )}
            </Link>
            <Link to="/cart" onClick={close} className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-slate-50 hover:text-indigo-600">
              <span className="flex items-center gap-2">
                <FiShoppingCart /> Cart
              </span>
              {count > 0 && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
            <Link
              to={user ? "/profile" : "/login"}
              onClick={close}
              className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-slate-50 hover:text-indigo-600"
            >
              <FiUser /> {user ? user.name || "Profile" : "Log in"}
            </Link>
            <button
              type="button"
              onClick={() => {
                toggleTheme();
              }}
              className="flex items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-slate-50 hover:text-indigo-600"
            >
              {theme === "dark" ? <FiSun /> : <FiMoon />}
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
