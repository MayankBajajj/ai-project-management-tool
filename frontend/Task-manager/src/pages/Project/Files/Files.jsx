import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Upload, Download, Trash2, File as FileIcon } from "lucide-react";
import usePageTitle from "../../../hooks/usePageTitle";
import useAuth from "../../../hooks/useAuth";
import useProjectRole from "../../../hooks/useProjectRole";
import Card from "../../../components/Card/Card";
import Button from "../../../components/Button/Button";
import Avatar from "../../../components/Avatar/Avatar";
import { fetchFilesThunk, uploadFileThunk, deleteFileThunk } from "../../../store/slices/filesSlice";
import { formatBytes } from "../../../utils/formatBytes";
import "./Files.css";

const isImage = (mimeType) => mimeType?.startsWith("image/");

const Files = () => {
  usePageTitle("Files");
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isAdminOrManager } = useProjectRole();
  const { items: files, status } = useSelector((state) => state.files);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    dispatch(fetchFilesThunk(projectId));
  }, [projectId, dispatch]);

  const handleFileSelected = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    await dispatch(uploadFileThunk({ projectId, file }));
    setUploading(false);
  };

  return (
    <div className="project-files">
      <div className="project-files__toolbar">
        <p className="text-muted">Shared with everyone on this project.</p>
        <input ref={fileInputRef} type="file" hidden onChange={handleFileSelected} />
        <Button loading={uploading} onClick={() => fileInputRef.current?.click()}>
          <Upload size={16} />
          Upload File
        </Button>
      </div>

      {status === "loading" && files.length === 0 && <p className="text-muted">Loading files…</p>}

      {status === "succeeded" && files.length === 0 && (
        <div className="project-files__empty">
          <FileIcon size={40} />
          <h3>No files yet</h3>
          <p className="text-muted">Upload images, PDFs, docs, spreadsheets, or zip files.</p>
        </div>
      )}

      <div className="project-files__grid">
        {files.map((file) => {
          const canDelete = isAdminOrManager || file.uploadedBy._id === user._id;
          return (
            <Card key={file._id} className="project-file-card">
              <div className="project-file-card__preview">
                {isImage(file.mimeType) ? (
                  <img src={file.url} alt={file.originalName} />
                ) : (
                  <FileIcon size={32} />
                )}
              </div>
              <p className="project-file-card__name" title={file.originalName}>
                {file.originalName}
              </p>
              <span className="text-subtle">{formatBytes(file.size)}</span>
              <div className="project-file-card__meta">
                <Avatar name={file.uploadedBy.name} src={file.uploadedBy.avatarUrl} size={20} />
                <span className="text-subtle">{new Date(file.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="project-file-card__actions">
                <a href={file.url} download target="_blank" rel="noreferrer">
                  <Download size={14} /> Download
                </a>
                {canDelete && (
                  <button onClick={() => dispatch(deleteFileThunk({ projectId, fileId: file._id }))}>
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default Files;
