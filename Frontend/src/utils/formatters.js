export function formatCurrency(value = 0) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
    }).format(Number(value) || 0)
}

export function formatDate(value) {
    if (!value) return "-"
    return new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    })
}

export function formatChange(value = 0) {
    const num = Number(value) || 0
    const sign = num > 0 ? "+" : ""
    return `${sign}${num}% this month`
}