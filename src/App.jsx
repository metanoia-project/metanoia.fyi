import { Routes, Route } from 'react-router-dom';
import ThemeSwitch from './ThemeSwitch.jsx';
import Index from './pages/Index.jsx';
import Join from './pages/Join.jsx';
import Face from './pages/Face.jsx';
import BuilderNFT from './pages/BuilderNFT.jsx';
import Square from './pages/Square.jsx';
import Market from './pages/Market.jsx';
import Inhabitants from './pages/Inhabitants.jsx';
import Proposals from './pages/Proposals.jsx';
import Proposal from './pages/Proposal.jsx';
import Propose from './pages/Propose.jsx';
import Treasury from './pages/Treasury.jsx';
import Role from './pages/Role.jsx';
import Roles from './pages/Roles.jsx';
import Tasks from './pages/Tasks.jsx';
import TaskNew from './pages/TaskNew.jsx';
import Task from './pages/Task.jsx';
import Runs from './pages/Runs.jsx';
import RunNew from './pages/RunNew.jsx';
import Run from './pages/Run.jsx';
import Roadmap from './pages/Roadmap.jsx';

export default function App() {
  return (
    <>
      <ThemeSwitch />
      <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/u/:address" element={<Index />} />
      <Route path="/join" element={<Join />} />
      <Route path="/face" element={<Face />} />
      <Route path="/builderNFT" element={<BuilderNFT />} />
      <Route path="/square" element={<Square />} />
      <Route path="/market" element={<Market />} />
      <Route path="/inhabitants" element={<Inhabitants />} />
      <Route path="/role" element={<Role />} />
      <Route path="/roles" element={<Roles />} />
      <Route path="/runs" element={<Runs />} />
      <Route path="/runs/new" element={<RunNew />} />
      <Route path="/runs/:id" element={<Run />} />
      <Route path="/tasks" element={<Tasks />} />
      <Route path="/tasks/new" element={<TaskNew />} />
      <Route path="/tasks/:id" element={<Task />} />
      <Route path="/proposals" element={<Proposals />} />
      <Route path="/proposals/:id" element={<Proposal />} />
      <Route path="/propose" element={<Propose />} />
      <Route path="/treasury" element={<Treasury />} />
      <Route path="/roadmap" element={<Roadmap />} />
    </Routes>
    </>
  );
}
