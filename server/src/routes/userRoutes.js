const express = require('express');

const {
  getUsers,
  getAgents,
  updateUserRole
} = require('../controllers/userController');

const {
  protect,
  restrictTo
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(restrictTo('admin'));

router.get('/', getUsers);

router.get('/agents', getAgents);

router.patch('/:id/role', updateUserRole);

module.exports = router;