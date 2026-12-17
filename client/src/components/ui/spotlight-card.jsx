
import { useRef, useState } from "react";

export function GlowCard({
  children,
  className = "",
  customSize = false,
  size = "md",
}) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const sizeClasses = {
    sm: "min-h-[300px]",
    md: "min-h-[420px]",
    lg: "min-h-[500px]",
  };

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse") return;

    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);

    const rotateY = ((x / rect.width) - 0.5) * 3;
    const rotateX = ((y / rect.height) - 0.5) * -3;

    setTilt({ x: rotateX, y: rotateY });
  };

  const resetPointer = () => {
    setTilt({ x: 0, y: 0 });

    if (cardRef.current) {
      cardRef.current.style.setProperty("--mouse-x", "50%");
      cardRef.current.style.setProperty("--mouse-y", "50%");
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      style={{
        "--mouse-x": "50%",
        "--mouse-y": "50%",
        transform: `perspective(1200px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
      }}
      className={`
        group relative h-full rounded-[26px] border
        border-white/[0.085] bg-[#141416] p-px
        transition-[border-color,box-shadow,transform]
        duration-500 ease-out
        hover:border-white/[0.16]
        hover:shadow-[0_24px_70px_rgba(0,0,0,0.32)]
        ${!customSize ? sizeClasses[size] : ""}
        ${className}
      `}
    >
      {/* Neutral spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[26px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `
            radial-gradient(
              240px circle at var(--mouse-x) var(--mouse-y),
              rgba(255,255,255,0.22),
              transparent 75%
            )
          `,
        }}
      />

      {/* Surface */}
      <div className="relative flex h-full min-h-full flex-col overflow-hidden rounded-[25px] bg-[#101012]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: `
              radial-gradient(
                340px circle at var(--mouse-x) var(--mouse-y),
                rgba(255,255,255,0.035),
                transparent 75%
              )
            `,
          }}
        />

        <div className="relative z-10 flex h-full flex-1 flex-col">
          {children}
        </div>
      </div>
    </div>
  );
}
