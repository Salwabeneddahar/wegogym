// Exercise routes: expose movement CRUD for client (public reads) and admin vault (mutations require admin).
const express = require('express');
const router = express.Router();
const exerciseController = require('../controllers/exerciseController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

// Public read endpoints (library/workout)
router.get('/exercises', exerciseController.list);
router.get('/exercises/:id', exerciseController.getById);

// Admin-only CRUD (also exposed under /admin/movements for clarity)
router.post('/exercises', requireAuth, requireAdmin, exerciseController.create);
router.put('/exercises/:id', requireAuth, requireAdmin, exerciseController.update);
router.delete('/exercises/:id', requireAuth, requireAdmin, exerciseController.remove);

router.get('/admin/movements', requireAuth, requireAdmin, exerciseController.list);
router.post('/admin/movements', requireAuth, requireAdmin, exerciseController.create);
router.put('/admin/movements/:id', requireAuth, requireAdmin, exerciseController.update);
router.delete('/admin/movements/:id', requireAuth, requireAdmin, exerciseController.remove);

module.exports = router;
