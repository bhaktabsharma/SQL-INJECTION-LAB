import { Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import LabView from "./pages/LabView";

export default function App() {
  return (
    <div className="min-h-screen">
      <nav className="border-b border-surface-700 bg-surface-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center gap-2">
          <Link to="/" className="font-semibold text-ink-100 flex items-center gap-2">
            <span className="text-signal-teal">◆</span> SQLi Lab
          </Link>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/lab/:id" element={<LabView />} />
      </Routes>
    </div>
  );
}
