import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import "./Workspace.css";

export default function Layout({ children }) {
  return (
    <div className="pms-workspace">
      <a className="pms-skip" href="#workspace-content">Skip to content</a>
      <Navbar />
      <Sidebar />
      <main id="workspace-content" className="pms-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
