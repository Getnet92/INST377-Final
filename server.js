import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables from .env (for local dev)
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Middleware
app.use(cors());
app.use(express.json()); // Essential for POST requests to work
app.use(express.static(path.join(__dirname, 'public')));

// --- BACK-END REQUIREMENT: Successful connection to Supabase (25 pts) ---
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("CRITICAL ERROR: Supabase environment variables are missing!");
}
const supabase = createClient(supabaseUrl, supabaseKey);

// --- AUTHORED ENDPOINT 1: Retrieve Data from Database (12.5 pts) ---
app.get('/api/watchlist', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('watchlist')
            .select('*')
            .order('id', { ascending: false }); // Show newest first
        
        if (error) throw error;
        res.json(data);
    } catch (err) {
        console.error("Fetch Watchlist Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

// --- AUTHORED ENDPOINT 2: Write Data to Database (12.5 pts) ---
app.post('/api/watchlist', async (req, res) => {
    const { symbol } = req.body;
    
    if (!symbol) {
        return res.status(400).json({ error: "Stock symbol is required." });
    }

    try {
        const { data, error } = await supabase
            .from('watchlist')
            .insert([{ symbol: symbol.toUpperCase() }]);

        if (error) throw error;
        res.json({ message: "Success", data });
    } catch (err) {
        console.error("Insert Watchlist Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

// API: Stock Investment ROI Logic (Manipulating External Provider Data)
app.get('/api/stock/:symbol', async (req, res) => {
    const { symbol } = req.params;
    const days = parseInt(req.query.days) || 30;
    const alphaKey = process.env.ALPHA_VANTAGE_KEY;
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&outputsize=compact&apikey=${alphaKey}`;

    try {
        const response = await fetch(url);
        const json = await response.json();

        // Alpha Vantage Rate Limit Check
        if (json['Note'] || json['Information']) {
            return res.status(429).json({ error: "API Limit reached. Please wait 60 seconds." });
        }

        const timeSeries = json['Time Series (Daily)'];
        if (!timeSeries) {
            return res.status(404).json({ error: "Stock symbol not found." });
        }

        const allDates = Object.keys(timeSeries).sort(); 
        const selectedDates = allDates.slice(-days);
        
        if (selectedDates.length === 0) {
            return res.status(404).json({ error: "No data available for this timeframe." });
        }

        const firstPrice = parseFloat(timeSeries[selectedDates[0]]['4. close']);
        
        const history = selectedDates.map(date => {
            const currentPrice = parseFloat(timeSeries[date]['4. close']);
            const multiplier = currentPrice / firstPrice;
            return {
                date: date,
                investmentValue: (100 * multiplier).toFixed(2)
            };
        });

        res.json({ ticker: symbol, history });
    } catch (err) {
        console.error("External API Error:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));