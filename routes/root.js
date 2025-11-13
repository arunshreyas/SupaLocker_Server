const express = require("express");
const router=express.Router();
const path= require("path");

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'index.html'));
});

router.get('/index', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'index.html'));
});

router.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'index.html'));
});

// Serve the demo page at /demo
router.get('/demo', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'signup_upload.html'));
});

// Serve the direct n8n webhook demo at /webhook-demo
router.get('/webhook-demo', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'n8n_webhook_demo.html'));
});

module.exports=router;