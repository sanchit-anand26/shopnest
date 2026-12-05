import { createContext, useContext, useMemo } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { useAuth } from "./AuthContext.jsx";

const ReviewContext = createContext(null);

export function ReviewProvider({ children }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useLocalStorage("shopnest_reviews", []);

  // One review per user per product: saving again edits the existing one.
  const saveReview = ({ productId, rating, text }) => {
    if (!user) return;
    setReviews((prev) => {
      const mine = prev.find((r) => r.productId === productId && r.userEmail === user.email);
      if (mine) {
        return prev.map((r) =>
          r.id === mine.id ? { ...r, rating, text, name: user.name, date: new Date().toISOString() } : r
        );
      }
      const review = {
        id: String(Date.now()),
        productId,
        userEmail: user.email,
        name: user.name,
        rating,
        text,
        date: new Date().toISOString(),
      };
      return [review, ...prev];
    });
  };

  const removeReview = (id) => setReviews((prev) => prev.filter((r) => r.id !== id));

  const value = useMemo(() => ({ reviews, saveReview, removeReview }), [reviews, user]);
  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export const useReviews = () => useContext(ReviewContext);
