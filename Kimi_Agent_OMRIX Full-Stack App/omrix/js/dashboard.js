/**
 * OMRIX Dashboard JavaScript
 * Handles dashboard functionality and navigation
 */

// Dashboard State
const Dashboard = {
    currentSection: 'analyzer',
    paperBalance: 10000.00,
    paperStats: {
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        totalPnL: 0
    },
    
    /**
     * Initialize dashboard
     */
    init() {
        this.setupNavigation();
        this.setupEventListeners();
        this.loadPaperAccountData();
        this.checkDerivToken();
    },
    
    /**
     * Setup sidebar navigation
     */
    setupNavigation() {
        const navLinks = document.querySelectorAll('.sidebar-nav a');
        const sections = document.querySelectorAll('.dashboard-section');
        const pageTitle = document.getElementById('pageTitle');
        
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const sectionId = link.getAttribute('data-section');
                
                // Update active nav item
                navLinks.forEach(l => l.parentElement.classList.remove('active'));
                link.parentElement.classList.add('active');
                
                // Show corresponding section
                sections.forEach(section => {
                    section.classList.remove('active');
                });
                document.getElementById(sectionId + '-section').classList.add('active');
                
                // Update page title
                const titles = {
                    'analyzer': 'Market Analyzer',
                    'paper-trading': 'Paper Trading',
                    'history': 'Analysis History',
                    'settings': 'Settings'
                };
                pageTitle.textContent = titles[sectionId] || 'Dashboard';
                
                this.currentSection = sectionId;
                
                // Load section-specific data
                if (sectionId === 'paper-trading') {
                    this.loadPaperTrades();
                } else if (sectionId === 'history') {
                    this.loadAnalysisHistory();
                }
            });
        });
    },
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('collapsed');
            });
        }
        
        // Token modal
        const saveTokenBtn = document.getElementById('saveTokenBtn');
        if (saveTokenBtn) {
            saveTokenBtn.addEventListener('click', () => this.saveDerivToken());
        }
        
        // Update token button
        const updateTokenBtn = document.getElementById('updateTokenBtn');
        if (updateTokenBtn) {
            updateTokenBtn.addEventListener('click', () => {
                document.getElementById('tokenModal').hidden = false;
            });
        }
        
        // Reset account button
        const resetAccountBtn = document.getElementById('resetAccountBtn');
        if (resetAccountBtn) {
            resetAccountBtn.addEventListener('click', () => this.resetPaperAccount());
        }
        
        // Filter buttons for trades
        const filterButtons = document.querySelectorAll('.filter-buttons .btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.loadPaperTrades(btn.getAttribute('data-filter'));
            });
        });
        
        // Clear history button
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener('click', () => this.clearAnalysisHistory());
        }
    },
    
    /**
     * Check if user has Deriv token configured
     */
    async checkDerivToken() {
        try {
            const response = await fetch('deriv_api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'ping' })
            });
            
            const data = await response.json();
            
            if (!data.success && data.message === 'No Deriv API token configured') {
                // Show token modal
                document.getElementById('tokenModal').hidden = false;
            } else {
                // Update token status in settings
                const tokenStatus = document.getElementById('tokenStatus');
                if (tokenStatus) {
                    tokenStatus.innerHTML = '<span class="status-badge configured">Configured</span>';
                }
            }
        } catch (error) {
            console.error('Token check failed:', error);
        }
    },
    
    /**
     * Save Deriv API token
     */
    async saveDerivToken() {
        const tokenInput = document.getElementById('derivToken');
        const isDemo = document.getElementById('tokenTypeDemo').checked;
        
        const token = tokenInput.value.trim();
        
        if (!token) {
            alert('Please enter your API token');
            return;
        }
        
        try {
            const response = await fetch('save_deriv_token.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token: token,
                    account_type: isDemo ? 'demo' : 'real'
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                document.getElementById('tokenModal').hidden = true;
                tokenInput.value = '';
                
                // Update token status
                const tokenStatus = document.getElementById('tokenStatus');
                if (tokenStatus) {
                    tokenStatus.innerHTML = '<span class="status-badge configured">Configured</span>';
                }
                
                // Update connection status
                this.updateConnectionStatus('connected');
                
                alert('API token saved successfully!');
            } else {
                alert(data.message || 'Failed to save token');
            }
        } catch (error) {
            console.error('Save token error:', error);
            alert('Network error. Please try again.');
        }
    },
    
    /**
     * Update connection status indicator
     */
    updateConnectionStatus(status) {
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            statusEl.className = 'connection-status ' + status;
            const textEl = statusEl.querySelector('.status-text');
            
            const texts = {
                'connected': 'Connected',
                'connecting': 'Connecting...',
                'error': 'Connection Error'
            };
            
            textEl.textContent = texts[status] || 'Unknown';
        }
    },
    
    /**
     * Load paper account data
     */
    async loadPaperAccountData() {
        try {
            const response = await fetch('get_paper_trades.php', {
                method: 'GET',
                credentials: 'same-origin'
            });
            
            const data = await response.json();
            
            if (data.success) {
                const account = data.data.account;
                const stats = data.data.statistics;
                
                // Update balance display
                this.paperBalance = account.virtual_balance;
                this.updateBalanceDisplay();
                
                // Update stats
                this.paperStats = {
                    totalTrades: stats.total_trades,
                    winningTrades: stats.winning_trades,
                    losingTrades: stats.losing_trades,
                    totalPnL: stats.total_pnl
                };
                
                this.updatePaperStats();
            }
        } catch (error) {
            console.error('Load account data error:', error);
        }
    },
    
    /**
     * Update balance display
     */
    updateBalanceDisplay() {
        const balanceEl = document.getElementById('paperBalance');
        if (balanceEl) {
            const valueEl = balanceEl.querySelector('.balance-value');
            valueEl.textContent = '$' + this.paperBalance.toFixed(2);
        }
        
        const accountBalanceEl = document.getElementById('accountBalance');
        if (accountBalanceEl) {
            accountBalanceEl.textContent = '$' + this.paperBalance.toFixed(2);
        }
        
        const accountChangeEl = document.getElementById('accountChange');
        if (accountChangeEl) {
            const change = this.paperBalance - 10000;
            const percent = (change / 10000) * 100;
            accountChangeEl.textContent = (change >= 0 ? '+' : '') + '$' + change.toFixed(2) + ' (' + percent.toFixed(2) + '%)';
            accountChangeEl.className = 'stat-change ' + (change >= 0 ? 'positive' : 'negative');
        }
    },
    
    /**
     * Update paper trading statistics
     */
    updatePaperStats() {
        const totalTradesEl = document.getElementById('totalTrades');
        const winRateEl = document.getElementById('winRate');
        const profitFactorEl = document.getElementById('profitFactor');
        const totalPnLEl = document.getElementById('totalPnL');
        
        if (totalTradesEl) {
            totalTradesEl.textContent = this.paperStats.totalTrades;
        }
        
        if (winRateEl) {
            const winRate = this.paperStats.totalTrades > 0 
                ? (this.paperStats.winningTrades / this.paperStats.totalTrades * 100).toFixed(1)
                : 0;
            winRateEl.textContent = winRate + '%';
        }
        
        if (profitFactorEl) {
            const pf = this.paperStats.losingTrades > 0
                ? (this.paperStats.winningTrades / this.paperStats.losingTrades).toFixed(2)
                : this.paperStats.winningTrades > 0 ? '∞' : '0.00';
            profitFactorEl.textContent = pf;
        }
        
        if (totalPnLEl) {
            totalPnLEl.textContent = (this.paperStats.totalPnL >= 0 ? '+' : '') + '$' + this.paperStats.totalPnL.toFixed(2);
            totalPnLEl.className = 'stat-value ' + (this.paperStats.totalPnL >= 0 ? 'positive' : 'negative');
        }
    },
    
    /**
     * Load paper trades
     */
    async loadPaperTrades(filter = 'all') {
        try {
            const response = await fetch('get_paper_trades.php?status=' + filter + '&limit=50', {
                method: 'GET',
                credentials: 'same-origin'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.renderTrades(data.data.trades);
            }
        } catch (error) {
            console.error('Load trades error:', error);
        }
    },
    
    /**
     * Render trades in table
     */
    renderTrades(trades) {
        const tbody = document.querySelector('#recentTradesTable tbody');
        if (!tbody) return;
        
        if (trades.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="8">No trades yet</td></tr>';
            return;
        }
        
        tbody.innerHTML = trades.map(trade => {
            const date = new Date(trade.opened_at);
            const timeStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            
            return `
                <tr>
                    <td>${timeStr}</td>
                    <td><span class="trade-symbol">${trade.symbol}</span></td>
                    <td class="${trade.trade_type}">${trade.trade_type.toUpperCase()}</td>
                    <td>$${parseFloat(trade.stake_amount).toFixed(2)}</td>
                    <td>${parseFloat(trade.entry_price).toFixed(2)}</td>
                    <td>${trade.exit_price ? parseFloat(trade.exit_price).toFixed(2) : '-'}</td>
                    <td class="${trade.profit_loss >= 0 ? 'positive' : 'negative'}">
                        ${trade.profit_loss ? (trade.profit_loss >= 0 ? '+' : '') + '$' + parseFloat(trade.profit_loss).toFixed(2) : '-'}
                    </td>
                    <td><span class="status-badge ${trade.status}">${trade.status.toUpperCase()}</span></td>
                </tr>
            `;
        }).join('');
    },
    
    /**
     * Load analysis history
     */
    async loadAnalysisHistory() {
        // This would fetch from the server
        // For now, show empty state
        const historyList = document.getElementById('analysisHistoryList');
        if (historyList) {
            historyList.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    <p>Your analysis history will appear here</p>
                </div>
            `;
        }
    },
    
    /**
     * Clear analysis history
     */
    async clearAnalysisHistory() {
        if (!confirm('Are you sure you want to clear your analysis history?')) {
            return;
        }
        
        // This would call a server endpoint
        alert('History cleared');
        this.loadAnalysisHistory();
    },
    
    /**
     * Reset paper account
     */
    async resetPaperAccount() {
        if (!confirm('Are you sure you want to reset your paper account? This will set your balance back to $10,000 and cannot be undone.')) {
            return;
        }
        
        try {
            const response = await fetch('reset_paper_account.php', {
                method: 'POST',
                credentials: 'same-origin'
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert('Paper account reset successfully!');
                this.loadPaperAccountData();
            } else {
                alert(data.message || 'Failed to reset account');
            }
        } catch (error) {
            console.error('Reset account error:', error);
            alert('Network error. Please try again.');
        }
    }
};

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', function() {
    if (document.querySelector('.dashboard-page')) {
        Dashboard.init();
    }
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Dashboard;
}
