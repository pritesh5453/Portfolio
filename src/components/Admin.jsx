import { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, FolderOpen, Image, Inbox, LockKeyhole, LogOut, Plus, RefreshCw, Save, Upload } from 'lucide-react';
import portrait from '../assets/images/portrait.webp';
import './admin.css';

const sections = [
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'media', label: 'Images & CV', icon: Image },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
];
const categories = {
  Operations: { theme: 'lime', visual: 'inventory' },
  Logistics: { theme: 'blue', visual: 'route' },
  Consumer: { theme: 'green', visual: 'impact' },
  Events: { theme: 'purple', visual: 'tickets' },
};
const imageTypes = 'image/png,image/jpeg,image/webp';
const maxFileSize = 4 * 1024 * 1024;

async function adminRequest(key, action, { params, ...options } = {}) {
  const query = new URLSearchParams({ action, ...params });
  const headers = new Headers(options.headers);
  if (key) headers.set('Authorization', `Bearer ${key}`);
  const response = await fetch(`/api/portfolio?${query}`, {
    signal: AbortSignal.timeout(30000),
    ...options,
    headers,
    cache: 'no-store',
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'The request could not be completed.');
  return result;
}

function upload(key, kind, file) {
  if (file.size > maxFileSize) throw new Error('Choose a file up to 4 MiB.');
  return adminRequest(key, 'upload', { method: 'POST', params: { kind }, body: file });
}

function Editor({ content, save, adminKey }) {
  const [draft, setDraft] = useState(() => content.projects[0] ?? null);
  const [otherNames, setOtherNames] = useState(content.otherProjects.join('\n'));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  function pickProject(id) {
    setDraft(content.projects.find(project => project.id === id) ?? null);
    setFeedback('');
  }

  function addProject() {
    setDraft({
      id: crypto.randomUUID(), title: '', type: '', category: 'Operations',
      description: '', stack: [], highlights: [], image: '', ...categories.Operations,
    });
    setFeedback('');
  }

  function field(name, value) {
    setDraft(current => ({ ...current, [name]: value, ...(name === 'category' ? categories[value] : {}) }));
  }

  async function updateImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setFeedback('');
    try {
      const { url } = await upload(adminKey, 'image', file);
      field('image', url);
      setFeedback('Image uploaded. Save the project to show it on the portfolio.');
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateContent(next, success) {
    setBusy(true);
    setFeedback('');
    try {
      const result = await save(next);
      setFeedback(success);
      return result;
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
    return null;
  }

  async function saveProject(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const project = {
      ...draft,
      stack: fields.get('stack').split(',').map(value => value.trim()).filter(Boolean),
      highlights: fields.get('highlights').split('\n').map(value => value.trim()).filter(Boolean),
    };
    const updated = content.projects.some(item => item.id === project.id)
      ? content.projects.map(item => item.id === project.id ? project : item)
      : [...content.projects, project];
    const result = await updateContent({ ...content, projects: updated }, 'Project saved.');
    if (result) setDraft(result.projects.find(item => item.id === project.id));
  }

  async function removeProject() {
    if (!window.confirm(`Remove ${draft.title} from the portfolio?`)) return;
    const result = await updateContent({
      ...content, projects: content.projects.filter(project => project.id !== draft.id),
    }, 'Project removed.');
    if (result) setDraft(result.projects[0] ?? null);
  }

  async function saveOtherProjects(event) {
    event.preventDefault();
    const result = await updateContent({
      ...content, otherProjects: otherNames.split('\n').map(value => value.trim()).filter(Boolean),
    }, 'Additional project names saved.');
    if (result) setOtherNames(result.otherProjects.join('\n'));
  }

  const storedProject = content.projects.some(project => project.id === draft?.id);

  return (
    <div className="admin-projects">
      <div className="admin-section-heading">
        <div><h2>Projects</h2><p>Edit the project cards shown on your portfolio.</p></div>
        <button className="button button-secondary" type="button" onClick={addProject} disabled={busy}><Plus size={17} /> Add project</button>
      </div>
      <div className="admin-card admin-select">
        <label>Project
          <select value={storedProject ? draft.id : ''} onChange={event => pickProject(event.target.value)} disabled={busy}>
            <option value="">{draft && !storedProject ? 'New project' : 'Choose a project'}</option>
            {content.projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
          </select>
        </label>
      </div>
      {draft && (
        <form className="admin-card admin-form" key={draft.id} onSubmit={saveProject}>
          <fieldset disabled={busy}>
            <div className="admin-fields">
              <label>Title<input value={draft.title} onChange={event => field('title', event.target.value)} maxLength={120} required /></label>
              <label>Category
                <select value={draft.category} onChange={event => field('category', event.target.value)}>
                  {Object.keys(categories).map(category => <option key={category}>{category}</option>)}
                </select>
              </label>
            </div>
            <label>Project type<input value={draft.type} onChange={event => field('type', event.target.value)} maxLength={100} required /></label>
            <label>Description<textarea value={draft.description} onChange={event => field('description', event.target.value)} maxLength={700} rows={3} required /></label>
            <label>Technologies<input name="stack" defaultValue={draft.stack.join(', ')} placeholder="Flutter, Dart, Firebase" /></label>
            <label>Highlights, one per line<textarea name="highlights" defaultValue={draft.highlights.join('\n')} rows={3} /></label>
            <div className="admin-image-edit">
              {draft.image && <img src={draft.image} alt="Project preview" />}
              <label>Project image
                <input type="file" accept={imageTypes} onChange={updateImage} />
              </label>
              {draft.image && <button type="button" className="text-button" onClick={() => field('image', '')}>Use default illustration</button>}
            </div>
            <div className="admin-actions">
              <button className="button button-primary" type="submit"><Save size={17} /> Save project</button>
              {storedProject && <button type="button" className="button admin-remove" onClick={removeProject}>Remove project</button>}
            </div>
          </fieldset>
        </form>
      )}
      <form className="admin-card admin-form" onSubmit={saveOtherProjects}>
        <label>Additional project names, one per line
          <textarea rows={4} value={otherNames} onChange={event => setOtherNames(event.target.value)} disabled={busy} />
        </label>
        <button className="button button-secondary" type="submit" disabled={busy}>Save names</button>
      </form>
      <p className="admin-status" role="status">{busy ? 'Working…' : feedback}</p>
    </div>
  );
}

function Media({ content, save, adminKey }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function updateMedia(kind, file) {
    if (!file) return;
    setBusy(true);
    setFeedback('');
    try {
      const { url } = await upload(adminKey, kind, file);
      if (kind === 'image') await save({ ...content, portrait: url });
      setFeedback(kind === 'cv' ? 'CV uploaded. The portfolio link will open the latest PDF.' : 'Portrait updated.');
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  function fileChange(kind, event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    updateMedia(kind, file);
  }

  return (
    <>
      <div className="admin-section-heading"><div><h2>Images &amp; CV</h2><p>Update the portrait and CV shown on the public site.</p></div></div>
      <div className="admin-media-grid">
        <article className="admin-card admin-form">
          <img className="admin-portrait" src={content.portrait || portrait} alt="Current portrait" />
          <label>Upload portrait<input type="file" accept={imageTypes} disabled={busy} onChange={event => fileChange('image', event)} /></label>
          <p>PNG, JPEG, or WebP · up to 4 MiB</p>
        </article>
        <article className="admin-card admin-form">
          <FileText className="admin-file-icon" size={38} aria-hidden="true" />
          <label>Upload CV<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event => fileChange('cv', event)} /></label>
          <p>PDF · up to 4 MiB</p>
          <a className="text-button" href="/api/resume" target="_blank" rel="noopener noreferrer">View current CV <ArrowUpRight size={16} /></a>
        </article>
      </div>
      <p className="admin-status" role="status">{busy ? 'Uploading…' : feedback}</p>
    </>
  );
}

function Messages({ adminKey }) {
  const [inbox, setInbox] = useState({ messages: [], cursor: null });
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminRequest(adminKey, 'inbox', { signal: controller.signal })
      .then(setInbox)
      .catch(error => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPending(false);
      });
    return () => controller.abort();
  }, [adminKey, reload]);

  async function loadMore() {
    setPending(true);
    setError('');
    try {
      const page = await adminRequest(adminKey, 'inbox', { params: { cursor: inbox.cursor } });
      setInbox(current => ({ ...page, messages: [...current.messages, ...page.messages] }));
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="admin-section-heading">
        <div><h2>Inbox</h2><p>Messages from the portfolio’s Let’s talk form.</p></div>
        <button className="button button-secondary" type="button" disabled={pending} onClick={() => { setPending(true); setError(''); setReload(reload + 1); }}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>
      {inbox.messages.length === 0 && !pending && !error && <p className="admin-card admin-empty">No messages yet.</p>}
      <ul className="admin-inbox">
        {inbox.messages.map(message => (
          <li className="admin-card admin-message" key={message.id}>
            <div><h3>{message.name}</h3><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></div>
            <p>{message.message}</p>
            {(message.email || message.phone) && (
              <dl className="admin-message-contact">
                {message.email && <div><dt>Email</dt><dd>{message.email}</dd></div>}
                {message.phone && <div><dt>Phone</dt><dd>{message.phone}</dd></div>}
              </dl>
            )}
          </li>
        ))}
      </ul>
      {inbox.cursor && <button className="button button-secondary" type="button" onClick={loadMore} disabled={pending}>Load more</button>}
      <p className="admin-status" role="status">{pending ? 'Loading messages…' : error}</p>
    </>
  );
}

export default function Admin() {
  const [mode, setMode] = useState(null);
  const [login, setLogin] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [section, setSection] = useState('projects');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const passwordMode = mode === 'password';

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function restoreSession() {
      let nextMode = 'key';
      try {
        const auth = await adminRequest(null, 'auth', { signal });
        nextMode = auth.mode;
        if (auth.signedIn) setWorkspace(await adminRequest(null, 'admin', { signal }));
      } catch (error) {
        if (!signal.aborted) setError(error.message);
      } finally {
        if (!signal.aborted) setMode(nextMode);
      }
    }

    restoreSession();
    return () => controller.abort();
  }, []);

  async function signIn(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') || '');
    const key = passwordMode ? null : password.trim();
    setLoading(true);
    setError('');
    try {
      if (passwordMode) {
        await adminRequest(null, 'login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: fields.get('id'), password }),
        });
      }
      setWorkspace(await adminRequest(key, 'admin'));
      setLogin(key);
      form.reset();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function save(content) {
    const result = await adminRequest(login, 'save', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, version: workspace.version }),
    });
    setWorkspace(result);
    return result.content;
  }

  async function signOut() {
    setLoading(true);
    setError('');
    try {
      if (passwordMode) await adminRequest(null, 'logout', { method: 'POST' });
      setLogin(null);
      setWorkspace(null);
      setSection('projects');
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <a href="/" className="admin-brand"><span className="brand-mark" aria-hidden="true">pp</span> Portfolio admin</a>
        <div className="admin-actions">
          <a className="button button-secondary" href="/" target="_blank" rel="noopener noreferrer">View site <ArrowUpRight size={16} /></a>
          {workspace && <button type="button" className="icon-button" onClick={signOut} aria-label="Sign out" disabled={loading}><LogOut size={18} /></button>}
        </div>
      </header>
      {!workspace ? (
        <main className="admin-login">
          <form className="admin-card admin-form" onSubmit={signIn}>
            <div className="detail-icon"><LockKeyhole size={21} /></div>
            <h1>Sign in</h1>
            {!mode ? <p role="status">Checking sign-in…</p> : (
              <>
                <p>{passwordMode ? 'Use your ID and password to manage the portfolio.' : 'Use your admin key to manage the portfolio.'}</p>
                {passwordMode && (
                  <label>Admin ID
                    <input name="id" autoComplete="username" maxLength={64} required />
                  </label>
                )}
                <label>{passwordMode ? 'Password' : 'Admin key'}
                  <input name="password" type="password" autoComplete="current-password" maxLength={passwordMode ? 256 : 64} required />
                </label>
                <button className="button button-primary" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
              </>
            )}
            <p className="admin-status" role="status">{error}</p>
          </form>
        </main>
      ) : (
        <div className="admin-layout">
          <nav className="admin-nav" aria-label="Admin sections">
            {sections.map(({ id, label, icon }) => {
              const Icon = icon;
              return <button type="button" aria-pressed={section === id} onClick={() => setSection(id)} key={id}><Icon size={18} />{label}</button>;
            })}
          </nav>
          <main className="admin-workspace">
            {error && <p className="admin-status" role="status">{error}</p>}
            {section === 'projects' && <Editor content={workspace.content} save={save} adminKey={login} />}
            {section === 'media' && <Media content={workspace.content} save={save} adminKey={login} />}
            {section === 'inbox' && <Messages adminKey={login} />}
          </main>
        </div>
      )}
    </div>
  );
}
