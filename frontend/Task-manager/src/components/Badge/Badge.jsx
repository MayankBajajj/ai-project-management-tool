import "./Badge.css";

const Badge = ({ children, variant = "neutral", className = "" }) => (
  <span className={`badge badge--${variant} ${className}`.trim()}>{children}</span>
);

export default Badge;
