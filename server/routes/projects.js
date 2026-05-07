import { Router } from 'express';
import { all, get, run } from '../db.js';

const router = Router();

const colors = new Set(['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2']);
const statuses = new Set(['active', 'paused', 'completed']);

router.get('/', async (req, res, next) => {
  try {
    const projects = await all(
      `SELECT p.*,
        COUNT(t.id) AS task_count,
        SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS completed_count
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.user_id = ?
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const color = colors.has(req.body.color) ? req.body.color : '#2563eb';

    if (!name) {
      return res.status(400).json({ message: 'Project name is required.' });
    }

    const result = await run(
      'INSERT INTO projects (user_id, name, description, color) VALUES (?, ?, ?, ?)',
      [req.user.id, name, description, color]
    );
    const project = await get('SELECT * FROM projects WHERE id = ? AND user_id = ?', [result.id, req.user.id]);
    return res.status(201).json({ project });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const color = colors.has(req.body.color) ? req.body.color : '#2563eb';
    const status = statuses.has(req.body.status) ? req.body.status : 'active';

    if (!name) {
      return res.status(400).json({ message: 'Project name is required.' });
    }

    const result = await run(
      `UPDATE projects
       SET name = ?, description = ?, color = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [name, description, color, status, req.params.id, req.user.id]
    );

    if (!result.changes) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const project = await get('SELECT * FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return res.json({ project });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await run('DELETE FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!result.changes) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
