const express = require("express");
const router = express.Router();
const credentialController = require("../controllers/credentialController");    
const multer = require('multer');
const upload = multer({ limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/', credentialController.createCredential)
router.post('/upload', upload.single('file'), credentialController.uploadDocument)

// GET ALL must come BEFORE GET BY DID
router.get('/', credentialController.getAllCredentials)
router.get('/:ownerDID', credentialController.getCredentials)


module.exports = router
