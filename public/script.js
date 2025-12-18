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

// Third Fetch Call: Load Watchlist on page start
async function loadWatchlist() {
    try {
        const res = await fetch('/api/watchlist');
        const data = await res.json();
        console.log("Watchlist Loaded:", data);
    } catch (err) {
        console.error("Watchlist failed to load");
    }
}

window.onload = loadWatchlist;