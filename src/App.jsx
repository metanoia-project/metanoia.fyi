import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { useAccount } from 'wagmi';
import ThemeSwitch from './ThemeSwitch.jsx';
import Index from './pages/Index.jsx';
import Join from './pages/Join.jsx';
import Face from './pages/Face.jsx';
import Proposals from './pages/Proposals.jsx';
import Proposal from './pages/Proposal.jsx';
import Propose from './pages/Propose.jsx';
import Role from './pages/Role.jsx';
import Roles from './pages/Roles.jsx';
import Tasks from './pages/Tasks.jsx';
import TaskNew from './pages/TaskNew.jsx';
import Task from './pages/Task.jsx';
import Runs from './pages/Runs.jsx';
import RunNew from './pages/RunNew.jsx';
import Run from './pages/Run.jsx';
import UnderConstruction from './pages/UnderConstruction.jsx';
import { PLACEHOLDERS } from './sections.js';

// Guests land on the sign-in page; members land on the project feed.
function Home() {
  const { isConnected } = useAccount();
  return isConnected ? <Runs /> : <Index />;
}

// Old address with a :param, e.g. /runs/:id -> /projects/:id.
function Moved({ to }) {
  const params = useParams();
  const target = to.replace(/:(\w+)/g, (_, key) => params[key] ?? '');
  return <Navigate to={target} replace />;
}

const MOVED = [
  ['/u/:address', '/profile/:address'],
  ['/face', '/avatar'],
  ['/builderNFT', '/avatar'],
  ['/square', '/projects'],
  ['/inhabitants', '/members'],
  ['/runs', '/projects'],
  ['/runs/new', '/projects/new'],
  ['/runs/:id', '/projects/:id'],
  ['/proposals', '/vote'],
  ['/proposals/:id', '/vote/:id'],
  ['/propose', '/vote/new'],
];

export default function App() {
  return (
    <>
      <ThemeSwitch />
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Account */}
        <Route path="/join" element={<Join />} />
        <Route path="/role" element={<Role />} />
        <Route path="/profile" element={<Index />} />
        <Route path="/profile/:address" element={<Index />} />
        <Route path="/avatar" element={<Face />} />

        {/* Production */}
        <Route path="/projects" element={<Runs />} />
        <Route path="/projects/new" element={<RunNew />} />
        <Route path="/projects/:id" element={<Run />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/tasks/new" element={<TaskNew />} />
        <Route path="/tasks/:id" element={<Task />} />

        {/* Protocol */}
        <Route path="/vote" element={<Proposals />} />
        <Route path="/vote/new" element={<Propose />} />
        <Route path="/vote/:id" element={<Proposal />} />
        <Route path="/roles" element={<Roles />} />

        {/* Pages that exist but are not filled yet */}
        {PLACEHOLDERS.map((page) => (
          <Route key={page.path} path={page.path} element={<UnderConstruction />} />
        ))}

        {/* Old addresses */}
        {MOVED.map(([from, to]) => (
          <Route key={from} path={from} element={<Moved to={to} />} />
        ))}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
