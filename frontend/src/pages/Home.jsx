import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  RotateCcw,
  AlertCircle,
  BookOpen,
  Compass,
  Briefcase,
  Sparkles,
  ArrowRight,
  Mountain,
} from "lucide-react";
import { motion } from "framer-motion";
import { categoriesApi, productsApi } from "../api/client";
import ProductCard from "../components/ProductCard";
import Pagination from "../components/Pagination";
import { ProductGridSkeleton } from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import { BookSwipeRibbon, HeroBookSpotlight } from "../components/BookSwipeShowcase";

const COLLECTION_CARDS = [
  {
    slug: "novels-fiction",
    title: "Novels & Fiction",
    subtitle: "Modern literary voices",
    icon: BookOpen,
    accent: "from-[#1E293B] to-[#334155]",
  },
  {
    slug: "business-strategy",
    title: "Business & Strategy",
    subtitle: "Leadership & wealth",
    icon: Briefcase,
    accent: "from-[#9A5B13] to-[#C8821E]",
  },
  {
    slug: "sci-fi-fantasy",
    title: "Sci-Fi & Fantasy",
    subtitle: "Worlds beyond horizons",
    icon: Sparkles,
    accent: "from-[#0F4C5C] to-[#1D6A7E]",
  },
  {
    slug: "classic-literature",
    title: "Classic Literature",
    subtitle: "Timeless masterpieces",
    icon: Compass,
    accent: "from-[#3F2E21] to-[#6B4F3B]",
  },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [showcaseBooks, setShowcaseBooks] = useState([]);
  const [productsData, setProductsData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: 10,
    total_pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & pagination state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const requestCounter = useRef(0);

  useEffect(() => {
    categoriesApi
      .list()
      .then(setCategories)
      .catch(() => {});

    productsApi
      .list({ page: 1, page_size: 10, sort_by: "newest" })
      .then((res) => setShowcaseBooks(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchProducts = useCallback(async () => {
    const currentRequestId = ++requestCounter.current;
    setLoading(true);
    setError("");

    try {
      const data = await productsApi.list({
        page,
        page_size: pageSize,
        category: selectedCategory || undefined,
        search: debouncedSearch || undefined,
        min_price: minPrice || undefined,
        max_price: maxPrice || undefined,
        in_stock: inStockOnly ? true : undefined,
        sort_by: sortBy,
      });
      if (currentRequestId === requestCounter.current) {
        setProductsData(data);
      }
    } catch (err) {
      if (currentRequestId === requestCounter.current) {
        setError(err.message || "Failed to load books.");
      }
    } finally {
      if (currentRequestId === requestCounter.current) {
        setLoading(false);
      }
    }
  }, [page, pageSize, selectedCategory, debouncedSearch, minPrice, maxPrice, inStockOnly, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCategoryChange = (slug) => {
    setSelectedCategory(slug);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSortBy("newest");
    setPage(1);
    setPageSize(10);
  };

  const scrollToLibrary = () => {
    document.getElementById("hunza-library")?.scrollIntoView({ behavior: "smooth" });
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    Boolean(selectedCategory) ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    inStockOnly ||
    sortBy !== "newest";

  return (
    <div className="bg-[#FAF8F5]">
      {/* SECTION 1: Editorial Hero + 3D Book Stage */}
      <section
        id="hero"
        className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(200,130,30,0.10),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(30,41,59,0.06),transparent_55%)]"
      >
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6"
            >
              <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/90 px-3.5 py-1 text-xs font-medium text-[#1E293B] shadow-xs backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C8821E] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C8821E]" />
                </span>
                Hunza Literary House &middot; Est. Karakoram
              </span>

              <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-[#1E293B] sm:text-5xl lg:text-[54px]">
                Literature from the{" "}
                <span className="italic text-[#C8821E]">High Peaks</span> &amp; Beyond.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                Hand-picked novels, timeless classics, and modern strategy—curated by Shujaat Karim.
              </p>

              {/* Clean Pill Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  scrollToLibrary();
                }}
                className="mt-7 flex max-w-md items-center rounded-full border border-slate-300/90 bg-white p-1.5 shadow-md focus-within:border-[#C8821E]"
              >
                <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  id="hero-book-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search books or authors..."
                  aria-label="Search books or authors"
                  className="w-full bg-transparent px-3 py-1.5 text-sm text-[#1E293B] placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full bg-[#1E293B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Browse
                </button>
              </form>

              {/* Editorial Quick Metrics */}
              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-slate-300/60 pt-5 text-xs text-slate-600">
                <div>
                  <span className="block font-serif text-xl font-bold text-[#1E293B]">
                    {productsData.total || 36}+
                  </span>
                  <span>Curated Books</span>
                </div>
                <div className="h-8 w-px bg-slate-300/70" />
                <div>
                  <span className="block font-serif text-xl font-bold text-[#C8821E]">
                    {categories.length || 7}
                  </span>
                  <span>Collections</span>
                </div>
                <div className="h-8 w-px bg-slate-300/70" />
                <div>
                  <span className="block font-serif text-xl font-bold text-[#1E293B]">
                    Hunza
                  </span>
                  <span>Literary House</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <HeroBookSpotlight books={showcaseBooks} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 2: New Collections (Clickable Showcase) */}
      <section id="collections" className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8821E]">
              Curated Editions
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#1E293B]">
              New Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              handleCategoryChange("");
              scrollToLibrary();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E293B] hover:text-[#C8821E]"
          >
            All Categories <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLLECTION_CARDS.map((col) => {
            const Icon = col.icon;
            return (
              <motion.button
                key={col.slug}
                type="button"
                whileHover={{ y: -4 }}
                onClick={() => {
                  handleCategoryChange(col.slug);
                  scrollToLibrary();
                }}
                className={`group flex items-center justify-between rounded-2xl bg-gradient-to-br ${col.accent} p-5 text-left text-white shadow-md transition-shadow hover:shadow-xl`}
              >
                <div>
                  <p className="font-serif text-base font-bold">{col.title}</p>
                  <p className="mt-0.5 text-xs text-white/80">{col.subtitle}</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm transition-transform group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: Gliding Shelf Ribbon */}
      <BookSwipeRibbon books={showcaseBooks} />

      {/* SECTION 4: The Hunza Library (Sticky/Hanged Sidebar + Scrollable Grid) */}
      <section id="hunza-library" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold text-[#1E293B]">
              The Hunza Library
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              handleResetFilters();
              setPageSize(20);
            }}
            className="text-sm font-medium text-[#1E293B] hover:text-[#C8821E] transition-colors"
          >
            View All ({productsData.total})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sticky ("Hanged") Glass Filter Sidebar */}
          <aside className="lg:col-span-3">
            <div className="rounded-2xl border border-white/90 bg-white/75 p-5 shadow-sm backdrop-blur-md lg:sticky lg:top-24">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                <h3 className="font-serif text-base font-bold text-[#1E293B]">
                  Refine Library
                </h3>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C8821E] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Categories
                </p>
                <div className="flex flex-wrap gap-1.5 lg:flex-col">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange("")}
                    className={`rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                      selectedCategory === ""
                        ? "bg-[#C8821E] text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    All Books
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={`rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                        selectedCategory === cat.slug
                          ? "bg-[#C8821E] text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="mt-5 border-t border-slate-200/80 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Price Range ($)
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={minPrice}
                    onChange={(e) => {
                      setMinPrice(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Min"
                    aria-label="Minimum price"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#C8821E] focus:outline-none"
                  />
                  <span className="text-slate-400">–</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={maxPrice}
                    onChange={(e) => {
                      setMaxPrice(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Max"
                    aria-label="Maximum price"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#C8821E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Stock & Sort */}
              <div className="mt-5 space-y-3 border-t border-slate-200/80 pt-4">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => {
                      setInStockOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-[#C8821E] focus:ring-[#C8821E]"
                  />
                  In Stock Only
                </label>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Sort books"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#1E293B] focus:border-[#C8821E] focus:outline-none"
                  >
                    <option value="newest">Newest Arrivals</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="title_asc">Title: A–Z</option>
                  </select>
                </div>
              </div>
            </div>
          </aside>

          {/* Scrollable Book Grid */}
          <div className="lg:col-span-9">
            {error ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                <AlertCircle className="mb-2 h-8 w-8 text-red-600" />
                <p className="font-medium text-red-800">{error}</p>
                <button
                  type="button"
                  onClick={fetchProducts}
                  className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Retry
                </button>
              </div>
            ) : loading ? (
              <ProductGridSkeleton count={pageSize} />
            ) : productsData.items.length === 0 ? (
              <EmptyState
                title="No books match your filters"
                description="Try clearing your search or adjusting the category and price range."
                actionLabel="Reset Filters"
                onAction={handleResetFilters}
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {productsData.items.map((product, idx) => (
                    <ProductCard key={product.id} product={product} index={idx} />
                  ))}
                </div>

                <Pagination
                  page={productsData.page}
                  pageSize={productsData.page_size}
                  total={productsData.total}
                  totalPages={productsData.total_pages}
                  onPageChange={(nextPage) => setPage(nextPage)}
                  onPageSizeChange={(nextSize) => {
                    setPageSize(nextSize);
                    setPage(1);
                  }}
                  itemLabel="books"
                />
              </>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 5: About Us / Hunza Literary House */}
      <section id="about" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-white/80 bg-white/80 p-8 shadow-sm backdrop-blur-md lg:grid-cols-12 lg:p-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#C8821E]">
              <Mountain className="h-4 w-4" />
              About Karakoram &amp; Quill
            </span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-[#1E293B] sm:text-3xl">
              Curated in Hunza by Shujaat Karim
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Born in the mountain serenity of Hunza, Karakoram &amp; Quill brings together enduring world literature, modern fiction, historical biographies, and business strategy in one calm, thoughtfully curated space.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF8F5] p-4 text-center">
              <p className="font-serif text-2xl font-bold text-[#1E293B]">
                {productsData.total || 36}+
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Curated Volumes</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF8F5] p-4 text-center">
              <p className="font-serif text-2xl font-bold text-[#C8821E]">
                {categories.length || 7}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Collections</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
