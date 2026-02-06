<?php
/**
 * OMRIX Authentication Check
 * Include this file on all protected pages
 */

require_once __DIR__ . '/config.php';

// Start session securely
if (session_status() === PHP_SESSION_NONE) {
    configureSession();
    session_start();
}

// Check if user is logged in
function isLoggedIn() {
    return isset($_SESSION['user_id']) && 
           isset($_SESSION['logged_in']) && 
           $_SESSION['logged_in'] === true &&
           isset($_SESSION['session_token']);
}

// Validate session
function validateSession() {
    if (!isLoggedIn()) {
        return false;
    }
    
    // Check session expiration
    if (isset($_SESSION['last_activity']) && 
        (time() - $_SESSION['last_activity'] > SESSION_LIFETIME)) {
        // Session expired
        session_unset();
        session_destroy();
        return false;
    }
    
    // Update last activity
    $_SESSION['last_activity'] = time();
    
    // Validate session token against database (optional extra security)
    // This prevents session fixation attacks
    
    return true;
}

// Require authentication
function requireAuth() {
    if (!validateSession()) {
        // Clear session
        session_unset();
        session_destroy();
        
        // Redirect to login
        header('Location: /login.html?error=session_expired');
        exit;
    }
}

// Get current user ID
function getCurrentUserId() {
    return $_SESSION['user_id'] ?? null;
}

// Get current user data
function getCurrentUser() {
    if (!isLoggedIn()) {
        return null;
    }
    
    try {
        $db = Database::getInstance();
        return $db->fetchOne(
            "SELECT id, username, email, first_name, last_name, country, timezone, created_at FROM users WHERE id = ?",
            [$_SESSION['user_id']]
        );
    } catch (Exception $e) {
        error_log("Failed to get current user: " . $e->getMessage());
        return null;
    }
}

// Check if user has API token configured
function hasDerivToken($userId) {
    try {
        $db = Database::getInstance();
        $result = $db->fetchOne(
            "SELECT id FROM deriv_tokens WHERE user_id = ? AND is_active = 1",
            [$userId]
        );
        return $result !== false;
    } catch (Exception $e) {
        error_log("Failed to check Deriv token: " . $e->getMessage());
        return false;
    }
}

// For API endpoints - return JSON error instead of redirect
function requireAuthAPI() {
    if (!validateSession()) {
        jsonResponse(false, null, 'Authentication required', 401);
    }
}

// Generate secure session token
function generateSessionToken() {
    return bin2hex(random_bytes(32));
}

// Regenerate session ID (call after login)
function regenerateSession() {
    session_regenerate_id(true);
    $_SESSION['session_token'] = generateSessionToken();
    $_SESSION['last_activity'] = time();
}

// If this file is included directly, validate session
// Pages that include this file will automatically require auth
$authAutoCheck = $authAutoCheck ?? true;
if ($authAutoCheck) {
    requireAuth();
}
