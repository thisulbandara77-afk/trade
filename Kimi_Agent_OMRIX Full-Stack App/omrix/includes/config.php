<?php
/**
 * OMRIX Configuration File
 * 
 * CRITICAL SECURITY SETTINGS
 * - Keep this file outside web root if possible
 * - Never commit this file with real credentials to version control
 * - Use environment variables in production
 */

// =====================================================
// ERROR REPORTING (ADJUST FOR PRODUCTION)
// =====================================================
// Development: Show all errors
// error_reporting(E_ALL);
// ini_set('display_errors', 1);

// Production: Hide errors, log them instead
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/../logs/error.log');

// =====================================================
// DATABASE CONFIGURATION
// =====================================================
define('DB_HOST', 'localhost');
define('DB_NAME', 'omrix');
define('DB_USER', 'omrix_user');
define('DB_PASS', 'YOUR_STRONG_PASSWORD_HERE'); // CHANGE THIS!
define('DB_CHARSET', 'utf8mb4');

// =====================================================
// APPLICATION SETTINGS
// =====================================================
define('APP_NAME', 'OMRIX');
define('APP_VERSION', '1.0.0');
define('APP_URL', 'https://yourdomain.com'); // CHANGE THIS!
define('APP_ENV', 'production'); // 'development' or 'production'

// =====================================================
// SECURITY SETTINGS
// =====================================================

// Encryption key for API tokens (MUST be 32 bytes for AES-256)
// Generate a secure key: openssl rand -base64 32
define('ENCRYPTION_KEY', 'YOUR_32_BYTE_ENCRYPTION_KEY_HERE_'); // CHANGE THIS!

// CSRF Token Settings
define('CSRF_TOKEN_LIFETIME', 3600); // 1 hour in seconds
define('CSRF_TOKEN_SECRET', 'YOUR_CSRF_SECRET_HERE'); // CHANGE THIS!

// Session Settings
define('SESSION_LIFETIME', 7200); // 2 hours in seconds
define('SESSION_NAME', 'omrix_session');

// Password Settings
define('MIN_PASSWORD_LENGTH', 12);
define('MAX_LOGIN_ATTEMPTS', 5);
define('LOCKOUT_DURATION', 900); // 15 minutes in seconds

// Rate Limiting
define('API_RATE_LIMIT', 100); // requests per minute
define('LOGIN_RATE_LIMIT', 5); // attempts per 15 minutes

// =====================================================
// DERIV API SETTINGS
// =====================================================
define('DERIV_WS_URL', 'wss://ws.binaryws.com/websockets/v3');
define('DERIV_APP_ID', 'YOUR_DERIV_APP_ID'); // Optional: for OAuth
define('DERIV_API_TIMEOUT', 30); // seconds

// =====================================================
// PAPER TRADING SETTINGS
// =====================================================
define('DEFAULT_VIRTUAL_BALANCE', 10000.00);
define('MAX_PAPER_STAKE', 50000.00);
define('MIN_PAPER_STAKE', 0.35);

// =====================================================
// EMAIL SETTINGS (Optional - for notifications)
// =====================================================
define('SMTP_HOST', 'smtp.gmail.com');
define('SMTP_PORT', 587);
define('SMTP_USER', 'your-email@gmail.com');
define('SMTP_PASS', 'your-app-password');
define('FROM_EMAIL', 'noreply@yourdomain.com');
define('FROM_NAME', 'OMRIX Platform');

// =====================================================
// TIMEZONE
// =====================================================
date_default_timezone_set('UTC');

// =====================================================
// SESSION CONFIGURATION
// =====================================================
// Must be called before session_start()
function configureSession() {
    ini_set('session.cookie_httponly', 1);
    ini_set('session.cookie_secure', 1); // Requires HTTPS
    ini_set('session.cookie_samesite', 'Strict');
    ini_set('session.gc_maxlifetime', SESSION_LIFETIME);
    ini_set('session.use_strict_mode', 1);
    ini_set('session.use_only_cookies', 1);
    
    session_name(SESSION_NAME);
}

