import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// API: Retrieve Watchlist
app.get('/api/watchlist', async (req, res) => {
    try {
        const { data, error } = await supabase.from('watchlist').select('*');
        if (error) throw error;
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Stock Investment ROI Logic
app.get('/api/stock/:symbol', async (req, res) => {
    const { symbol } = req.params;
    const days = parseInt(req.query.days) || 30;
    const alphaKey = process.env.ALPHA_VANTAGE_KEY;
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&outputsize=compact&apikey=${alphaKey}`;

    try {
        const response = await fetch(url);
        const json = await response.json();

        // Check for Alpha Vantage Rate Limits (5 per minute)
        if (json['Note'] || json['Information']) {
            return res.status(429).json({ error: "API Limit reached. Wait 60s." });
        }

        const timeSeries = json['Time Series (Daily)'];
        if (!timeSeries) {
            return res.status(404).json({ error: "Stock symbol not found." });
        }

        // --- DATA MANIPULATION ---
        const allDates = Object.keys(timeSeries).sort(); 
        const selectedDates = allDates.slice(-days);
        
        if (selectedDates.length === 0) {
            return res.status(404).json({ error: "No data for this timeframe." });
        }

        const firstPrice = parseFloat(timeSeries[selectedDates[0]]['4. close']);
        
        const history = selectedDates.map(date => {
            const currentPrice = parseFloat(timeSeries[date]['4. close']);
            const multiplier = currentPrice / firstPrice;
            return {
                date: date,
                investmentValue: (100 * multiplier).toFixed(2) // Calculating $100 growth
            };
        });

        res.json({ ticker: symbol, history });
    } catch (err) {
        console.error("Server Error:", err);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.listen(PORT, () => console.log(`🚀 Server running: http://localhost:${PORT}`));