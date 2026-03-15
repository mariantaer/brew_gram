const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('../client')); // Serve frontend

// Routes
app.use('/api/auth', authRoutes);

// Test route
app.get('/', (req, res) => res.send('BrewGram API Running 🚀'));

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});