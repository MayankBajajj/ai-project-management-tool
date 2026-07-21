import { forwardRef } from "react";
import "./Input.css";

const Input = forwardRef(({ label, error, id, className = "", ...rest }, ref) => {
  const inputId = id || rest.name;

  return (
    <div className={`input-field ${className}`.trim()}>
      {label && (
        <label className="input-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`input-field__control ${error ? "input-field__control--error" : ""}`}
        {...rest}
      />
      {error && <span className="input-field__error">{error}</span>}
    </div>
  );
});

Input.displayName = "Input";

export default Input;
