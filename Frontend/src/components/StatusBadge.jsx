const LABEL_MAP = {
    active: "Active",
    draft: "Draft",
    out_of_stock: "Out of Stock",
    pending: "Pending",
    paid: "Paid",
    shipped: "Shipped",
    delivered: "Delivered",
    refunded: "Refunded",
};

export default function StatusBadge({ status }) {
    const label = LABEL_MAP[status] || status;
    return <span className={`badge badge-${status}`}>{label}</span>;
}