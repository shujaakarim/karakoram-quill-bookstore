import { BookX } from "lucide-react";

export default function EmptyState({
  title = "No books found",
  description = "Try adjusting your search or filter criteria.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <BookX className="mb-3 h-10 w-10 text-slate-400" />
      <h3 className="font-serif text-lg font-semibold text-[#1E293B]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-md bg-[#1E293B] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
