function Select({
  label,
  children,
  error,
  ...props
}) {
  return (
    <label className="field">
      {label && (
        <span className="field-label">
          {label}
        </span>
      )}

      <select
        className={
          error
            ? "input input-error"
            : "input"
        }
        {...props}
      >
        {children}
      </select>

      {error && (
        <span className="field-error">
          {error}
        </span>
      )}
    </label>
  );
}

export default Select;