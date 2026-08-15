function Input({
  label,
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

      <input
        className={
          error
            ? "input input-error"
            : "input"
        }
        {...props}
      />

      {error && (
        <span className="field-error">
          {error}
        </span>
      )}
    </label>
  );
}

export default Input;