'use strict';

const router = require('express').Router();
const db = require('../database');
const { auth, admin } = require('../middleware');
const { createEventService } = require('../services/eventAdmin');

const events = createEventService(db);
router.use(auth, admin);

router.get('/', (req, res, next) => {
  try {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    const result = events.list({ page, limit, query: req.query.q || '' });
    return res.json(result);
  } catch (error) { return next(error); }
});

router.post('/', (req, res, next) => {
  try {
    const event = events.create(req.body || {});
    return res.status(201).json({ event });
  } catch (error) { return next(error); }
});

router.put('/:id', (req, res, next) => {
  try {
    const event = events.updateById(Number(req.params.id), req.body || {});
    return res.json({ event });
  } catch (error) { return next(error); }
});

router.delete('/:id', (req, res, next) => {
  try {
    return res.json(events.remove(Number(req.params.id)));
  } catch (error) { return next(error); }
});

module.exports = router;
