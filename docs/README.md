# Stock Investment Simulator

### Description
A full-stack Node.js application that simulates the performance of a $100 investment over a user-defined timeframe using real-world historical stock data.

### Target Browsers
* Chrome, Firefox, Safari, Edge (Latest Versions)

---

## Developer Manual

### Setup
1. Run `npm install`.
2. Ensure `.env` contains `SUPABASE_URL`, `SUPABASE_KEY`, and `ALPHA_VANTAGE_KEY`.
3. Run `node server.js`.

### Technical Details
* **Manipulation**: The server calculates ROI using: $Value = 100 * (CurrentPrice / InitialPrice)$.
* **Database**: Supabase stores a user watchlist.
* **Libraries**: Chart.js for visualization.