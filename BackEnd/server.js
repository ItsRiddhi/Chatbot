const path = require('path');
require('dotenv').config();
const app = require('./src/app');

// Log environment check
console.log('API Key available:', !!process.env.GEMINI_API_KEY);

app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
});