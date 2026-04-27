const express = require('express');
const path = require('path');
const compression = require('compression');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(morgan('dev')); // Logging
app.use(compression()); // Gzip compression
app.use(express.json()); // Support JSON-encoded bodies
app.use(express.urlencoded({ extended: true })); // Support URL-encoded bodies

// Serve static files from the current directory
// This allows accessing files like /dashboard instead of /dashboard.html
app.use(express.static(__dirname, {
    extensions: ['html', 'htm'],
    index: 'index.html',
    cacheControl: true,
    maxAge: '1d'
}));

// Specific route overrides (if any)
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'auth.html'));
});

// Fallback to index.html for Single Page Application behavior
// Only triggers if the file doesn't exist in the static folder
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Server
const server = app.listen(PORT, () => {
    console.clear();
    console.log('\x1b[38;5;33m%s\x1b[0m', '==============================================');
    console.log('\x1b[38;5;45m%s\x1b[0m', '   🛡️  SAFEREPORT PERMANENT LOCAL SERVER  🛡️');
    console.log('\x1b[38;5;33m%s\x1b[0m', '==============================================');
    console.log(`\x1b[32m%s\x1b[0m`, `  🚀 Server is live at: http://localhost:${PORT}`);
    console.log(`\x1b[90m%s\x1b[0m`, `  📂 Serving Folder:    ${__dirname}`);
    console.log(`\x1b[90m%s\x1b[0m`, `  🕒 Started at:        ${new Date().toLocaleTimeString()}`);
    console.log('\x1b[38;5;33m%s\x1b[0m', '==============================================');
    console.log('  Press Ctrl+C to stop the server\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});

