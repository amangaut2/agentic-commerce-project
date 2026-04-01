const { Router } = require('express');
const { startSession } = require('../services/tokenService');

const router = Router();

// POST /session/start
router.post('/start', (req, res) => {
  const session = startSession();
  res.status(201).json({
    sessionToken: session.sessionToken,
    flowStep: session.flowStep,
    createdAt: session.createdAt
  });
});

module.exports = router;
