import { X, Plus, Minus, Trash2, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { resolveImageUrl } from "../api/client";

export default function CartDrawer() {
  const {
    hydratedItems,
    hydrating,
    subtotal,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#D97706]" />
            <h2 className="font-serif text-lg font-bold text-[#1E293B]">
              Your Reading Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {hydrating && hydratedItems.length === 0 ? (
            <p className="text-sm text-slate-500">Loading your cart...</p>
          ) : hydratedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-slate-300" />
              <p className="font-medium text-slate-700">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-500">
                Explore our curated collection to add books.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {hydratedItems.map((entry) => {
                if (entry.missing || !entry.product) {
                  return (
                    <li
                      key={entry.productId}
                      className="flex items-center justify-between py-4 text-sm"
                    >
                      <span className="text-red-600">
                        This book is no longer available.
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(entry.productId)}
                        className="text-xs font-medium text-slate-600 underline"
                      >
                        Remove
                      </button>
                    </li>
                  );
                }

                const { product, quantity, unavailable } = entry;
                return (
                  <li key={product.id} className="flex gap-4 py-4">
                    <img
                      src={resolveImageUrl(product.image_url)}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder-book.svg";
                      }}
                      className="h-20 w-14 shrink-0 rounded object-cover border border-slate-200"
                    />
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${product.id}`}
                          onClick={closeCart}
                          className="font-serif text-sm font-semibold text-[#1E293B] hover:text-[#D97706]"
                        >
                          {product.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(product.id)}
                          className="text-slate-400 hover:text-red-600"
                          aria-label={`Remove ${product.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">
                        ${Number(product.price).toFixed(2)} each
                      </p>
                      {unavailable ? (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          Currently out of stock
                        </p>
                      ) : (
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="inline-flex items-center rounded border border-slate-300">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity - 1)}
                              className="p-1 text-slate-600 hover:bg-slate-100"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-medium">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              disabled={quantity >= product.stock}
                              onClick={() => updateQuantity(product.id, quantity + 1)}
                              className="p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-[#1E293B]">
                            ${(Number(product.price) * quantity).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {hydratedItems.length > 0 && (
          <div className="border-t border-slate-200 bg-[#FAF8F5] p-5">
            <div className="flex items-center justify-between text-base font-bold text-[#1E293B]">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Prices and stock are verified live from our catalogue.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={clearCart}
                className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={closeCart}
                className="flex-1 rounded-md bg-[#1E293B] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
