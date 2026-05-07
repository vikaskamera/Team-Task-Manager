import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  LogOut,
  Plus,
  Search,
  Trash2,
  UserRound
} from 'lucide-react';

const API_URL = '/api';
const colors = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2'];
const emptyProject = { name: '', description: '', color: colors[0], status: 'active' };
const emptyTask = {
  title: '',
  description: '',
  project_id: '',
  assignee: '',
  priority: 'medium',
  status: 'todo',
  due_date: ''
};

function titleCase(value) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isOverdue(task) {
  if (!task.due_date || task.status === 'done') return false;
  return task.due_date < new Date().toISOString().slice(0, 10);
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [taskForm, setTaskForm] = useState(emptyTask);
  const [filters, setFilters] = useState({ search: '', project: 'all', status: 'all', priority: 'all' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(Boolean(token));

  async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed.' }));
      throw new Error(error.message || 'Request failed.');
    }

    if (response.status === 204) return null;
    return response.json();
  }

  async function loadData() {
    if (!token) return;
    setLoading(true);
    try {
      const [me, projectData, taskData, dashboardData] = await Promise.all([
        request('/auth/me'),
        request('/projects'),
        request('/tasks'),
        request('/dashboard')
      ]);
      setUser(me.user);
      setProjects(projectData.projects);
      setTasks(taskData.tasks);
      setDashboard(dashboardData);
      setMessage('');
    } catch (error) {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  const filteredTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesSearch =
        !search ||
        task.title.toLowerCase().includes(search) ||
        task.description.toLowerCase().includes(search) ||
        task.assignee.toLowerCase().includes(search);
      const matchesProject = filters.project === 'all' || String(task.project_id) === filters.project;
      const matchesStatus = filters.status === 'all' || task.status === filters.status;
      const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
      return matchesSearch && matchesProject && matchesStatus && matchesPriority;
    });
  }, [tasks, filters]);

  async function submitAuth(event) {
    event.preventDefault();
    setAuthError('');
    try {
      const body = authMode === 'login' ? { email: authForm.email, password: authForm.password } : authForm;
      const data = await fetch(`${API_URL}/auth/${authMode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(async (response) => {
        if (!response.ok) {
          const error = await response.json().catch(() => ({ message: 'Authentication failed.' }));
          throw new Error(error.message);
        }
        return response.json();
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setUser(data.user);
    } catch (error) {
      setAuthError(error.message);
    }
  }

  async function createProject(event) {
    event.preventDefault();
    try {
      await request('/projects', { method: 'POST', body: JSON.stringify(projectForm) });
      setProjectForm(emptyProject);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateProject(project, patch) {
    try {
      await request(`/projects/${project.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...project, ...patch })
      });
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteProject(id) {
    try {
      await request(`/projects/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function createTask(event) {
    event.preventDefault();
    try {
      await request('/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
      setTaskForm({ ...emptyTask, project_id: taskForm.project_id });
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function setTaskStatus(task, status) {
    try {
      await request(`/tasks/${task.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteTask(id) {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }

  if (!token) {
    return (
      <main className="auth-page">
        <section className="auth-panel">
          <div>
            <div className="brand-mark">
              <ClipboardList size={26} />
            </div>
            <h1>Team Task Manager</h1>
            <p>Plan project work, track ownership, and keep priorities visible.</p>
          </div>

          <form onSubmit={submitAuth} className="auth-form">
            <div className="tabs">
              <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>
                Sign in
              </button>
              <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>
                Register
              </button>
            </div>
            {authMode === 'register' && (
              <label>
                Name
                <input value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} />
              </label>
            )}
            <label>
              Email
              <input type="email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
            </label>
            <label>
              Password
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
              />
            </label>
            {authError && <p className="error">{authError}</p>}
            <button className="primary" type="submit">
              {authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="logo-row">
          <div className="brand-mark small">
            <ClipboardList size={20} />
          </div>
          <span>Team Task Manager</span>
        </div>
        <nav>
          <a href="#dashboard">
            <BarChart3 size={18} /> Dashboard
          </a>
          <a href="#projects">
            <FolderKanban size={18} /> Projects
          </a>
          <a href="#tasks">
            <CheckCircle2 size={18} /> Tasks
          </a>
        </nav>
        <button className="logout" onClick={logout}>
          <LogOut size={18} /> Sign out
        </button>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>Today&apos;s Team Board</h1>
          </div>
          <div className="user-pill">
            <UserRound size={18} />
            {user?.name}
          </div>
        </header>

        {message && <div className="notice">{message}</div>}
        {loading ? (
          <div className="empty-state">Loading workspace...</div>
        ) : (
          <>
            <section id="dashboard" className="stats-grid">
              <Stat icon={<FolderKanban />} label="Active projects" value={dashboard?.summary?.active_projects || 0} />
              <Stat icon={<ClipboardList />} label="Open tasks" value={dashboard?.summary?.open_tasks || 0} />
              <Stat icon={<CalendarClock />} label="Overdue" value={dashboard?.summary?.overdue_tasks || 0} />
              <Stat icon={<CheckCircle2 />} label="Completed" value={dashboard?.summary?.completed_tasks || 0} />
            </section>

            <section className="content-grid">
              <div id="projects" className="panel">
                <div className="panel-title">
                  <h2>Projects</h2>
                  <span>{projects.length}</span>
                </div>
                <form className="stack-form" onSubmit={createProject}>
                  <input
                    placeholder="Project name"
                    value={projectForm.name}
                    onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })}
                  />
                  <textarea
                    placeholder="Short description"
                    value={projectForm.description}
                    onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })}
                  />
                  <div className="swatches">
                    {colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Use color ${color}`}
                        className={projectForm.color === color ? 'selected' : ''}
                        style={{ '--swatch': color }}
                        onClick={() => setProjectForm({ ...projectForm, color })}
                      />
                    ))}
                  </div>
                  <button className="primary" type="submit">
                    <Plus size={16} /> Add project
                  </button>
                </form>

                <div className="project-list">
                  {projects.map((project) => (
                    <article className="project-card" key={project.id}>
                      <span className="project-color" style={{ background: project.color }} />
                      <div>
                        <h3>{project.name}</h3>
                        <p>{project.description || 'No description'}</p>
                        <small>
                          {project.completed_count || 0}/{project.task_count || 0} tasks complete
                        </small>
                      </div>
                      <select value={project.status} onChange={(event) => updateProject(project, { status: event.target.value })}>
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                      </select>
                      <button className="icon danger" aria-label="Delete project" onClick={() => deleteProject(project.id)}>
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))}
                </div>
              </div>

              <div id="tasks" className="panel wide">
                <div className="panel-title">
                  <h2>Tasks</h2>
                  <span>{filteredTasks.length}</span>
                </div>
                <form className="task-form" onSubmit={createTask}>
                  <input
                    placeholder="Task title"
                    value={taskForm.title}
                    onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
                  />
                  <select value={taskForm.project_id} onChange={(event) => setTaskForm({ ...taskForm, project_id: event.target.value })}>
                    <option value="">Project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Assignee"
                    value={taskForm.assignee}
                    onChange={(event) => setTaskForm({ ...taskForm, assignee: event.target.value })}
                  />
                  <select value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <input type="date" value={taskForm.due_date} onChange={(event) => setTaskForm({ ...taskForm, due_date: event.target.value })} />
                  <textarea
                    placeholder="Details"
                    value={taskForm.description}
                    onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
                  />
                  <button className="primary" type="submit">
                    <Plus size={16} /> Add task
                  </button>
                </form>

                <div className="filters">
                  <label className="search-box">
                    <Search size={16} />
                    <input
                      placeholder="Search tasks"
                      value={filters.search}
                      onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                    />
                  </label>
                  <select value={filters.project} onChange={(event) => setFilters({ ...filters, project: event.target.value })}>
                    <option value="all">All projects</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                    <option value="all">All statuses</option>
                    <option value="todo">Todo</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                  <select value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
                    <option value="all">All priorities</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="task-list">
                  {filteredTasks.length === 0 && <div className="empty-state">No tasks match this view.</div>}
                  {filteredTasks.map((task) => (
                    <article className={`task-row ${isOverdue(task) ? 'overdue' : ''}`} key={task.id}>
                      <div className="task-main">
                        <span className="project-dot" style={{ background: task.project_color }} />
                        <div>
                          <h3>{task.title}</h3>
                          <p>{task.description || task.project_name}</p>
                          <small>
                            {task.project_name} {task.assignee ? `- ${task.assignee}` : ''} {task.due_date ? `- Due ${task.due_date}` : ''}
                          </small>
                        </div>
                      </div>
                      <span className={`priority ${task.priority}`}>{titleCase(task.priority)}</span>
                      <select value={task.status} onChange={(event) => setTaskStatus(task, event.target.value)}>
                        <option value="todo">Todo</option>
                        <option value="in_progress">In progress</option>
                        <option value="done">Done</option>
                      </select>
                      <button className="icon danger" aria-label="Delete task" onClick={() => deleteTask(task.id)}>
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

function Stat({ icon, label, value }) {
  return (
    <article className="stat-card">
      <div>{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default App;
