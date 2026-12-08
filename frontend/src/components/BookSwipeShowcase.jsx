import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sparkles, ArrowUpRight, Play, Pause } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { resolveImageUrl } from "../api/client";

function Book3D({ book, isCenter = false }) {
  const rawRotateX = useMotionValue(isCenter ? 4 : 2);
  const rawRotateY = useMotionValue(isCenter ? 18 : 0);
  const rotateX = useSpring(rawRotateX, { stiffness: 160, damping: 22 });
  const rotateY = useSpring(rawRotateY, { stiffness: 160, damping: 22 });

  const handleMouseMove = (e) => {
    if (!isCenter) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(16 + x * 24);
    rawRotateX.set(4 - y * 14);
  };

  const handleMouseLeave = () => {
    rawRotateY.set(isCenter ? 18 : 0);
    rawRotateX.set(isCenter ? 4 : 2);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: "1200px" }}
      className="relative"
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={
          isCenter
            ? "relative h-72 w-48 sm:h-80 sm:w-52"
            : "relative h-52 w-36 sm:h-56 sm:w-40"
        }
      >
        {/* Front Cover — crisp, never mirrored */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-md bg-[#1E293B] shadow-[16px_24px_40px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/20"
          style={{
            transform: isCenter ? "translateZ(16px)" : "translateZ(10px)",
            backfaceVisibility: "hidden",
          }}
        >
          <img
            src={resolveImageUrl(book.image_url)}
            alt={book.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/placeholder-book.svg";
            }}
            className="h-full w-full object-contain bg-[#1E293B]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/20"
          />
        </div>

        {/* 3D Left Hardcover Spine */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 flex h-full items-center justify-center bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#334155] px-1 shadow-inner"
          style={{
            width: isCenter ? "32px" : "20px",
            transform: isCenter
              ? "rotateY(-90deg) translateZ(16px)"
              : "rotateY(-90deg) translateZ(10px)",
          }}
        >
          <span
            className="truncate font-serif text-[10px] font-semibold tracking-widest text-[#C8821E] uppercase"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {book.title}
          </span>
        </div>

        {/* 3D Right Cream Paper Pages */}
        <div
          aria-hidden="true"
          className="absolute right-0 top-[3px] h-[calc(100%-6px)] bg-[#FAF8F5]"
          style={{
            width: isCenter ? "30px" : "18px",
            transform: isCenter
              ? "rotateY(90deg) translateZ(15px)"
              : "rotateY(90deg) translateZ(9px)",
            backgroundImage:
              "repeating-linear-gradient(to right, #E2DCD0 0px, #E2DCD0 1px, #FAF8F5 1px, #FAF8F5 3px)",
          }}
        />
      </motion.div>
    </div>
  );
}

export function HeroBookSpotlight({ books = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);

  const featured = books.slice(0, 8);

  useEffect(() => {
    if (featured.length <= 1 || !autoPlay || hovered) return undefined;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 4200);
    return () => clearInterval(interval);
  }, [featured.length, autoPlay, hovered]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (featured.length <= 1) return;
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev + 1) % featured.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [featured.length]);

  if (featured.length === 0) {
    return <div className="h-[400px] w-full animate-pulse rounded-3xl bg-slate-200/40" />;
  }

  const total = featured.length;
  const prevBook = featured[(activeIndex - 1 + total) % total];
  const current = featured[activeIndex % total];
  const nextBook = featured[(activeIndex + 1) % total];

  const handlePrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const handleNext = () => setActiveIndex((prev) => (prev + 1) % total);

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Subtle warm editorial backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C8821E]/15 blur-3xl"
      />

      {/* 3-Book 3D Curved Stage */}
      <div className="relative flex h-[360px] w-full items-center justify-center sm:h-[390px]">
        {/* Left Companion Book */}
        {total > 1 && (
          <motion.button
            type="button"
            onClick={handlePrev}
            whileHover={{ scale: 1.05, x: -6 }}
            className="hidden sm:block -mr-6 z-0 opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
            style={{ transform: "rotateY(18deg) rotateZ(-4deg)" }}
            aria-label={`View ${prevBook.title}`}
          >
            <Book3D book={prevBook} isCenter={false} />
          </motion.button>
        )}

        {/* Center Hero 3D Book */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.94 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative z-20 flex flex-col items-center"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            >
              <Link to={`/product/${current.id}`} className="block">
                <Book3D book={current} isCenter />
              </Link>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* Right Companion Book */}
        {total > 2 && (
          <motion.button
            type="button"
            onClick={handleNext}
            whileHover={{ scale: 1.05, x: 6 }}
            className="hidden sm:block -ml-6 z-0 opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
            style={{ transform: "rotateY(-18deg) rotateZ(4deg)" }}
            aria-label={`View ${nextBook.title}`}
          >
            <Book3D book={nextBook} isCenter={false} />
          </motion.button>
        )}
      </div>

      {/* Glass Shelf Pedestal Bar */}
      <div className="relative z-10 -mt-2 h-2.5 w-full max-w-md rounded-full bg-gradient-to-r from-transparent via-[#1E293B]/80 to-transparent shadow-md" />

      {/* Sleek Controls & Current Book Pill */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous featured book"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white text-[#1E293B] shadow-xs transition-transform hover:scale-110 hover:border-[#C8821E]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <Link
          to={`/product/${current.id}`}
          className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 shadow-sm transition-colors hover:border-[#C8821E]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#C8821E]" />
          <span className="max-w-[160px] truncate font-serif text-xs font-bold text-[#1E293B]">
            {current.title}
          </span>
          <span className="text-xs font-bold text-[#C8821E]">
            ${Number(current.price).toFixed(2)}
          </span>
          <span className="text-[11px] text-slate-400">
            ({activeIndex + 1}/{total})
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
        </Link>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next featured book"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white text-[#1E293B] shadow-xs transition-transform hover:scale-110 hover:border-[#C8821E]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setAutoPlay((prev) => !prev)}
          title={autoPlay ? "Pause carousel" : "Auto-swipe carousel"}
          className="inline-flex items-center gap-1 rounded-full border border-slate-300/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1E293B] shadow-xs transition-colors hover:border-[#C8821E]"
        >
          {autoPlay ? (
            <>
              <Pause className="h-3 w-3 text-[#C8821E]" />
              Auto
            </>
          ) : (
            <>
              <Play className="h-3 w-3 text-[#C8821E]" />
              Play
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function BookSwipeRibbon({ books = [] }) {
  if (books.length === 0) return null;

  const ribbonItems = [...books, ...books];

  return (
    <section
      aria-label="Curated gliding book shelf"
      className="border-y border-slate-200/70 bg-white/70 py-4 overflow-hidden"
    >
      <div className="book-marquee-container relative w-full overflow-hidden">
        <div className="book-marquee-track gap-4 px-4">
          {ribbonItems.map((book, idx) => (
            <Link
              key={`${book.id}-${idx}`}
              to={`/product/${book.id}`}
              className="group flex w-52 shrink-0 items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-2 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C8821E] hover:shadow-md"
            >
              <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-slate-200 bg-[#F4F1EA]">
                <img
                  src={resolveImageUrl(book.image_url)}
                  alt={book.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/placeholder-book.svg";
                  }}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-xs font-bold text-[#1E293B] group-hover:text-[#C8821E]">
                  {book.title}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {book.author_or_brand}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#C8821E]">
                  ${Number(book.price).toFixed(2)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
