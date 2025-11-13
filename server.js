require('dotenv').config();
const express = require("express");
const app = express();
const PORT = process.env.PORT || 3500;
const path = require("path")
const { logger, logEvents } = require('./middleware/logger')
const errorHandler = require('./middleware/errorHandler')
const connectDB = require('./config/dbConn');
const mongoose = require('mongoose');
app.use(logger)
app.use(errorHandler)

connectDB()

// body parsers
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: false, limit: '50mb' }))

app.use(express.static(path.join(__dirname,"public")))

// mount routes for '/', '/index', '/index.html'
app.use('/', require('./routes/root'))

// API routes
app.use('/did', require('./routes/didRoutes'))
app.use('/credentials', require('./routes/credRoutes'))

// Demo page route - serves the signup & upload UI
app.get('/demo', (req, res) => {
  return res.sendFile(path.join(__dirname, 'views', 'signup_upload.html'))
})

// Alias upload endpoint expected by the demo HTML: /credential/upload
// This forwards to the same controller as /credentials/upload without changing frontend JS
const multer = require('multer')
const credentialController = require('./controllers/credentialController')
const upload = multer({ limits: { fileSize: 50 * 1024 * 1024 } })
app.post('/credential/upload', upload.single('file'), credentialController.uploadDocumentBinary)

// 404 handler (Express 5: avoid bare "*"; use no-path middleware)
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'views', '404.html'))
})
mongoose.connection.once('open', () => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    })
})
mongoose.connection.on('error', (err) => {
    console.log(err);
    logEvents(`${err.no}: ${err.code}\t${err.syscall}\t${err.hostname}`, 'mongoErrLog.log');
})




