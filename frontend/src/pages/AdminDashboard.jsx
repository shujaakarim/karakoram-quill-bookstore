import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  FolderTree,
  Users,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Upload,
} from "lucide-react";
import { adminApi, categoriesApi, imagesApi, productsApi, resolveImageUrl, usersApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Pagination from "../components/Pagination";
import ConfirmDialog from "../components/ConfirmDialog";

const EMPTY_BOOK_FORM = {
  title: "",
  author_or_brand: "",
  description: "",
  price: "",
  stock: "10",
  image_url: "/placeholder-book.svg",
  category_id: "",
  isbn: "",
  publisher: "",
  publication_year: "",
  pages: "",
};

const EMPTY_CAT_FORM = {
  name: "",
  slug: "",
  description: "",
};

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("products");
  const [stats, setStats] = useState({
    total_products: 0,
    total_categories: 0,
    total_users: 0,
    low_stock_products: 0,
  });

  // Categories state
  const [categories, setCategories] = useState([]);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);
  const [catSaving, setCatSaving] = useState(false);

  // Products state
  const [productsData, setProductsData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: 10,
    total_pages: 0,
  });
  const [prodSearch, setProdSearch] = useState("");
  const [prodPage, setProdPage] = useState(1);
  const [prodPageSize, setProdPageSize] = useState(10);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);
  const [bookSaving, setBookSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  // Users state
  const [usersData, setUsersData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: 10,
    total_pages: 0,
  });
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userPageSize, setUserPageSize] = useState(10);

  // Delete confirmation dialog state
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: "",
    message: "",
    loading: false,
    onConfirm: null,
  });

  const loadStats = useCallback(async () => {
    try {
      const data = await adminApi.stats();
      setStats(data);
    } catch {
      // ignore background stat error
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await categoriesApi.list();
      setCategories(data);
    } catch (err) {
      showToast(err.message || "Failed to load categories", "error");
    }
  }, [showToast]);

  const loadProducts = useCallback(async () => {
    try {
      const data = await productsApi.list({
        page: prodPage,
        page_size: prodPageSize,
        search: prodSearch.trim() || undefined,
      });
      setProductsData(data);
    } catch (err) {
      showToast(err.message || "Failed to load books", "error");
    }
  }, [prodPage, prodPageSize, prodSearch, showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const data = await usersApi.list({
        page: userPage,
        page_size: userPageSize,
        search: userSearch.trim() || undefined,
      });
      setUsersData(data);
    } catch (err) {
      showToast(err.message || "Failed to load users", "error");
    }
  }, [userPage, userPageSize, userSearch, showToast]);

  useEffect(() => {
    loadStats();
    loadCategories();
  }, [loadStats, loadCategories]);

  useEffect(() => {
    if (activeTab === "products") loadProducts();
  }, [activeTab, loadProducts]);

  useEffect(() => {
    if (activeTab === "users") loadUsers();
  }, [activeTab, loadUsers]);

  // Product modal handlers
  const openAddBook = () => {
    setEditingProduct(null);
    setBookForm({
      ...EMPTY_BOOK_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : "",
    });
    setProdModalOpen(true);
  };

  const openEditBook = (prod) => {
    setEditingProduct(prod);
    setBookForm({
      title: prod.title || "",
      author_or_brand: prod.author_or_brand || "",
      description: prod.description || "",
      price: String(prod.price ?? ""),
      stock: String(prod.stock ?? "0"),
      image_url: prod.image_url || "/placeholder-book.svg",
      category_id: prod.category_id ? String(prod.category_id) : "",
      isbn: prod.isbn || "",
      publisher: prod.publisher || "",
      publication_year: prod.publication_year ? String(prod.publication_year) : "",
      pages: prod.pages ? String(prod.pages) : "",
    });
    setProdModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setBookSaving(true);
    try {
      const payload = {
        title: bookForm.title.trim(),
        author_or_brand: bookForm.author_or_brand.trim(),
        description: bookForm.description.trim(),
        price: Number(bookForm.price).toFixed(2),
        stock: Number(bookForm.stock),
        image_url: bookForm.image_url.trim() || "/placeholder-book.svg",
        category_id: bookForm.category_id ? Number(bookForm.category_id) : null,
        isbn: bookForm.isbn.trim() || null,
        publisher: bookForm.publisher.trim() || null,
        publication_year: bookForm.publication_year
          ? Number(bookForm.publication_year)
          : null,
        pages: bookForm.pages ? Number(bookForm.pages) : null,
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.id, payload);
        showToast("Book updated successfully", "success");
      } else {
        await productsApi.create(payload);
        showToast("Book added successfully", "success");
      }
      setProdModalOpen(false);
      await Promise.all([loadProducts(), loadStats()]);
    } catch (err) {
      showToast(err.message || "Failed to save book", "error");
    } finally {
      setBookSaving(false);
    }
  };

  const confirmDeleteBook = (prod) => {
    setConfirmState({
      open: true,
      title: "Delete Book",
      message: `Are you sure you want to delete "${prod.title}"? This action cannot be undone.`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await productsApi.remove(prod.id);
          showToast("Book deleted", "success");
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          await Promise.all([loadProducts(), loadStats()]);
        } catch (err) {
          showToast(err.message || "Failed to delete book", "error");
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  // Category modal handlers
  const openAddCategory = () => {
    setEditingCategory(null);
    setCatForm(EMPTY_CAT_FORM);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCategory(cat);
    setCatForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setCatSaving(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        slug: catForm.slug.trim().toLowerCase(),
        description: catForm.description.trim() || null,
      };
      if (editingCategory) {
        await categoriesApi.update(editingCategory.id, payload);
        showToast("Category updated", "success");
      } else {
        await categoriesApi.create(payload);
        showToast("Category created", "success");
      }
      setCatModalOpen(false);
      await Promise.all([loadCategories(), loadStats()]);
    } catch (err) {
      showToast(err.message || "Failed to save category", "error");
    } finally {
      setCatSaving(false);
    }
  };

  const confirmDeleteCategory = (cat) => {
    setConfirmState({
      open: true,
      title: "Delete Category",
      message: `Delete "${cat.name}"? Books in this category will remain in the store with no category assigned.`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await categoriesApi.remove(cat.id);
          showToast("Category deleted", "success");
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          await Promise.all([loadCategories(), loadProducts(), loadStats()]);
        } catch (err) {
          showToast(err.message || "Failed to delete category", "error");
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  const confirmDeleteUser = (u) => {
    setConfirmState({
      open: true,
      title: "Delete User",
      message: `Permanently delete user "${u.full_name}" (${u.email})?`,
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await usersApi.remove(u.id);
          showToast("User deleted", "success");
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          await Promise.all([loadUsers(), loadStats()]);
        } catch (err) {
          showToast(err.message || "Failed to delete user", "error");
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  const statCards = [
    { label: "Total Books", value: stats.total_products, icon: BookOpen, tone: "text-[#1E293B]" },
    { label: "Categories", value: stats.total_categories, icon: FolderTree, tone: "text-[#D97706]" },
    { label: "Registered Users", value: stats.total_users, icon: Users, tone: "text-emerald-700" },
    { label: "Low Stock (< 5)", value: stats.low_stock_products, icon: AlertTriangle, tone: "text-red-600" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-[#1E293B]">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage Shuja Book Store catalogue, categories, and registered users.
        </p>
      </div>

      {/* Overview Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${card.tone}`}>{card.value}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FAF8F5] text-[#D97706]">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "products", label: "Books" },
          { id: "categories", label: "Categories" },
          { id: "users", label: "Users" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-[#1E293B] text-white"
                : "text-slate-600 hover:bg-white hover:text-[#1E293B]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Products Tab */}
      {activeTab === "products" && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={prodSearch}
                onChange={(e) => {
                  setProdSearch(e.target.value);
                  setProdPage(1);
                }}
                placeholder="Search books by title or author..."
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#D97706] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={openAddBook}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E293B] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Book
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-[#FAF8F5] text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {productsData.items.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(prod.image_url)}
                          alt={prod.title}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/placeholder-book.svg";
                          }}
                          className="h-12 w-9 rounded object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-medium text-[#1E293B]">{prod.title}</p>
                          <p className="text-xs text-slate-500">{prod.author_or_brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {prod.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1E293B]">
                      ${Number(prod.price).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          prod.stock < 5
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {prod.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditBook(prod)}
                          className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"
                          aria-label={`Edit ${prod.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmDeleteBook(prod)}
                          className="rounded border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${prod.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={productsData.page}
            pageSize={productsData.page_size}
            total={productsData.total}
            totalPages={productsData.total_pages}
            onPageChange={setProdPage}
            onPageSizeChange={(size) => {
              setProdPageSize(size);
              setProdPage(1);
            }}
            itemLabel="books"
          />
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === "categories" && (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={openAddCategory}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E293B] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-[#FAF8F5] text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-[#1E293B]">{cat.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{cat.slug}</td>
                    <td className="px-4 py-3 text-slate-600">{cat.description || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"
                          aria-label={`Edit ${cat.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmDeleteCategory(cat)}
                          className="rounded border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === "users" && (
        <div>
          <div className="mb-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Search users by name or email..."
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#D97706] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-[#FAF8F5] text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {usersData.items.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-[#1E293B]">{u.full_name}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            u.role === "admin"
                              ? "bg-amber-50 text-[#D97706]"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => confirmDeleteUser(u)}
                          title={isSelf ? "Cannot delete your own active account" : "Delete user"}
                          className="rounded border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Delete ${u.full_name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={usersData.page}
            pageSize={usersData.page_size}
            total={usersData.total}
            totalPages={usersData.total_pages}
            onPageChange={setUserPage}
            onPageSizeChange={(size) => {
              setUserPageSize(size);
              setUserPage(1);
            }}
            itemLabel="users"
          />
        </div>
      )}

      {/* Book Add/Edit Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setProdModalOpen(false)} />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-serif text-xl font-bold text-[#1E293B]">
                {editingProduct ? "Edit Book" : "Add New Book"}
              </h2>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Title *</label>
                <input
                  type="text"
                  required
                  value={bookForm.title}
                  onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Author *</label>
                <input
                  type="text"
                  required
                  value={bookForm.author_or_brand}
                  onChange={(e) => setBookForm({ ...bookForm, author_or_brand: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Category</label>
                <select
                  value={bookForm.category_id}
                  onChange={(e) => setBookForm({ ...bookForm, category_id: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Price ($) *</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={bookForm.price}
                  onChange={(e) => setBookForm({ ...bookForm, price: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Stock *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={bookForm.stock}
                  onChange={(e) => setBookForm({ ...bookForm, stock: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Cover Image (URL or Import from System) *
                </label>
                <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <img
                    src={resolveImageUrl(bookForm.image_url)}
                    alt="Cover preview"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/placeholder-book.svg";
                    }}
                    className="h-16 w-12 shrink-0 rounded border border-slate-200 object-cover bg-[#FAF8F5]"
                  />
                  <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      required
                      value={bookForm.image_url}
                      onChange={(e) => setBookForm({ ...bookForm, image_url: e.target.value })}
                      placeholder="https://... or import from your computer"
                      className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                    <label
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#C8821E] bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#C8821E] hover:bg-amber-100 transition-colors ${
                        imageUploading ? "pointer-events-none opacity-60" : ""
                      }`}
                    >
                      <Upload className="h-4 w-4" />
                      {imageUploading ? "Uploading..." : "Import from System"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setImageUploading(true);
                          try {
                            const res = await imagesApi.upload(file);
                            setBookForm((prev) => ({ ...prev, image_url: res.url }));
                            showToast("Cover image imported and saved to database", "success");
                          } catch (err) {
                            showToast(err.message || "Failed to upload cover image", "error");
                          } finally {
                            setImageUploading(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">ISBN (optional)</label>
                <input
                  type="text"
                  value={bookForm.isbn}
                  onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Publisher (optional)</label>
                <input
                  type="text"
                  value={bookForm.publisher}
                  onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Year (optional)</label>
                <input
                  type="number"
                  min="1000"
                  max="2100"
                  value={bookForm.publication_year}
                  onChange={(e) => setBookForm({ ...bookForm, publication_year: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Pages (optional)</label>
                <input
                  type="number"
                  min="1"
                  value={bookForm.pages}
                  onChange={(e) => setBookForm({ ...bookForm, pages: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={bookForm.description}
                  onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookSaving}
                  className="rounded-md bg-[#1E293B] px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {bookSaving ? "Saving..." : editingProduct ? "Save Changes" : "Create Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Add/Edit Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setCatModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-serif text-xl font-bold text-[#1E293B]">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Name *</label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCatForm((prev) => ({
                      ...prev,
                      name,
                      slug: editingCategory
                        ? prev.slug
                        : name
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                    }));
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Slug *</label>
                <input
                  type="text"
                  required
                  value={catForm.slug}
                  onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="rounded-md bg-[#1E293B] px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {catSaving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Delete"
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
