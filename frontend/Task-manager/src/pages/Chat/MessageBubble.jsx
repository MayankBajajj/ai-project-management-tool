import Avatar from "../../components/Avatar/Avatar";
import { formatBytes } from "../../utils/formatBytes";
import "./MessageBubble.css";

const isImage = (mimeType) => mimeType?.startsWith("image/");

const MessageBubble = ({ message, isOwn, showSender }) => (
  <div className={`message-bubble ${isOwn ? "message-bubble--own" : ""}`}>
    {!isOwn && showSender && (
      <Avatar name={message.sender.name} src={message.sender.avatarUrl} size={28} />
    )}
    <div className="message-bubble__content-wrap">
      {!isOwn && showSender && <span className="message-bubble__sender">{message.sender.name}</span>}
      <div className="message-bubble__bubble">
        {message.content && <p>{message.content}</p>}
        {message.attachments?.map((file) =>
          isImage(file.mimeType) ? (
            <a key={file.url} href={file.url} target="_blank" rel="noreferrer">
              <img className="message-bubble__image" src={file.url} alt={file.originalName} />
            </a>
          ) : (
            <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="message-bubble__file">
              📎 {file.originalName} <span>({formatBytes(file.size)})</span>
            </a>
          )
        )}
      </div>
      <span className="message-bubble__time">
        {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  </div>
);

export default MessageBubble;
