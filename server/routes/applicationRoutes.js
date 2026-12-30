const express = require('express');
const ctrl = require('../controllers/applicationController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.get('/stats', ctrl.getStats); // must be declared before '/:id'

router.route('/').get(ctrl.getApplications).post(ctrl.createApplication);

router
  .route('/:id')
  .all(validateObjectId)
  .get(ctrl.getApplication)
  .put(ctrl.updateApplication)
  .delete(ctrl.deleteApplication);

module.exports = router;