// =====================================================
// SECURITY HEADERS
// =====================================================
function setSecurityHeaders() {
    // Prevent clickjacking
    header('X-Frame-Options: DENY');
    
    // XSS Protection
    header('X-XSS-Protection: 1; mode=block');
    
    // Prevent MIME type sniffing
    header('X-Content-Type-Options: nosniff');
    
    // Referrer Policy
    header('Referrer-Policy: strict-origin-when-cross-origin');
    
    // Content Security Policy (adjust as needed)
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' wss://ws.binaryws.com;");
    
    // Permissions Policy
    header('Permissions-Policy: geolocation=(), microphone=(), camera=()');
}

// =====================================================
// DATABASE CONNECTION
// =====================================================
function getDBConnection() {
    static $pdo = null;
    
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES " . DB_CHARSET . " COLLATE utf8mb4_unicode_ci"
            ];
            
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            error_log("Database connection failed: " . $e->getMessage());
            throw new Exception("Database connection failed. Please try again later.");
        }
    }
    
    return $pdo;
}

// =====================================================
// ENCRYPTION/DECRYPTION FUNCTIONS
// =====================================================

/**
 * Encrypt data using AES-256-GCM
 * @param string $data Data to encrypt
 * @return array ['ciphertext', 'iv', 'tag']
 */
function encryptData($data) {
    $key = ENCRYPTION_KEY;
    $iv = random_bytes(12); // GCM recommended IV length
    $tag = '';
    
    $ciphertext = openssl_encrypt(
        $data,
        'AES-256-GCM',
        $key,
        OPENSSL_RAW_DATA,
        $iv,
        $tag,
        '',
        16
    );
    
    return [
        'ciphertext' => base64_encode($ciphertext),
        'iv' => base64_encode($iv),
        'tag' => base64_encode($tag)
    ];
}

/**
 * Decrypt data using AES-256-GCM
 * @param string $ciphertext Base64 encoded ciphertext
 * @param string $iv Base64 encoded IV
 * @param string $tag Base64 encoded tag
 * @return string|false Decrypted data or false on failure
 */
function decryptData($ciphertext, $iv, $tag) {
    $key = ENCRYPTION_KEY;
    
    $ciphertext = base64_decode($ciphertext);
    $iv = base64_decode($iv);
    $tag = base64_decode($tag);
    
    return openssl_decrypt(
        $ciphertext,
        'AES-256-GCM',
        $key,
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );
}

// =====================================================
// CSRF PROTECTION
// =====================================================

/**
 * Generate CSRF token
 * @return string CSRF token
 */
function generateCSRFToken() {
    $token = bin2hex(random_bytes(32));
    $expires = date('Y-m-d H:i:s', time() + CSRF_TOKEN_LIFETIME);
    
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("INSERT INTO csrf_tokens (session_id, token, expires_at) VALUES (?, ?, ?)");
        $stmt->execute([session_id(), $token, $expires]);
    } catch (Exception $e) {
        error_log("CSRF token generation failed: " . $e->getMessage());
    }
    
    return $token;
}

/**
 * Validate CSRF token
 * @param string $token Token to validate
 * @return bool True if valid
 */
function validateCSRFToken($token) {
    if (empty($token)) {
        return false;
    }
    
    try {
        $pdo = getDBConnection();
        
        // Clean expired tokens first
        $stmt = $pdo->prepare("DELETE FROM csrf_tokens WHERE expires_at < NOW()");
        $stmt->execute();
        
        // Check token
        $stmt = $pdo->prepare("SELECT id FROM csrf_tokens WHERE session_id = ? AND token = ? AND used = 0 AND expires_at > NOW()");
        $stmt->execute([session_id(), $token]);
        $result = $stmt->fetch();
        
        if ($result) {
            // Mark as used (single-use tokens)
            $stmt = $pdo->prepare("UPDATE csrf_tokens SET used = 1 WHERE id = ?");
            $stmt->execute([$result['id']]);
            return true;
        }
    } catch (Exception $e) {
        error_log("CSRF token validation failed: " . $e->getMessage());
    }
    
    return false;
}

