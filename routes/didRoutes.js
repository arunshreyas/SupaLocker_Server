const express = require("express");
const router = express.Router()
const didController = require('../controllers/didController')

// POST /api/did -> create DID
router.post('/', didController.createDID)
// GET /api/did -> list all DIDs
router.get('/', didController.listDIDs)
// GET /api/did/:did -> fetch a DID by id
router.get('/:did', didController.getDID)

module.exports = router
