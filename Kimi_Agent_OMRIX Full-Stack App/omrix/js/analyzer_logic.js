/**
 * OMRIX Analyzer Logic JavaScript
 * Handles market analysis and trading functionality
 */

// Analyzer State
const Analyzer = {
    currentSymbol: 'R_100',
    currentTimeframe: '1m',
    currentAnalysis: null,
    selectedTradeType: null,
    chart: null,
    
    /**
     * Initialize analyzer
     */
    init() {
        this.setupEventListeners();
        this.loadInitialData();
    },
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Analyze button
        const analyzeBtn = document.getElementById('analyzeBtn');
        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => this.performAnalysis());
        }
        
        // Symbol and timeframe selectors
        const symbolSelect = document.getElementById('symbolSelect');
        const timeframeSelect = document.getElementById('timeframeSelect');
        
        if (symbolSelect) {
            symbolSelect.addEventListener('change', (e) => {
                this.currentSymbol = e.target.value;
            });
        }
        
        if (timeframeSelect) {
            timeframeSelect.addEventListener('change', (e) => {
                this.currentTimeframe = e.target.value;
            });
        }
        
        // Trade type buttons
        const tradeTypeBtns = document.querySelectorAll('.btn-trade-type');
        tradeTypeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tradeTypeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedTradeType = btn.getAttribute('data-type');
            });
        });
        
        // Place trade button
        const placeTradeBtn = document.getElementById('placeTradeBtn');
        if (placeTradeBtn) {
            placeTradeBtn.addEventListener('click', () => this.placePaperTrade());
        }
    },
    
    /**
     * Load initial data
     */
    async loadInitialData() {
        // Perform initial analysis
        await this.performAnalysis();
    },
    
    /**
     * Perform market analysis
     */
    async performAnalysis() {
        const analyzeBtn = document.getElementById('analyzeBtn');
        const analysisContent = document.getElementById('analysisContent');
        const lastUpdated = document.getElementById('lastUpdated');
        
        // Show loading state
        if (analyzeBtn) {
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                </svg>
                Analyzing...
            `;
        }
        
        try {
            const response = await fetch('get_market_data.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    symbol: this.currentSymbol,
                    timeframe: this.currentTimeframe
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentAnalysis = data.data;
                this.renderAnalysis(data.data);
                this.renderChart(data.data);
                
                // Show quick trade panel
                const quickTradePanel = document.getElementById('quickTradePanel');
                if (quickTradePanel) {
                    quickTradePanel.hidden = false;
                }
                
                // Update last updated time
                if (lastUpdated) {
                    lastUpdated.textContent = new Date().toLocaleTimeString();
                }
            } else {
                analysisContent.innerHTML = `
                    <div class="empty-state">
                        <p class="error">${data.message || 'Analysis failed'}</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Analysis error:', error);
            analysisContent.innerHTML = `
                <div class="empty-state">
                    <p class="error">Network error. Please try again.</p>
                </div>
            `;
        } finally {
            if (analyzeBtn) {
                analyzeBtn.disabled = false;
                analyzeBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="5 3 19 12 5 21 5 3"/>
                    </svg>
                    Analyze
                `;
            }
        }
    },
    
    /**
     * Render analysis results
     */
    renderAnalysis(analysis) {
        const analysisContent = document.getElementById('analysisContent');
        if (!analysisContent) return;
        
        const biasClass = analysis.trade_bias.toLowerCase();
        const scoreClass = analysis.trade_quality_score >= 70 ? 'high' : 
                          analysis.trade_quality_score >= 40 ? 'medium' : 'low';
        
        const warningsHtml = analysis.warnings.length > 0 
            ? `<ul class="warnings-list">
                ${analysis.warnings.map(w => 
                    `<li class="${w.includes('NO TRADE') ? 'danger' : ''}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/>
                            <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        ${w}
                    </li>
                `).join('')}
               </ul>`
            : '<p class="no-warnings">No warnings</p>';
        
        analysisContent.innerHTML = `
            <div class="analysis-result fade-in">
                <div class="result-header">
                    <span class="result-symbol">${analysis.symbol}</span>
                    <span class="result-price">$${analysis.current_price.toFixed(2)}</span>
                </div>
                
                <div class="bias-indicator">
                    <span class="bias-label">Trade Bias</span>
                    <span class="bias-value ${biasClass}">${analysis.trade_bias.toUpperCase()}</span>
                </div>
                
                <div class="quality-score">
                    <div class="score-circle ${scoreClass}">${analysis.trade_quality_score}</div>
                    <span class="score-label">Trade Quality Score</span>
                </div>
                
                <div class="metrics-grid">
                    <div class="metric-item">
                        <span class="label">Volatility</span>
                        <span class="value">${analysis.volatility_index}%</span>
                    </div>
                    <div class="metric-item">
                        <span class="label">Trend Strength</span>
                        <span class="value">${analysis.trend_strength}</span>
                    </div>
                    <div class="metric-item">
                        <span class="label">Support</span>
                        <span class="value">$${analysis.levels.support}</span>
                    </div>
                    <div class="metric-item">
                        <span class="label">Resistance</span>
                        <span class="value">$${analysis.levels.resistance}</span>
                    </div>
                    <div class="metric-item">
                        <span class="label">Risk:Reward</span>
                        <span class="value">1:${analysis.risk_reward_ratio}</span>
                    </div>
                    <div class="metric-item">
                        <span class="label">Position Size</span>
                        <span class="value">$${analysis.recommended_position_size}</span>
                    </div>
                </div>
                
                <div class="warnings-section">
                    <h4>Warnings</h4>
                    ${warningsHtml}
                </div>
                
                <div class="recommendation-section">
                    <h4>Recommendation</h4>
                    <p class="recommendation-text ${analysis.recommendation === 'WAIT' ? 'warning' : analysis.recommendation === 'BUY' ? 'buy' : analysis.recommendation === 'SELL' ? 'sell' : ''}">
                        ${analysis.recommendation}
                    </p>
                </div>
            </div>
        `;
    },
    
    /**
     * Render price chart
     */
    renderChart(analysis) {
        const chartArea = document.getElementById('chartArea');
        if (!chartArea) return;
        
        // Clear placeholder
        const placeholder = chartArea.querySelector('.chart-placeholder');
        if (placeholder) {
            placeholder.style.display = 'none';
        }
        
        // Get canvas
        const canvas = document.getElementById('priceChart');
        if (!canvas) return;
        
        // Set canvas size
        canvas.width = chartArea.offsetWidth;
        canvas.height = chartArea.offsetHeight;
        
        const ctx = canvas.getContext('2d');
        const candles = analysis.candles || [];
        
        if (candles.length === 0) return;
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Calculate scales
        const prices = candles.flatMap(c => [c.high, c.low]);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const priceRange = maxPrice - minPrice;
        
        const padding = 40;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;
        
        const candleWidth = chartWidth / candles.length * 0.7;
        const candleSpacing = chartWidth / candles.length;
        
        // Draw grid
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.1)';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= 5; i++) {
            const y = padding + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(canvas.width - padding, y);
            ctx.stroke();
            
            // Price labels
            const price = maxPrice - (priceRange / 5) * i;
            ctx.fillStyle = '#6b6b7b';
            ctx.font = '10px Inter';
            ctx.textAlign = 'right';
            ctx.fillText(price.toFixed(2), padding - 5, y + 3);
        }
        
        // Draw candles
        candles.forEach((candle, i) => {
            const x = padding + i * candleSpacing + candleSpacing / 2;
            const openY = padding + ((maxPrice - candle.open) / priceRange) * chartHeight;
            const closeY = padding + ((maxPrice - candle.close) / priceRange) * chartHeight;
            const highY = padding + ((maxPrice - candle.high) / priceRange) * chartHeight;
            const lowY = padding + ((maxPrice - candle.low) / priceRange) * chartHeight;
            
            const isGreen = candle.close >= candle.open;
            ctx.fillStyle = isGreen ? '#22c55e' : '#ef4444';
            ctx.strokeStyle = isGreen ? '#22c55e' : '#ef4444';
            
            // Draw wick
            ctx.beginPath();
            ctx.moveTo(x, highY);
            ctx.lineTo(x, lowY);
            ctx.stroke();
            
            // Draw body
            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.abs(closeY - openY) || 1;
            ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
        });
        
        // Draw support and resistance lines
        if (analysis.levels) {
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 2;
            
            // Support
            const supportY = padding + ((maxPrice - analysis.levels.support) / priceRange) * chartHeight;
            ctx.strokeStyle = '#22c55e';
            ctx.beginPath();
            ctx.moveTo(padding, supportY);
            ctx.lineTo(canvas.width - padding, supportY);
            ctx.stroke();
            
            // Resistance
            const resistanceY = padding + ((maxPrice - analysis.levels.resistance) / priceRange) * chartHeight;
            ctx.strokeStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(padding, resistanceY);
            ctx.lineTo(canvas.width - padding, resistanceY);
            ctx.stroke();
            
            ctx.setLineDash([]);
        }
    },
    
    /**
     * Place paper trade
     */
    async placePaperTrade() {
        if (!this.selectedTradeType) {
            alert('Please select a trade type (Buy or Sell)');
            return;
        }
        
        if (!this.currentAnalysis) {
            alert('Please perform an analysis first');
            return;
        }
        
        const stakeInput = document.getElementById('tradeStake');
        const durationInput = document.getElementById('tradeDuration');
        const durationUnitInput = document.getElementById('tradeDurationUnit');
        
        const stake = parseFloat(stakeInput.value);
        const duration = parseInt(durationInput.value);
        const durationUnit = durationUnitInput.value;
        
        if (!stake || stake < 0.35) {
            alert('Minimum stake is $0.35');
            return;
        }
        
        if (!duration || duration < 1) {
            alert('Please enter a valid duration');
            return;
        }
        
        const placeTradeBtn = document.getElementById('placeTradeBtn');
        placeTradeBtn.disabled = true;
        placeTradeBtn.textContent = 'Placing Trade...';
        
        try {
            const response = await fetch('place_paper_trade.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    symbol: this.currentSymbol,
                    trade_type: this.selectedTradeType,
                    stake: stake,
                    duration: duration,
                    duration_unit: durationUnit,
                    contract_type: this.selectedTradeType === 'buy' ? 'call' : 'put'
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(`Trade placed successfully!\nResult: ${data.data.status.toUpperCase()}\nP&L: $${data.data.profit_loss.toFixed(2)}`);
                
                // Update balance
                if (window.Dashboard) {
                    Dashboard.paperBalance = data.data.new_balance;
                    Dashboard.updateBalanceDisplay();
                    Dashboard.loadPaperAccountData();
                }
                
                // Reset form
                this.selectedTradeType = null;
                document.querySelectorAll('.btn-trade-type').forEach(b => b.classList.remove('active'));
            } else {
                alert(data.message || 'Failed to place trade');
            }
        } catch (error) {
            console.error('Place trade error:', error);
            alert('Network error. Please try again.');
        } finally {
            placeTradeBtn.disabled = false;
            placeTradeBtn.textContent = 'Place Paper Trade';
        }
    }
};

// Add spin animation for loading
const style = document.createElement('style');
style.textContent = `
    .spin {
        animation: spin 1s linear infinite;
    }
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
    .recommendation-text {
        font-size: 1.5rem;
        font-weight: 700;
        padding: 1rem;
        border-radius: 8px;
        text-align: center;
    }
    .recommendation-text.buy {
        background: rgba(34, 197, 94, 0.1);
        color: #22c55e;
    }
    .recommendation-text.sell {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
    }
    .recommendation-text.warning {
        background: rgba(245, 158, 11, 0.1);
        color: #f59e0b;
    }
    .warnings-section h4,
    .recommendation-section h4 {
        font-size: 0.875rem;
        color: #a0a0b0;
        margin-bottom: 0.75rem;
    }
    .no-warnings {
        color: #22c55e;
        font-size: 0.875rem;
    }
`;
document.head.appendChild(style);

// Initialize analyzer on page load
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('analyzer-section')) {
        Analyzer.init();
    }
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Analyzer;
}
