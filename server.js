import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());

// SERVE STATIC FILES (Requirement: 100pts Front-End)
// This serves index.html, about.html, and app.html automatically from 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Supabase Setup (Requirement: Connection - 25pts)
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

/**
 * API Endpoint 1: Retrieve from Database (Requirement: 25pts)
 */
app.get('/api/watchlist', async (req, res) => {
    try {
        const { data, error } = await supabase.from('watchlist').select('*');
        if (error) throw error;
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'DB Error', details: err.message });
    }
});

/**
 * API Endpoint 2: External API + Manipulation (Requirement: 25pts)
 */
app.get('/api/stock/:symbol', async (req, res) => {
    const { symbol } = req.params;
    const alphaKey = process.env.ALPHA_VANTAGE_KEY;
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${alphaKey}`;

    try {
        const response = await fetch(url);
        const json = await response.json();

        if (json['Note']) {
            return res.status(429).json({ error: "Rate limit reached. Wait 60s." });
        }

        const quote = json['Global Quote'];
        if (!quote || !quote['05. price']) {
            return res.status(404).json({ error: "Stock not found" });
        }

        // MANIPULATION: Preparing clean data for your JS Library (Chart.js)
        res.json({
            ticker: quote['01. symbol'],
            price: parseFloat(quote['05. price']).toFixed(2),
            change: quote['09. change']
        });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log(`✅ Server is live! http://localhost:${PORT}`);
});