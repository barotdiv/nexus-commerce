import { useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import { Check, ChevronDown } from "lucide-react"

export default function GlassSelect({
    value,
    onChange,
    options,
    placeholder = "Select...",
    disabled = false,
    compact = false,
}) {
    const [open, setOpen] = useState(false)
    const [menuStyle, setMenuStyle] = useState({})

    const triggerRef = useRef(null)
    const menuRef = useRef(null)

    const selectedOption = options.find((opt) => opt.value === value)

    useEffect(() => {
        if (!open) return

        function updatePosition() {
            if (!triggerRef.current) return
            const rect = triggerRef.current.getBoundingClientRect()
            const spaceBelow = window.innerHeight - rect.bottom
            const openUpward = spaceBelow < 220 && rect.top > 220

            setMenuStyle({
                position: "fixed",
                left: rect.left,
                minWidth: Math.max(rect.width, 160),
                top: openUpward ? "auto" : rect.bottom + 6,
                bottom: openUpward ? window.innerHeight - rect.top + 6 : "auto",
                zIndex: 999,
            })
        }
        function handleClickOutside(event) {
            const clickedTrigger = triggerRef.current?.contains(event.target)
            const clickedMenu = menuRef.current?.contains(event.target)
            if (!clickedTrigger && !clickedMenu) {
                setOpen(false)
            }
        }
        function handleKeyDown(event) {
            if (event.key === "Escape") setOpen(false)
        }
        function handleScroll(event) {
            if (menuRef.current?.contains(event.target)) return
            setOpen(false)
        }
        updatePosition()
        document.addEventListener("mousedown", handleClickOutside)
        window.addEventListener("keydown", handleKeyDown)
        window.addEventListener("resize", updatePosition)
        window.addEventListener("scroll", handleScroll, true)

        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
            window.removeEventListener("keydown", handleKeyDown)
            window.removeEventListener("resize", updatePosition)
            window.removeEventListener("scroll", handleScroll, true)
        }
    }, [open])

    function handleSelect(optionValue) {
        onChange(optionValue)
        setOpen(false)
    }
    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`glass-select-trigger ${compact ? "compact" : ""} ${open ? "open" : ""
                    }`}
            >
                <span className={selectedOption ? "" : "muted"}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown size={15} className="glass-select-chevron" />
            </button>

            {open &&
                createPortal(
                    <div ref={menuRef} className="glass glass-select-menu" style={menuStyle}>
                        {options.map((opt) => {
                            const isSelected = opt.value === value
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleSelect(opt.value)}
                                    className={`glass-select-option ${isSelected ? "selected" : ""}`}
                                >
                                    <span>{opt.label}</span>
                                    {isSelected && <Check size={14} />}
                                </button>
                            )
                        })}
                    </div>,
                    document.body
                )}
        </>
    )
}