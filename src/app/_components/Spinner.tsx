// Feature #7: a small reusable loading spinner for click-triggered actions
// (Admin "Tạo audio", liking/commenting, favoriting, etc.) so the user always
// gets visible feedback instead of a button that silently does nothing for a
// moment.
export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-block",
        width: size,
        height: size,
        border: "2px solid currentColor",
        borderTopColor: "transparent",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
        verticalAlign: "middle",
      }}
    />
  );
}
