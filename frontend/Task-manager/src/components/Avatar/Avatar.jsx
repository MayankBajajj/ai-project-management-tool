import "./Avatar.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const Avatar = ({ name, src, size = 36 }) => {
  const style = { width: size, height: size, fontSize: size * 0.4 };

  if (src) {
    return <img className="avatar" style={style} src={src} alt={name} />;
  }

  return (
    <div className="avatar avatar--fallback" style={style}>
      {getInitials(name) || "?"}
    </div>
  );
};

export default Avatar;
