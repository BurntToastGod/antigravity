import { useState, useEffect } from 'react';

function Dashboard() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [showNotification, setShowNotification] = useState(false);

  useEffect(() => {
    // Show a welcome notification
    const timer = setTimeout(() => setShowNotification(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const navItems = [
    { name: 'Overview', icon: '🏠' },
    { name: 'Agentic Tools', icon: '🛠️' },
    { name: 'Project Missions', icon: '🚀' },
    { name: 'UI Components', icon: '🎨' },
    { name: 'Documentation', icon: '📖' },
  ];

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo">
          🚀 Antigravity
        </div>
        <nav className="nav-links">
          {navItems.map((item) => (
            <div
              key={item.name}
              className={`nav-item ${activeTab === item.name ? 'active' : ''}`}
              onClick={() => setActiveTab(item.name)}
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </div>
          ))}
        </nav>
        <div className="btn-primary" style={{ marginTop: 'auto', textAlign: 'center' }}>
          Connect Agent
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'Overview' && (
          <div className="animate-in">
            <section className="hero-card">
              <span className="tag">Level up your workflow</span>
              <h1 className="title">Mastering Antigravity</h1>
              <p className="subtitle">
                Welcome to your interactive training ground. Here you'll learn how to leverage my 
                autonomous coding, browsing, and terminal capabilities to build software faster.
              </p>
              <button className="btn-primary" onClick={() => setActiveTab('Agentic Tools')}>
                Explore Capabilities &rarr;
              </button>
            </section>

            <div className="grid-layout">
              <div className="card">
                <div className="card-icon">💻</div>
                <h3 className="card-title">Real-time Coding</h3>
                <p className="card-text">
                  I can refactor entire directories, fix bugs, and implement features with total project context.
                </p>
              </div>
              <div className="card">
                <div className="card-icon">🌐</div>
                <h3 className="card-title">Autonomous Web Access</h3>
                <p className="card-text">
                  I can search documentation, browse GitHub, and interact with web apps to gather intelligence.
                </p>
              </div>
              <div className="card">
                <div className="card-icon">⌨️</div>
                <h3 className="card-title">Terminal Execution</h3>
                <p className="card-text">
                  From running tests to deploying servers, I handle the shell so you can focus on architecture.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Agentic Tools' && (
          <div className="animate-in">
            <section className="hero-card">
              <h1 className="title">Agentic Toolset</h1>
              <p className="subtitle">
                These are the core tools I use to interact with your environment.
              </p>
            </section>
            
            <div className="grid-layout">
              <div className="card">
                <h3 className="card-title">File Operations</h3>
                <p className="card-text">
                  Precision editing with `replace_file_content` and workspace-wide searches with `grep_search`.
                </p>
                <div className="nav-item" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '13px' }}>
                  `npx antigravity-tools list-files`
                </div>
              </div>
              <div className="card">
                <h3 className="card-title">Browser Control</h3>
                <p className="card-text">
                  Deep interaction with websites via `open_browser_url` and `read_browser_page`.
                </p>
                 <div className="nav-item" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '13px' }}>
                  `browser_subagent --task "find documentation"`
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Project Missions' && (
          <div className="animate-in">
             <section className="hero-card">
              <h1 className="title">Active Missions</h1>
              <p className="subtitle">
                Try these prompts in the chat to see me in action!
              </p>
            </section>
            <div className="grid-layout" style={{ gridTemplateColumns: '1fr' }}>
              <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 className="card-title">Success: The Emerald Shift</h3>
                  <span className="tag" style={{ background: '#10b981', color: '#fff' }}>Completed</span>
                </div>
                <p className="card-text">
                  You successfully changed the theme! Now, let's add some intelligence. 
                </p>
              </div>
              <div className="card" style={{ borderLeft: '4px solid #3b82f6' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                   <h3 className="card-title">Mission 2: Interactive Data</h3>
                   <span className="tag" style={{ background: 'var(--warning-color)', color: '#000' }}>Active</span>
                </div>
                <p className="card-text">
                   Ask me: "Install `lucide-react` and add a new 'System Health' widget that shows real-time stats."
                </p>
              </div>
            </div>
          </div>
        )}

         {activeTab === 'UI Components' && (
          <div className="animate-in">
             <section className="hero-card">
              <h1 className="title">Component Library</h1>
              <p className="subtitle">
                Custom assets I've generated for this project.
              </p>
            </section>
             <div className="grid-layout">
                <div className="card" style={{ minHeight: '200px', justifyContent: 'center', alignItems: 'center', background: 'var(--gradient-1)' }}>
                   <h3 style={{ color: '#fff' }}>Premium Gradient Card</h3>
                </div>
                <div className="card" style={{ border: '2px dashed var(--border-color)', justifyContent: 'center', alignItems: 'center' }}>
                   <p className="card-text">New Component Slot</p>
                </div>
             </div>
          </div>
        )}
      </main>

      {showNotification && (
        <div 
          style={{
            position: 'fixed',
            bottom: '40px',
            right: '40px',
            background: 'var(--panel-bg)',
            backdropFilter: 'blur(12px)',
            border: '1px solid var(--accent-color)',
            padding: '20px 32px',
            borderRadius: '16px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            zIndex: 1000,
            animation: 'fadeIn 0.5s ease-out',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ fontWeight: '700', fontSize: '18px' }}>👋 Hello from Antigravity!</div>
          <div style={{ fontSize: '14px', color: '#9ca3af' }}>I'm ready to help you build something amazing.</div>
          <button 
            className="btn-primary" 
            style={{ padding: '8px 16px', fontSize: '12px' }}
            onClick={() => setShowNotification(false)}
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
