import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import SiteSettings from './SiteSettings.jsx';
import Footer from './Footer.jsx';
import Index from './pages/Index.jsx';
import Items from './pages/Items.jsx';
import RoomBuilder from './pages/RoomBuilder.jsx';
import Settings from './pages/Settings.jsx';
import Notifications from './pages/Notifications.jsx';
import Wallet from './pages/Wallet.jsx';
import AvatarPlayground from './pages/AvatarPlayground.jsx';
import Join from './pages/Join.jsx';
import Face from './pages/Face.jsx';
import AvatarPreview from './pages/AvatarPreview.jsx';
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
import Roadmap from './pages/Roadmap.jsx';
import UnderConstruction from './pages/UnderConstruction.jsx';
import Legacy from './pages/Legacy.jsx';
import Marketplace from './pages/Marketplace.jsx';
import Treasury from './pages/Treasury.jsx';
import ProtocolHome from './pages/ProtocolHome.jsx';
import Members from './pages/Members.jsx';
import Whitepaper from './pages/Whitepaper.jsx';
import Values from './pages/Values.jsx';
import { PLACEHOLDERS } from './sections.js';

// Dev-only design page; lazy so it and its fonts never reach the production bundle.
const Design = import.meta.env.DEV ? lazy(() => import('./pages/Design.jsx')) : null;

// Everyone lands on the v3 home page (particles, manifesto); decisions 0009, 0010.
function Home() {
  return <Legacy file="index.html" title="Μετάνοια" />;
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
  ['/roadmap', '/docs/roadmap'],
];

export default function App() {
  return (
    <>
      <SiteSettings />
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Account */}
        <Route path="/join" element={<Join />} />
        <Route path="/role" element={<Role />} />
        <Route path="/profile" element={<Index />} />
        <Route path="/profile/:address" element={<Index />} />
        <Route path="/avatar" element={<Face />} />
        <Route path="/items" element={<Items />} />
        <Route path="/room" element={<RoomBuilder />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/wallet" element={<Wallet />} />
        {import.meta.env.DEV ? <Route path="/avatar-preview" element={<AvatarPreview />} /> : null}
        {import.meta.env.DEV ? <Route path="/design" element={<Suspense fallback={null}><Design /></Suspense>} /> : null}

        {/* Production */}
        <Route path="/projects" element={<Runs />} />
        <Route path="/projects/new" element={<RunNew />} />
        <Route path="/projects/:id" element={<Run />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/market" element={<Marketplace />} />
        <Route path="/treasury" element={<Treasury />} />
        <Route path="/protocol" element={<ProtocolHome />} />
        <Route path="/members" element={<Members />} />
        <Route path="/docs" element={<Whitepaper />} />
        <Route path="/docs/values" element={<Values />} />
        <Route path="/tasks/new" element={<TaskNew />} />
        <Route path="/tasks/:id" element={<Task />} />

        {/* Art: pages of the old v3 site */}
        <Route path="/iacta" element={<Legacy file="iacta.html" title="Iacta" />} />
        <Route path="/sonus" element={<Legacy file="sonus.html" title="Sonus" />} />
        <Route path="/anima" element={<Legacy file="anima.html" title="Anima" />} />

        {/* Protocol */}
        <Route path="/vote" element={<Proposals />} />
        <Route path="/vote/new" element={<Propose />} />
        <Route path="/vote/:id" element={<Proposal />} />
        <Route path="/roles" element={<Roles />} />
        <Route path="/avatar-playground" element={<AvatarPlayground />} />

        {/* Docs */}
        <Route path="/docs/roadmap" element={<Roadmap />} />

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
      <Footer />
    </>
  );
}
