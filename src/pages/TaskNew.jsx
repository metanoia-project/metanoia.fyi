// Tasks are created inside a project (docs/projects.md).
import { Navigate } from 'react-router-dom';

export default function TaskNew() {
  return <Navigate to="/projects/new" replace />;
}
