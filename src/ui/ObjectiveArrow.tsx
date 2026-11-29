export function ObjectiveArrow({ angle }: { angle: number }) {
  // World heading is atan2(dx, dz). North (-z) is up in the HUD.
  const deg = 180 - (angle * 180) / Math.PI;
  return (
    <svg className="arrow" viewBox="0 0 24 24" style={{ transform: `rotate(${deg}deg)` }} aria-hidden>
      <path d="M12 2 L20 20 L12 16 L4 20 Z" fill="currentColor" />
    </svg>
  );
}
