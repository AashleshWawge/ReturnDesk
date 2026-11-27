const express = require('express');
const requestController = require('../controllers/requestController');

const router = express.Router();

router.get('/', requestController.listRequests);
router.post('/', requestController.createRequest);
router.get('/:id', requestController.getRequestById);
router.patch('/:id', requestController.updateRequest);
router.post('/:id/transition', requestController.transitionRequest);
router.delete('/:id', requestController.removeRequest);
router.post('/:id/notes', requestController.addNote);

module.exports = router;