/**
 * Get CSRF token for forms
 * @return string HTML input with CSRF token
 */
function getCSRFTokenField() {
    $token = generateCSRFToken();
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars($token) . '">';
}

// =====================================================
// INPUT VALIDATION & SANITIZATION
// =====================================================

/**
 * Sanitize string input
 * @param string $input Input to sanitize
 * @return string Sanitized input
 */
function sanitizeInput($input) {
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

/**
 * Validate email address
 * @param string $email Email to validate
 * @return bool True if valid
 */
function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validate password strength
 * @param string $password Password to validate
 * @return array ['valid' => bool, 'errors' => array]
 */
function validatePassword($password) {
    $errors = [];
    
    if (strlen($password) < MIN_PASSWORD_LENGTH) {
        $errors[] = "Password must be at least " . MIN_PASSWORD_LENGTH . " characters long.";
    }
    
    if (!preg_match('/[A-Z]/', $password)) {
        $errors[] = "Password must contain at least one uppercase letter.";
    }
    
    if (!preg_match('/[a-z]/', $password)) {
        $errors[] = "Password must contain at least one lowercase letter.";
    }
    
    if (!preg_match('/[0-9]/', $password)) {
        $errors[] = "Password must contain at least one number.";
    }
    
    if (!preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password)) {
        $errors[] = "Password must contain at least one special character.";
    }
    
    return [
        'valid' => empty($errors),
        'errors' => $errors
    ];
}

// =====================================================
// AUDIT LOGGING
// =====================================================

/**
 * Log audit event
 * @param int|null $user_id User ID or null
 * @param string $action Action description
 * @param string $action_type Action type
 * @param array|null $details Additional details
 * @param string $status success/failure/warning
 */
function logAuditEvent($user_id, $action, $action_type, $details = null, $status = 'success') {
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("CALL LogAuditEvent(?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $user_id,
            $action,
            $action_type,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null,
            $details ? json_encode($details) : null,
            $status
        ]);
    } catch (Exception $e) {
        error_log("Audit logging failed: " . $e->getMessage());
    }
}

// =====================================================
// RATE LIMITING
// =====================================================

/**
 * Check if user is rate limited
 * @param string $key Rate limit key (e.g., 'login_' . $ip)
 * @param int $max_requests Maximum requests allowed
 * @param int $window Time window in seconds
 * @return bool True if rate limited
 */
function isRateLimited($key, $max_requests, $window) {
    // Simple file-based rate limiting (use Redis in production)
    $rateFile = sys_get_temp_dir() . '/omrix_rate_' . md5($key) . '.json';
    $now = time();
    
    $requests = [];
    if (file_exists($rateFile)) {
        $requests = json_decode(file_get_contents($rateFile), true) ?: [];
    }
    
    // Remove old requests outside window
    $requests = array_filter($requests, function($timestamp) use ($now, $window) {
        return $now - $timestamp < $window;
    });
    
    if (count($requests) >= $max_requests) {
        return true;
    }
    
    $requests[] = $now;
    file_put_contents($rateFile, json_encode($requests), LOCK_EX);
    
    return false;
}

// =====================================================
// JSON RESPONSE HELPER
// =====================================================

/**
 * Send JSON response
 * @param bool $success Success status
 * @param mixed $data Response data
 * @param string $message Message
 * @param int $httpCode HTTP status code
 */
function jsonResponse($success, $data = null, $message = '', $httpCode = 200) {
    http_response_code($httpCode);
    header('Content-Type: application/json');
    
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message,
        'timestamp' => time()
    ]);
    exit;
}

// =====================================================
// INITIALIZE SECURITY
// =====================================================
setSecurityHeaders();
configureSession();
