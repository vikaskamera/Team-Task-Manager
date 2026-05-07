import { Router } from 'express';
import { all, get } from '../db.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const summary = await get(
      `SELECT
        (SELECT COUNT(*) FROM projects WHERE user_id = ? AND status = 'active') AS active_projects,
        (SELECT COUNT(*) FROM tasks WHERE user_id = ? AND status != 'done') AS open_tasks,
        (SELECT COUNT(*) FROM tasks WHERE user_id = ? AND status = 'done') AS completed_tasks,
        (SELECT COUNT(*) FROM tasks WHERE user_id = ? AND status != 'done' AND due_date < DATE('now')) AS overdue_tasks`,
      [req.user.id, req.user.id, req.user.id, req.user.id]
    );

    const upcoming = await all(
      `SELECT t.*, p.name AS project_name, p.color AS project_color
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.user_id = ? AND t.status != 'done'
       ORDER BY COALESCE(t.due_date, '9999-12-31') ASC
       LIMIT 6`,
      [req.user.id]
    );

    const workload = await all(
      `SELECT COALESCE(NULLIF(assignee, ''), 'Unassigned') AS assignee, COUNT(*) AS total
       FROM tasks
       WHERE user_id = ? AND status != 'done'
       GROUP BY COALESCE(NULLIF(assignee, ''), 'Unassigned')
       ORDER BY total DESC
       LIMIT 5`,
      [req.user.id]
    );

    res.json({ summary, upcoming, workload });
  } catch (error) {
    next(error);
  }
});

export default router;
