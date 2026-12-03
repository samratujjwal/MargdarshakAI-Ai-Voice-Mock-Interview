const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
router.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', uptimeSeconds: Math.floor(process.uptime()) });
});
module.exports = router;
