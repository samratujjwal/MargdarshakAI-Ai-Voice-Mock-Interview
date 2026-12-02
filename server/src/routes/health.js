const express = require('express');
const router = express.Router();
router.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', day: 1 });
});
module.exports = router;
