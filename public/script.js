let stockChart;

async function getGrowthData() {
    const symbolInput = document.getElementById('symbolInput');
    const timeframeSelect = document.getElementById('timeframe');
    const btn = document.querySelector('button');
    
    if (!symbolInput || !timeframeSelect) return;

    const symbol = symbolInput.value.toUpperCase();
    const timeframe = timeframeSelect.value;
    
    if (!symbol) return alert("Please enter a stock symbol (e.g., TSLA)");

    btn.innerText = "Calculating...";
    btn.disabled = true;

    try {
        const response = await fetch(`/api/stock/${symbol}?days=${timeframe}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Server error");
        }

        // Map data for Chart.js
        const labels = data.history.map(item => item.date);
        const values = data.history.map(item => item.investmentValue);

        updateChart(data.ticker, labels, values);
    } catch (err) {
        alert(err.message);
    } finally {
        btn.innerText = "Calculate Growth";
        btn.disabled = false;
    }
}

function updateChart(ticker, labels, values) {
    const ctx = document.getElementById('stockChart').getContext('2d');
    
    if (stockChart) {
        stockChart.destroy();
    }

    stockChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: `Value of $100 Investment in ${ticker}`,
                data: values,
                borderColor: '#2ecc71',
                backgroundColor: 'rgba(46, 204, 113, 0.1)',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    ticks: { callback: (val) => '$' + val }
                }
            }
        }
    });
}
// Authored API Endpoint: Write Data to DB 
async function addToWatchlist() {
    const symbol = document.getElementById('symbolInput').value.toUpperCase();
    if (!symbol) return alert("Please enter a ticker first!");

    try {
        const response = await fetch('/api/watchlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ symbol: symbol })
        });

        if (response.ok) {
            alert(`${symbol} added to your watchlist!`);
        } else {
            throw new Error("Failed to add to watchlist.");
        }
    } catch (err) {
        console.error(err);
        alert("Error saving to database. Check your server connection.");
    }
}

// Third Fetch Call: Load Watchlist on page start
async function loadWatchlist() {
    const listElement = document.getElementById('watchlist');
    const statusText = document.querySelector('.db-status');
    if (!listElement) return;

    try {
        const response = await fetch('/api/watchlist');
        const data = await response.json();
        
        // Handle empty database state
        if (!data || data.length === 0) {
            statusText.innerText = "Your watchlist is currently empty. Add stocks in the dashboard!";
            return;
        }

        statusText.style.display = 'none'; // Hide loading text
        listElement.innerHTML = data.map(item => `
            <li class="watchlist-item">
                <span class="ticker-badge">${item.symbol}</span>
                <span class="status-dot"></span>
            </li>
        `).join('');

        // EXTRA CREDIT: Staggered animation for list items
        anime({
            targets: '.watchlist-item',
            opacity: [0, 1],
            translateX: [-20, 0],
            delay: anime.stagger(150)
        });

    } catch (err) {
        statusText.innerText = "Error connecting to Database. Check your Supabase keys.";
        console.error("Watchlist fetch failed", err);
    }
}
window.onload = loadWatchlist;