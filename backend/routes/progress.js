const express = require('express');
const router = express.Router();
const { getProgress, getResult, deleteResult } = require('../controllers/progressController');
const { checkAuth } = require('../middleware/auth');

router.get('/', checkAuth, getProgress);
router.get('/:id', checkAuth, getResult);
router.delete('/:id', checkAuth, deleteResult);

module.exports = router;
