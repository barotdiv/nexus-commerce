import { Armchair, Headphones, Package, ShoppingBag, Sparkles, Watch } from "lucide-react"

const CATEGORY_STYLE = {
    Electronics: { icon: Headphones, color: "#9b8cff", bg: "rgba(155, 140, 255, 0.16)" },
    Furniture: { icon: Armchair, color: "#7cc4ff", bg: "rgba(124, 196, 255, 0.16)" },
    Accessories: { icon: ShoppingBag, color: "#56d9a0", bg: "rgba(86, 217, 160, 0.16)" },
    Lifestyle: { icon: Sparkles, color: "#f6c453", bg: "rgba(246, 196, 83, 0.16)" },
    Wearables: { icon: Watch, color: "#ff7a8a", bg: "rgba(255, 122, 138, 0.16)" },
}

export default function ProductThumb({ imageUrl, name, category }) {
    if (imageUrl) {
        return <img src={imageUrl} alt={name} className="thumb" />
    }
    const style = CATEGORY_STYLE[category] || {
        icon: Package,
        color: "#b7bfd2",
        bg: "rgba(255, 255, 255, 0.08)",
    }
    const Icon = style.icon

    return (
        <div className="thumb" style={{
            background: style.bg,
            color: style.color,
            border: `1px solid ${style.color}33`,
        }}
        >
            <Icon size={18} />
        </div>
    )
}
