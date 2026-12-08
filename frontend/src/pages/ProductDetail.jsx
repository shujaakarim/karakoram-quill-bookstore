import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingBag, BookOpen, CheckCircle2, XCircle } from "lucide-react";
import { productsApi, resolveImageUrl } from "../api/client";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { PageSpinner } from "../components/LoadingState";
import EmptyState from "../components/EmptyState";

export default function ProductDetail() {
  const { id } = useParams();
  const { addItem, openCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    setError("");
    productsApi
      .get(id)
      .then((data) => {
        setProduct(data);
        setQty(1);
      })
      .catch((err) => {
        setError(err.message || "Book not found.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageSpinner label="Loading book details..." />;

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Book not found"
          description={error || "The requested book could not be found."}
          actionLabel="Back to Catalogue"
          onAction={() => window.history.back()}
        />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product.id, qty);
    showToast(`Added ${qty} × "${product.title}" to cart`, "success");
    openCart();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#D97706]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Karakoram &amp; Quill
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-12 md:p-10">
        <div className="md:col-span-5">
          <div className="aspect-[3/4] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <img
              src={resolveImageUrl(product.image_url)}
              alt={product.title}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/placeholder-book.svg";
              }}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col md:col-span-7">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
            {product.category?.name || "Uncategorized"}
          </span>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1E293B]">
            {product.title}
          </h1>
          <p className="mt-1 text-base text-slate-600">
            by <span className="font-medium text-[#1E293B]">{product.author_or_brand}</span>
          </p>

          <div className="mt-5 flex items-center gap-4">
            <span className="text-3xl font-bold text-[#1E293B]">
              ${Number(product.price).toFixed(2)}
            </span>
            {outOfStock ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 border border-red-200">
                <XCircle className="h-3.5 w-3.5" />
                Out of Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                In Stock ({product.stock} available)
              </span>
            )}
          </div>

          <p className="mt-6 leading-relaxed text-slate-700">
            {product.description}
          </p>

          {/* Bibliographic Metadata */}
          {(product.isbn || product.publisher || product.publication_year || product.pages) && (
            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-[#FAF8F5] p-4 text-sm sm:grid-cols-4">
              {product.isbn && (
                <div>
                  <dt className="text-xs text-slate-500">ISBN</dt>
                  <dd className="font-medium text-[#1E293B]">{product.isbn}</dd>
                </div>
              )}
              {product.publisher && (
                <div>
                  <dt className="text-xs text-slate-500">Publisher</dt>
                  <dd className="font-medium text-[#1E293B]">{product.publisher}</dd>
                </div>
              )}
              {product.publication_year && (
                <div>
                  <dt className="text-xs text-slate-500">Year</dt>
                  <dd className="font-medium text-[#1E293B]">{product.publication_year}</dd>
                </div>
              )}
              {product.pages && (
                <div>
                  <dt className="text-xs text-slate-500">Pages</dt>
                  <dd className="font-medium text-[#1E293B]">{product.pages}</dd>
                </div>
              )}
            </dl>
          )}

          {/* Add to Cart Controls */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {!outOfStock && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <span>Qty:</span>
                <input
                  type="number"
                  min={1}
                  max={product.stock}
                  value={qty}
                  onChange={(e) =>
                    setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))
                  }
                  className="w-20 rounded-md border border-slate-300 px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:outline-none"
                />
              </label>
            )}
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#1E293B] px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors sm:flex-none"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? "Currently Unavailable" : "Add to Reading Bag"}
            </button>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <BookOpen className="h-4 w-4 text-[#D97706]" />
            <span>Curated by Karakoram &amp; Quill</span>
          </div>
        </div>
      </div>
    </div>
  );
}
