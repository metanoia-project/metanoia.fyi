// Tasks live inside projects now: send old task links to their project.
import { Navigate, useParams } from 'react-router-dom';
import { findTask } from '../projects.js';

export default function Task() {
  const { id } = useParams();
  const found = findTask(id);
  if (!found) return <Navigate to="/tasks" replace />;
  return <Navigate to={`/projects/${found.project.id}#task-${id}`} replace />;
}
