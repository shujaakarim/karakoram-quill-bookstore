import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { resolveImageUrl } from "../api/client";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

export default function ProductCard({ product, index = 0 }) {
  const { addItem, openCart } = useCart();
  const { showToast } = useToast();

  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock < 5;

  const handleAddToCart = () => {
    if (outOfStock) return;
    addItem(product.id, 1);
    showToast(`Added "${product.title}" to bag`, "success");
    openCart();
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 9) * 0.04 }}
      whileHover={{ y: -6 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:border-[#C8821E]/50 hover:shadow-xl"
    >
      {/* 2:3 Book Aspect + object-contain so 100% of every book cover is always visible */}
      <Link
        to={`/product/${product.id}`}
        className="relative flex aspect-[2/3] w-full items-center justify-center overflow-hidden bg-[#F4F1EA]"
      >
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/placeholder-book.svg";
          }}
          className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {outOfStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
            Out of Stock
          </span>
        ) : lowStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#C8821E] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
            Only {product.stock} left
          </span>
        ) : (
          <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
            In Stock
          </span>
        )}
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        <Link to={`/product/${product.id}`}>
          <h3 className="line-clamp-1 font-serif text-xs font-bold text-[#1E293B] transition-colors duration-200 group-hover:text-[#C8821E] sm:text-sm">
            {product.title}
          </h3>
        </Link>

        <div className="mt-1 flex items-center justify-between gap-1.5">
          <p className="truncate text-[11px] text-slate-500 sm:text-xs">
            {product.author_or_brand}
          </p>
          <span className="shrink-0 text-xs font-bold text-[#C8821E] sm:text-sm">
            ${Number(product.price).toFixed(2)}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-2.5 flex items-center gap-1.5 sm:mt-3.5 sm:gap-2">
          <Link
            to={`/product/${product.id}`}
            className="flex-1 rounded-lg border border-slate-200 bg-[#F1F5F9] py-1.5 text-center text-[11px] font-medium text-[#1E293B] transition-colors duration-200 hover:bg-slate-200 sm:py-2 sm:text-xs"
          >
            Quick View
          </Link>
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="flex-1 rounded-lg bg-[#1E293B] py-1.5 text-center text-[11px] font-medium text-white transition-all duration-200 hover:bg-slate-800 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 sm:py-2 sm:text-xs"
          >
            {outOfStock ? "Sold Out" : "Add to Bag"}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
