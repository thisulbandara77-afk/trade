/**
 * OMRIX Authentication JavaScript
 * Handles authentication state and session management
 */

// Auth State
const Auth = {
    user: null,
    isLoggedIn: false,
    
    /**
     * Check if user is authenticated
     * @returns {Promise<boolean>}
     */
    async checkAuth() {
        try {
            const response = await fetch('get_current_user.php', {
                method: 'GET',
                credentials: 'same-origin'
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.user = data.data;
                    this.isLoggedIn = true;
                    return true;
                }
            }
            
            this.user = null;
            this.isLoggedIn = false;
            return false;
        } catch (error) {
            console.error('Auth check failed:', error);
            return false;
        }
    },
    
    /**
     * Get current user data
     * @returns {Object|null}
     */
    getUser() {
        return this.user;
    },
    
    /**
     * Check if user is logged in
     * @returns {boolean}
     */
    isAuthenticated() {
        return this.isLoggedIn;
    },
    
    /**
     * Logout user
     * @returns {Promise<boolean>}
     */
    async logout() {
        try {
            const response = await fetch('logout.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.user = null;
                this.isLoggedIn = false;
                window.location.href = '/login.html?logged_out=1';
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Logout failed:', error);
            return false;
        }
    },
    
    /**
     * Redirect to login if not authenticated
     */
    requireAuth() {
        if (!this.isLoggedIn) {
            window.location.href = '/login.html?error=auth_required';
        }
    },
    
    /**
     * Update UI with user data
     */
    updateUI() {
        if (this.user) {
            // Update user name
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            const userAvatarEl = document.getElementById('userAvatar');
            
            if (userNameEl) {
                userNameEl.textContent = this.user.username || 'User';
            }
            
            if (userEmailEl) {
                userEmailEl.textContent = this.user.email || '';
            }
            
            if (userAvatarEl) {
                const initial = (this.user.username || 'U').charAt(0).toUpperCase();
                userAvatarEl.textContent = initial;
            }
            
            // Update settings form
            const settingsUsername = document.getElementById('settingsUsername');
            const settingsEmail = document.getElementById('settingsEmail');
            
            if (settingsUsername) {
                settingsUsername.value = this.user.username || '';
            }
            
            if (settingsEmail) {
                settingsEmail.value = this.user.email || '';
            }
        }
    }
};

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', async function() {
    // Check if we're on a protected page
    const protectedPages = ['dashboard.html'];
    const currentPage = window.location.pathname.split('/').pop();
    
    if (protectedPages.includes(currentPage)) {
        // These pages have their own auth check via PHP
        // Just update the UI
        Auth.updateUI();
    }
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            Auth.logout();
        });
    }
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Auth;
}
