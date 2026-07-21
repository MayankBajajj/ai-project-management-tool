import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import "./Button.css";

const Button = forwardRef(
  (
    {
      children,
      variant = "primary",
      size = "md",
      loading = false,
      disabled = false,
      type = "button",
      className = "",
      ...rest
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`btn btn--${variant} btn--${size} ${className}`.trim()}
        {...rest}
      >
        {loading && <Loader2 size={16} className="btn__spinner" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
