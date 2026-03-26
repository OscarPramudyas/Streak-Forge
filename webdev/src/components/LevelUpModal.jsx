import { useEffect, useState } from "react";

const CONFETTI_COUNT = 40;
const CONFETTI_COLORS = ["#e4542f", "#ff8a5c", "#f59e0b", "#16a34a", "#6366f1", "#ec4899", "#06b6d4", "#fbbf24"];

function LevelUpModal({ level, onClose }) {
    const [confetti, setConfetti] = useState([]);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // Generate confetti particles
        const pieces = [];
        for (let i = 0; i < CONFETTI_COUNT; i++) {
            pieces.push({
                id: i,
                left: Math.random() * 100,
                delay: Math.random() * 0.6,
                duration: 1.2 + Math.random() * 1.5,
                color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
                rotation: Math.random() * 360,
                size: 6 + Math.random() * 8,
                shape: Math.random() > 0.5 ? "circle" : "rect",
            });
        }
        setConfetti(pieces);

        // Animate in
        requestAnimationFrame(() => setVisible(true));

        // Auto-close after 4 seconds
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 400);
        }, 4000);

        return () => clearTimeout(timer);
    }, []);

    const tierInfo = getTierInfo(level);

    return (
        <div className={`levelup-overlay ${visible ? "levelup-visible" : ""}`} onClick={() => { setVisible(false); setTimeout(onClose, 400); }}>
            {/* Confetti */}
            {confetti.map((p) => (
                <div
                    key={p.id}
                    className="confetti-piece"
                    style={{
                        left: `${p.left}%`,
                        animationDelay: `${p.delay}s`,
                        animationDuration: `${p.duration}s`,
                        "--confetti-color": p.color,
                        "--confetti-rotation": `${p.rotation}deg`,
                        width: p.shape === "circle" ? p.size : p.size * 0.6,
                        height: p.size,
                        borderRadius: p.shape === "circle" ? "50%" : "2px",
                    }}
                />
            ))}

            <div className="levelup-card" onClick={(e) => e.stopPropagation()}>
                {/* Glow rings */}
                <div className="levelup-glow-ring levelup-ring-1"></div>
                <div className="levelup-glow-ring levelup-ring-2"></div>

                {/* Star burst */}
                <div className="levelup-stars">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="#f59e0b" className="levelup-star star-1">
                        <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" />
                    </svg>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#ff8a5c" className="levelup-star star-2">
                        <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" />
                    </svg>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#e4542f" className="levelup-star star-3">
                        <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" />
                    </svg>
                </div>

                {/* Tier icon */}
                <div className="levelup-tier-icon" style={{ background: tierInfo.gradient }}>
                    {tierInfo.svgIcon}
                </div>

                <h2 className="levelup-title">Level Up!</h2>
                <div className="levelup-level-badge">
                    <span className="levelup-level-num">{level}</span>
                </div>
                <p className="levelup-tier-name" style={{ color: tierInfo.color }}>{tierInfo.name}</p>
                <p className="levelup-subtitle">Keep forging your streaks! 🔥</p>

                <button className="levelup-btn" onClick={() => { setVisible(false); setTimeout(onClose, 400); }}>
                    Awesome!
                </button>
            </div>
        </div>
    );
}

export function getTierInfo(level) {
    if (level >= 8) {
        return {
            name: "Master",
            color: "#f59e0b",
            gradient: "linear-gradient(135deg, #f59e0b, #d97706)",
            svgIcon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 4l3 12h14l3-12-6 7-4-9-4 9-6-7z" />
                    <path d="M5 16h14v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-2z" />
                </svg>
            ),
        };
    }
    if (level >= 4) {
        return {
            name: "Warrior",
            color: "#6366f1",
            gradient: "linear-gradient(135deg, #6366f1, #4f46e5)",
            svgIcon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                </svg>
            ),
        };
    }
    return {
        name: "Beginner",
        color: "#e4542f",
        gradient: "linear-gradient(135deg, #e4542f, #ff8a5c)",
        svgIcon: (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
            </svg>
        ),
    };
}

export default LevelUpModal;
