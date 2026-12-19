"""Motion keyframes and animation definitions. Mirrors frontend/src/theme/motion.ts."""

MOTION = {
    "keyframes": {
        "viewFadeIn": {
            "from": {"opacity": "0", "transform": "translateY(8px)"},
            "to": {"opacity": "1", "transform": "translateY(0)"},
        },
        "cardDismiss": {
            "to": {"opacity": "0", "transform": "translateX(20px) scale(.98)"},
        },
        "circleTopToDown": {
            "0%, 100%": {"transform": "translateY(-10px)"},
            "50%": {"transform": "translateY(10px)"},
        },
        "solidPing": {
            "0%": {"transform": "scale(1)", "opacity": ".75"},
            "80%, 100%": {"transform": "scale(2.2)", "opacity": "0"},
        },
        "rowHighlight": {
            "0%": {"backgroundColor": "#0C2338"},
            "100%": {"backgroundColor": "transparent"},
        },
    },
    "animation": {
        "viewFadeIn": "viewFadeIn .32s cubic-bezier(.16,1,.3,1) forwards",
        "cardDismiss": "cardDismiss .28s cubic-bezier(.16,1,.3,1) forwards",
        "circleTopToDown": "circleTopToDown 5.4s ease-in-out infinite",
        "solidPing": "solidPing 2.2s cubic-bezier(0,0,.2,1) infinite",
        "rowHighlight": "rowHighlight .55s ease-out",
    },
}
