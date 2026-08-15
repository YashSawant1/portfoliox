function LoadingSkeleton({
  rows = 4,
}) {
  return (
    <div className="skeleton-container">
      {Array.from({
        length: rows,
      }).map((_, index) => (
        <div
          className="skeleton-row"
          key={index}
        />
      ))}
    </div>
  );
}

export default LoadingSkeleton;