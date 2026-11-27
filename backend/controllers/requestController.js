const requestService = require('../services/requestService');

async function listRequests(req, res, next) {
  try {
    const result = await requestService.listRequests(req.query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function createRequest(req, res, next) {
  try {
    const created = await requestService.createRequest(req.body);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

async function getRequestById(req, res, next) {
  try {
    const request = await requestService.getRequestById(req.params.id);
    res.status(200).json({ data: request });
  } catch (err) {
    next(err);
  }
}

async function updateRequest(req, res, next) {
  try {
    const updated = await requestService.updateRequest(req.params.id, req.body);
    res.status(200).json({ data: updated });
  } catch (err) {
    next(err);
  }
}

async function transitionRequest(req, res, next) {
  try {
    const updated = await requestService.transitionRequest(req.params.id, req.body);
    res.status(200).json({ data: updated });
  } catch (err) {
    next(err);
  }
}

async function removeRequest(req, res, next) {
  try {
    const result = await requestService.removeRequest(req.params.id);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}

async function addNote(req, res, next) {
  try {
    const note = await requestService.addNote(req.params.id, req.body);
    res.status(201).json({ data: note });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listRequests,
  createRequest,
  getRequestById,
  updateRequest,
  transitionRequest,
  removeRequest,
  addNote,
};
