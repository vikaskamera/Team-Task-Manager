import { Router } from 'express';
import { all, get, run } from '../db.js';

const router = Router();

const priorities = new Set(['low', 'medium', 'high']);
const statuses = new Set(['todo', 'in_progress', 'done']);

async function ownsProject(userId, projectId) {
  return get('SELECT id FROM projects WHERE id = ? AND user_id = ?', [projectId, userId]);
}

router.get('/', async (req, res, next) => {
  try {
    const tasks = await all(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.user_id = ?
       ORDER BY
        CASE t.status WHEN 'todo' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
        CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        COALESCE(t.due_date, '9999-12-31') ASC`,
      [req.user.id]
    );
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const assignee = String(req.body.assignee || '').trim();
    const projectId = Number(req.body.project_id);
    const priority = priorities.has(req.body.priority) ? req.body.priority : 'medium';
    const status = statuses.has(req.body.status) ? req.body.status : 'todo';
    const dueDate = req.body.due_date || null;

    if (!title || !projectId) {
      return res.status(400).json({ message: 'Task title and project are required.' });
    }

    if (!(await ownsProject(req.user.id, projectId))) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const result = await run(
      `INSERT INTO tasks (user_id, project_id, title, description, assignee, priority, status, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, projectId, title, description, assignee, priority, status, dueDate]
    );
    const task = await get(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = ? AND t.user_id = ?`,
      [result.id, req.user.id]
    );
    return res.status(201).json({ task });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const assignee = String(req.body.assignee || '').trim();
    const projectId = Number(req.body.project_id);
    const priority = priorities.has(req.body.priority) ? req.body.priority : 'medium';
    const status = statuses.has(req.body.status) ? req.body.status : 'todo';
    const dueDate = req.body.due_date || null;

    if (!title || !projectId) {
      return res.status(400).json({ message: 'Task title and project are required.' });
    }

    if (!(await ownsProject(req.user.id, projectId))) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    await run(
      `UPDATE tasks
       SET project_id = ?, title = ?, description = ?, assignee = ?, priority = ?, status = ?, due_date = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [projectId, title, description, assignee, priority, status, dueDate, req.params.id, req.user.id]
    );
    const task = await get(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    return res.json({ task });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const status = statuses.has(req.body.status) ? req.body.status : null;
    if (!status) {
      return res.status(400).json({ message: 'Valid status is required.' });
    }

    const result = await run(
      'UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [status, req.params.id, req.user.id]
    );
    if (!result.changes) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    const task = await get(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    return res.json({ task });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!result.changes) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
