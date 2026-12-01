// Small burst of coins and confetti from a point on the screen.
const KINDS = ["sq", "sq w", "dash", "coin", "coin"];

export function burst(x, y, count = 34) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement("i");
    piece.className = `cf ${KINDS[i % KINDS.length]}`;
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    document.body.appendChild(piece);
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 170;
    const spin = () => Math.random() * 720 - 360;
    piece
      .animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist - 70}px) rotate(${spin()}deg)`,
            opacity: 1,
            offset: 0.5,
          },
          {
            transform: `translate(${Math.cos(angle) * dist * 1.2}px, ${Math.sin(angle) * dist + 190}px) rotate(${spin()}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1100 + Math.random() * 800, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      )
      .addEventListener("finish", () => piece.remove());
  }
}
