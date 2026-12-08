import { BookOpen, MapPin, ArrowUp, ShieldCheck, User, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function Footer() {
  const { openCart } = useCart();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-16 border-t border-slate-800 bg-[#1E293B] text-slate-300">
      {/* Subtle gold accent top rule */}
      <div className="h-1 w-full bg-gradient-to-r from-[#1E293B] via-[#C8821E] to-[#1E293B]" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/30 bg-slate-800 text-[#C8821E]">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <p className="font-serif text-lg font-bold tracking-wider text-white">
                  KARAKORAM &amp; QUILL
                </p>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#C8821E]">
                  Hunza Literary House
                </p>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Curated stories, enduring classics, and modern voices from the heart of the Karakoram—hand-selected by Shujaat Karim for thoughtful readers.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3.5 py-1.5 text-xs text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-[#C8821E]" />
              <span>Hunza Valley, Gilgit-Baltistan</span>
            </div>
          </div>

          {/* Explore Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-[#C8821E] transition-colors">
                  Shop Catalogue
                </Link>
              </li>
              <li>
                <a
                  href="/#hunza-library"
                  onClick={(e) => {
                    if (window.location.pathname === "/") {
                      e.preventDefault();
                      document.getElementById("hunza-library")?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="hover:text-[#C8821E] transition-colors"
                >
                  The Hunza Library
                </a>
              </li>
              <li>
                <a
                  href="/#our-story"
                  onClick={(e) => {
                    if (window.location.pathname === "/") {
                      e.preventDefault();
                      document.getElementById("our-story")?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="hover:text-[#C8821E] transition-colors"
                >
                  Our Story
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCart}
                  className="inline-flex items-center gap-1.5 hover:text-[#C8821E] transition-colors"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Reading Bag
                </button>
              </li>
            </ul>
          </div>

          {/* Collections Column */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Collections
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-400">
              <li>Novels &amp; Fiction</li>
              <li>Mystery &amp; Thriller</li>
              <li>Sci-Fi &amp; Fantasy</li>
              <li>Business &amp; Strategy</li>
              <li>Classic Literature &amp; History</li>
            </ul>
          </div>

          {/* Account & Access Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/login?role=customer"
                  className="inline-flex items-center gap-1.5 hover:text-[#C8821E] transition-colors"
                >
                  <User className="h-3.5 w-3.5" />
                  Reader Login
                </Link>
              </li>
              <li>
                <Link
                  to="/login?role=admin"
                  className="inline-flex items-center gap-1.5 text-amber-400/90 hover:text-[#C8821E] transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Login
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#C8821E] transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Back to Top Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-700/70 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} Karakoram &amp; Quill &middot; Curated by Shujaat Karim, Hunza.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-[#C8821E] hover:text-white transition-colors"
          >
            Back to top
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
