import "./Card.css";

const Card = ({ children, className = "", as: Component = "div", ...rest }) => (
  <Component className={`card ${className}`.trim()} {...rest}>
    {children}
  </Component>
);

export default Card;
