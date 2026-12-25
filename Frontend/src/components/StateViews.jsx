export function LoadingState({ message = "Loading data..." }) {
    return (
        <div className="glass state-card">
            <div className="spinner" />
            <p className="muted">{message}</p>
        </div>
    );
}

export function ErrorState({ message = "Something went wrong.", onRetry }) {
    return (
        <div className="glass state-card">
            <p className="error-text">{message}</p>
            {onRetry && (
                <button type="button" className="btn-secondary" onClick={onRetry}>
                    Try Again
                </button>
            )}
        </div>
    );
}

export function EmptyState({ title = "No records found", subtitle, action }) {
    return (
        <div className="state-card empty-inline">
            <h4>{title}</h4>
            {subtitle && <p className="muted">{subtitle}</p>}
            {action}
        </div>
    );
}