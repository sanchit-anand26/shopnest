import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import { useProducts } from "../../context/ProductContext.jsx";
import { useAddresses } from "../../context/AddressContext.jsx";
import Stepper from "../../components/Stepper/Stepper.jsx";
import AddressForm from "../../components/AddressForm/AddressForm.jsx";
import { codBlockReason, deliveryFee, estimateRange, optionsForZone } from "../../utils/delivery.js";
import { checkPincode } from "../../utils/pincode.js";
import { apiEnabled } from "../../api/client.js";
import { stockOf } from "../../utils/stock.js";
import { formatPrice } from "../../utils/format.js";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";

const steps = ["Address", "Delivery", "Payment", "Review"];
const payments = ["Cash on Delivery", "UPI", "Card"];

export default function Checkout() {
  useDocumentTitle("Checkout");
  const { items, coupon, subtotal, discount, shipping, clearCart } = useCart();
  const { user } = useAuth();
  const { placeOrder, pay } = useOrders();
  const { products, reduceStock } = useProducts();
  const { addresses, addAddress } = useAddresses();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [addressId, setAddressId] = useState(null);
  const [addingNew, setAddingNew] = useState(false);
  const [deliveryId, setDeliveryId] = useState("standard");
  const [payment, setPayment] = useState("Cash on Delivery");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-slate-500">Nothing to check out.</p>
        <Link to="/shop" className="text-indigo-600 hover:underline">Go shopping</Link>
      </div>
    );
  }

  const selected =
    addresses.find((a) => a.id === addressId) ?? addresses.find((a) => a.isDefault) ?? addresses[0];
  const showForm = addresses.length === 0 || addingNew;
  const area = selected ? checkPincode(selected.pin) : null;
  const options = optionsForZone(area?.zone);
  // Fall back to standard if the chosen option is not available in this zone.
  const option = options.find((o) => o.id === deliveryId && o.available) ?? options[0];
  const charge = deliveryFee(option, shipping);
  const grand = subtotal - discount + charge;
  const codReason = codBlockReason(area, grand);
  const method = payment === "Cash on Delivery" && codReason ? "UPI" : payment;

  const next = () => {
    if (step === 0 && !selected) return setError("Please add or select a delivery address.");
    if (step === 0 && area && !area.serviceable) return setError(area.error || "Please choose another address.");
    setError("");
    setStep((s) => s + 1);
  };
  const back = () => {
    setError("");
    setStep((s) => s - 1);
  };

  const onNewAddress = (data) => {
    const saved = addAddress(data);
    setAddressId(saved.id);
    setAddingNew(false);
    setError("");
  };

  const place = async () => {
    const short = items.find((i) => {
      const p = products.find((x) => x.id === i.id);
      return p && i.qty > stockOf(p);
    });
    if (short) return setError(`Not enough stock for ${short.name}. Please update your cart.`);

    const { name, phone, line, city, pin } = selected;
    if (area && !area.serviceable) return setError(area.error);
    setPlacing(true);
    try {
      const order = await placeOrder({
        userEmail: user.email,
        items,
        total: grand,
        coupon: coupon?.code,
        discount,
        address: { name, phone, line, city, pin },
        payment: method,
        delivery: { id: option.id, label: option.label, fee: charge, estimate: estimateRange(option), zone: area?.zone, minDays: option.minDays, maxDays: option.maxDays },
      });
      reduceStock(items);
      clearCart();
      // With the server and a gateway, online orders are saved as unpaid: open the payment window now.
      let payNote;
      if (apiEnabled && order.paymentStatus === "Pending") {
        const r = await pay(order);
        if (!r.ok) payNote = r.cancelled ? "Payment not completed. Your order is held for 30 minutes: use Pay now below to finish." : `Payment problem: ${r.error} Use Pay now below to retry.`;
      }
      navigate("/orders", { state: { placed: order.id, payNote } });
    } catch (e) {
      // e.g. the server says an item just sold out
      setError(e.message);
      setPlacing(false);
    }
  };

  const card = "rounded-2xl border border-slate-200 bg-white p-6";
  const choice = (on) =>
    `mb-2 flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${on ? "border-indigo-500 bg-indigo-50 dark:bg-slate-800" : "border-slate-200"}`;

  return (
    <div>
      <Stepper steps={steps} current={step} />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {step === 0 && (
            <section className={card}>
              <h2 className="mb-4 text-lg font-bold">Delivery address</h2>
              {!showForm && (
                <>
                  {addresses.map((a) => (
                    <label key={a.id} className={choice(selected?.id === a.id)}>
                      <input type="radio" name="address" checked={selected?.id === a.id} onChange={() => setAddressId(a.id)} className="mt-1 accent-indigo-600" />
                      <span className="text-sm">
                        <b>{a.name}</b>{a.isDefault && <span className="ml-2 text-xs text-indigo-600">Default</span>}
                        <br />{a.line}, {a.city} - {a.pin}
                        <br />Phone: {a.phone}
                      </span>
                    </label>
                  ))}
                  <button onClick={() => setAddingNew(true)} className="mt-1 text-sm font-medium text-indigo-600 hover:underline">
                    + Add a new address
                  </button>
                </>
              )}
              {showForm && (
                <AddressForm
                  initial={{ name: user?.name || "" }}
                  onSubmit={onNewAddress}
                  onCancel={addresses.length > 0 ? () => setAddingNew(false) : undefined}
                  submitLabel="Save and use this address"
                />
              )}
            </section>
          )}

          {step === 1 && (
            <section className={card}>
              <h2 className="mb-4 text-lg font-bold">Delivery method</h2>
              {area?.label && <p className="mb-3 text-xs text-slate-500">Delivering to {selected.pin} ({area.label})</p>}
              {options.map((o) => (
                <label key={o.id} className={`${choice(option.id === o.id)} ${o.available ? "" : "cursor-not-allowed opacity-50"}`}>
                  <input type="radio" name="delivery" disabled={!o.available} checked={option.id === o.id} onChange={() => setDeliveryId(o.id)} className="mt-1 accent-indigo-600" />
                  <span className="flex-1 text-sm">
                    <b>{o.label}</b> · <span className="text-slate-500">{o.note}</span>
                    <br />{o.available ? <>Arrives {estimateRange(o)}</> : o.reason}
                  </span>
                  <span className="text-sm font-semibold">
                    {deliveryFee(o, shipping) ? formatPrice(deliveryFee(o, shipping)) : "Free"}
                  </span>
                </label>
              ))}
            </section>
          )}

          {step === 2 && (
            <section className={card}>
              <h2 className="mb-4 text-lg font-bold">Payment method</h2>
              {payments.map((m) => {
                const blocked = m === "Cash on Delivery" && codReason;
                return (
                  <label key={m} className={`${choice(method === m)} ${blocked ? "cursor-not-allowed opacity-50" : ""}`}>
                    <input type="radio" name="pay" disabled={!!blocked} checked={method === m} onChange={() => setPayment(m)} className="mt-0.5 accent-indigo-600" />
                    <span className="text-sm">{m}{blocked && <span className="ml-2 text-xs text-amber-600">{codReason}</span>}</span>
                  </label>
                );
              })}
              <p className="text-xs text-slate-400">{apiEnabled ? "UPI and Card open a secure payment window after you place the order (when the store has a payment gateway enabled)." : "Demo store. No real payment is processed."}</p>
            </section>
          )}

          {step === 3 && (
            <section className={`${card} space-y-4 text-sm`}>
              <h2 className="text-lg font-bold">Review your order</h2>
              <div>
                <p className="font-semibold">Deliver to <button onClick={() => setStep(0)} className="ml-2 text-xs font-medium text-indigo-600 hover:underline">Change</button></p>
                <p className="text-slate-600">{selected.name}, {selected.line}, {selected.city} - {selected.pin} · {selected.phone}</p>
              </div>
              <div>
                <p className="font-semibold">Delivery <button onClick={() => setStep(1)} className="ml-2 text-xs font-medium text-indigo-600 hover:underline">Change</button></p>
                <p className="text-slate-600">{option.label}, arrives {estimateRange(option)}</p>
              </div>
              <div>
                <p className="font-semibold">Payment <button onClick={() => setStep(2)} className="ml-2 text-xs font-medium text-indigo-600 hover:underline">Change</button></p>
                <p className="text-slate-600">{method}</p>
              </div>
            </section>
          )}

          {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}

          {!(step === 0 && showForm) && (
            <div className="mt-4 flex gap-3">
              {step > 0 && (
                <button onClick={back} className="rounded-xl border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-50">Back</button>
              )}
              {step < 3 ? (
                <button onClick={next} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700">Continue</button>
              ) : (
                <button onClick={place} disabled={placing} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {placing ? "Placing order..." : `Place order · ${formatPrice(grand)}`}
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold">Your order</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-2">
                <span>{i.emoji} {i.name} × {i.qty}</span>
                <span>{formatPrice(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          {discount > 0 && (
            <div className="mt-4 flex justify-between text-sm text-emerald-600"><span>Discount ({coupon.code})</span><span>-{formatPrice(discount)}</span></div>
          )}
          <div className="mt-4 flex justify-between text-sm"><span>Delivery</span><span>{charge ? formatPrice(charge) : "Free"}</span></div>
          <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold"><span>Total</span><span>{formatPrice(grand)}</span></div>
        </aside>
      </div>
    </div>
  );
}
