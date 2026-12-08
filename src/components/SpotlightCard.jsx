// Card with a soft light that follows the pointer (React Bits "SpotlightCard" idea).
export default function SpotlightCard({ children, className = '', ...rest }) {
  const onMove = e => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <div className={`spotlight ${className}`} onPointerMove={onMove} {...rest}>
      {children}
    </div>
  );
}
