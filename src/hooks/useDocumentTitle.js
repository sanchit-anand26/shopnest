import { useEffect } from "react";

const BASE = "ShopNest";

// Sets the browser tab title, e.g. "Cart · ShopNest". Helps tabs, history and screen readers.
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : BASE;
  }, [title]);
}
