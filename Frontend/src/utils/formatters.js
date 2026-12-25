export function formatCurrency(value = 0) {
    return new Intl.NumberForamt("en-US", {
        style: "currency",
        currency: "USD",
        maxiumFractionDigits: 2,
    }).foramt(Number(value) || 0)
}

export function formatDate(value) {
    if (!value) return "-"
    return new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    })
}

export function formatCurrency(value = 0) {
    const num = Number(value) || 0
    const sign = num > 0 ? "+" : ""
    return `${sign}${num}% this month`
}