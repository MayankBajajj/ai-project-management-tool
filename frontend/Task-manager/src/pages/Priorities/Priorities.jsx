import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Flame, CalendarDays, RefreshCw, Sparkles } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import * as aiApi from "../../services/api/aiApi";
import { extractErrorMessage } from "../../utils/errorMessage";
import Badge from "../../components/Badge/Badge";
import Card from "../../components/Card/Card";
import Button from "../../components/Button/Button";
import "./Priorities.css";

const priorityVariant = { low: "neutral", medium: "warning", high: "danger" };
const statusLabel = { todo: "To do", "in-progress": "In progress", done: "Done" };

const Priorities = () => {
  usePageTitle("My Priorities");
  const [priorities, setPriorities] = useState([]);
  const [source, setSource] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  const load = async () => {
    setStatus("loading");
    setError(null);
    try {
      const res = await aiApi.getMyPriorities();
      setPriorities(res.data.priorities);
      setSource(res.data.source);
      setStatus("succeeded");
    } catch (err) {
      setError(extractErrorMessage(err));
      setStatus("failed");
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="priorities">
      <div className="priorities__toolbar">
        <p className="text-muted">
          Your open tasks across every project, ranked by what to work on next.
        </p>
        <Button variant="ghost" onClick={load} loading={status === "loading"}>
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      {source === "fallback" && (
        <p className="priorities__notice">
          AI ranking is temporarily unavailable — showing tasks sorted by due date instead.
        </p>
      )}

      {status === "loading" && priorities.length === 0 && (
        <p className="text-muted">Ranking your tasks…</p>
      )}

      {status === "failed" && <p className="priorities__error">{error}</p>}

      {status === "succeeded" && priorities.length === 0 && (
        <div className="priorities__empty">
          <Flame size={40} />
          <h3>Nothing to prioritize</h3>
          <p className="text-muted">You have no open tasks assigned to you right now.</p>
        </div>
      )}

      {priorities.length > 0 && (
        <ol className="priorities__list">
          {priorities.map(({ task, reason }, index) => (
            <li key={task._id}>
              <Card className="priorities__card">
                <span className="priorities__rank">{index + 1}</span>
                <div className="priorities__body">
                  <div className="priorities__row">
                    <Link
                      to={task.project ? `/projects/${task.project._id}/tasks/${task._id}` : "#"}
                      className="priorities__title"
                    >
                      {task.title}
                    </Link>
                    <Badge variant={priorityVariant[task.priority]}>{task.priority}</Badge>
                  </div>
                  <p className="priorities__reason">
                    <Sparkles size={13} />
                    {reason}
                  </p>
                  <div className="priorities__meta">
                    <span>{task.project?.name || "Unknown project"}</span>
                    <span>{statusLabel[task.status] || task.status}</span>
                    {task.dueDate && (
                      <span>
                        <CalendarDays size={13} />
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default Priorities;
