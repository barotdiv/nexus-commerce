import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, totalPages, onPageChange }) {
    if (!totalPages || totalPages <= 1) return null;

    return (
        <div className="pagination">
            <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
            >
                <ChevronLeft size={16} />
                Prev
            </button>

            <span className="muted">
                Page {page} of {totalPages}
            </span>

            <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
            >
                Next
                <ChevronRight size={16} />
            </button>
        </div>
    );
}