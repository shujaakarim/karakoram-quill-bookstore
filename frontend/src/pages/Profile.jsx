import { User, ShieldCheck, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, isAdmin } = useAuth();

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1E293B] text-[#D97706]">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#1E293B]">
              {user.full_name}
            </h1>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#D97706]" />
              Account Role
            </dt>
            <dd className="mt-1 text-sm font-semibold capitalize text-[#1E293B]">
              {user.role}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-4 w-4 text-[#D97706]" />
              Member Since
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
              {new Date(user.created_at).toLocaleDateString()}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Books
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-md bg-[#1E293B] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Open Admin Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
