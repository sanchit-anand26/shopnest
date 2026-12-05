import { useSaved } from "../../context/SavedContext.jsx";
import { useCart } from "../../context/CartContext.jsx";

export default function SavedForLater() {
  const { saved, removeSaved } = useSaved();
  const { addToCart } = useCart();

  if (!saved || saved.length === 0) return null;

  const handleMoveToCart = (item) => {
    addToCart(item, 1);
    removeSaved(item.id);
  };

  return (
    <section className="saved-for-later">
      <h3>Saved for Later ({saved.length})</h3>
      <div className="saved-for-later__list">
        {saved.map((item) => (
          <div key={item.id} className="saved-for-later__item">
            {item.image && <img src={item.image} alt={item.name || item.title} />}
            <div>
              <p>{item.name || item.title}</p>
              <p>₹{item.price}</p>
            </div>
            <div>
              <button type="button" onClick={() => handleMoveToCart(item)}>
                Move to Cart
              </button>
              <button type="button" onClick={() => removeSaved(item.id)}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
