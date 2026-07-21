import "./EmojiPicker.css";

// A small curated palette rather than a full emoji library — keeps the "emoji
// support" requirement dependency-free. Native emoji glyphs, rendered by the OS.
const EMOJIS = [
  "😀", "😂", "😊", "😍", "🤔", "😎", "😢", "😮",
  "👍", "👎", "🙏", "👏", "🎉", "🔥", "❤️", "✅",
  "🚀", "💡", "⚠️", "👀",
];

const EmojiPicker = ({ onSelect, onClose }) => (
  <div className="emoji-picker" onMouseLeave={onClose}>
    {EMOJIS.map((emoji) => (
      <button key={emoji} type="button" onClick={() => onSelect(emoji)}>
        {emoji}
      </button>
    ))}
  </div>
);

export default EmojiPicker;
