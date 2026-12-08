import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ChevronDown,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll-spy for smooth active section highlighting on Home
  useEffect(() => {
    if (location.pathname !== "/") {
      setActiveSection("");
      return undefined;
    }

    const sectionIds = ["hero", "collections", "hunza-library", "about"];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current = "hero";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  const scrollToSection = (id) => {
    setMobileOpen(false);
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleLogout = async () => {
    await logout();
    showToast("Signed out successfully", "info");
    setAccountMenuOpen(false);
    setMobileOpen(false);
    navigate("/");
  };

  const handleSearchFocus = () => {
    scrollToSection("hero");
    setTimeout(() => {
      document.getElementById("hero-book-search")?.focus();
    }, 200);
  };

  const navItems = [
    { id: "hero", label: "Home" },
    { id: "collections", label: "Collections" },
    { id: "hunza-library", label: "Library" },
    { id: "about", label: "About" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-[#FAF8F5]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="leading-tight hover:opacity-90">
          <span className="block font-serif text-base font-bold tracking-wider text-[#1E293B] sm:text-lg">
            KARAKORAM &amp; QUILL
          </span>
          <span className="block text-[10px] font-medium tracking-[0.18em] text-slate-500 uppercase">
            Hunza Literary House
          </span>
        </Link>

        {/* Scroll-aware Center Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`relative py-1 text-sm font-medium transition-colors ${
                activeSection === item.id
                  ? "text-[#C8821E]"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              {item.label}
              {activeSection === item.id && (
                <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#C8821E]" />
              )}
            </button>
          ))}

          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8821E] hover:text-amber-700 transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>

        {/* Right Actions: Search icon, Login dropdown with icon, Gold Bag pill */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={handleSearchFocus}
            className="rounded-full p-2 text-slate-700 hover:bg-slate-200/60 transition-colors"
            aria-label="Search books"
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white px-3 py-1.5 text-sm font-medium text-[#1E293B] shadow-xs hover:border-[#C8821E] transition-colors"
              aria-expanded={accountMenuOpen}
              aria-haspopup="menu"
            >
              <User className="h-4 w-4 text-[#1E293B]" />
              <span>
                {isAuthenticated ? user.full_name.split(" ")[0] : "Login"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl"
              >
                {isAuthenticated ? (
                  <>
                    <div className="border-b border-slate-100 px-4 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#1E293B]">
                        {user.full_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <span className="mt-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#C8821E]">
                        {user.role}
                      </span>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-[#FAF8F5]"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      My Profile
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#C8821E] hover:bg-amber-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login?role=customer"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#1E293B] hover:bg-[#FAF8F5]"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      Login as User
                    </Link>
                    <Link
                      to="/login?role=admin"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#C8821E] hover:bg-amber-50"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Login as Admin
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <Link
                      to="/signup"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-[#FAF8F5]"
                    >
                      <UserPlus className="h-4 w-4 text-slate-500" />
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openCart}
            className="rounded-full bg-[#C8821E] px-4 py-1.5 text-sm font-medium text-white shadow-xs hover:bg-[#B47318] transition-colors"
            aria-label="Open shopping bag"
          >
            Bag ({itemCount})
          </button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={openCart}
            className="rounded-full bg-[#C8821E] px-3 py-1.5 text-xs font-medium text-white"
          >
            Bag ({itemCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-700"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-left text-sm font-medium text-[#1E293B] py-1"
              >
                {item.label}
              </button>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#C8821E] py-1"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 py-1"
                >
                  <User className="h-4 w-4" />
                  Profile ({user.full_name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 text-left text-sm font-medium text-red-600 py-1"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/login?role=customer"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-slate-300 py-2 text-center text-sm font-medium text-[#1E293B]"
                >
                  Login as User
                </Link>
                <Link
                  to="/login?role=admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#C8821E] py-2 text-center text-sm font-medium text-white"
                >
                  Login as Admin
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#1E293B] py-2 text-center text-sm font-medium text-white"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
