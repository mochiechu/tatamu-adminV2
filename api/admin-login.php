<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function login_respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    exit;
}

function login_supabase_request(string $base, string $method, string $path, string $apiKey, string $bearer, ?array $payload = null): array
{
    $curl = curl_init(rtrim($base, '/') . $path);
    if ($curl === false) return ['status' => 500, 'data' => null];
    $headers = ['apikey: ' . $apiKey, 'Authorization: Bearer ' . $bearer, 'Content-Type: application/json'];
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
    ]);
    if ($payload !== null) curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($payload));
    $raw = curl_exec($curl);
    $status = (int)curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    if ($raw === false) return ['status' => 502, 'data' => null];
    $decoded = json_decode($raw, true);
    return ['status' => $status, 'data' => is_array($decoded) ? $decoded : null];
}

function login_users(string $url, string $serviceRoleKey): array
{
    $users = [];
    for ($page = 1; $page <= 100; $page++) {
        $response = login_supabase_request($url, 'GET', '/auth/v1/admin/users?page=' . $page . '&per_page=100', $serviceRoleKey, $serviceRoleKey);
        if ($response['status'] < 200 || $response['status'] >= 300 || !isset($response['data']['users']) || !is_array($response['data']['users'])) {
            login_respond(502, ['error' => 'Layanan akun sedang tidak bisa dihubungi. Coba lagi nanti.']);
        }
        $batch = $response['data']['users'];
        foreach ($batch as $user) {
            if (is_array($user)) $users[] = $user;
        }
        if (count($batch) < 100) return $users;
    }
    login_respond(503, ['error' => 'Daftar akun terlalu besar untuk diproses.']);
}

function enforce_login_rate_limit(): void
{
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    if ($ip === '') login_respond(503, ['error' => 'Tidak bisa memverifikasi koneksi login.']);
    $path = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'tatamu-admin-login-' . hash('sha256', $ip) . '.json';
    $handle = @fopen($path, 'c+');
    if ($handle === false) login_respond(503, ['error' => 'Layanan login sementara tidak tersedia.']);
    if (!flock($handle, LOCK_EX)) {
        fclose($handle);
        login_respond(503, ['error' => 'Layanan login sementara tidak tersedia.']);
    }

    $now = time();
    $stored = json_decode((string)stream_get_contents($handle), true);
    $attempts = is_array($stored) ? array_values(array_filter($stored, static function ($time) use ($now): bool {
        return is_int($time) && $time > $now - 600;
    })) : [];
    if (count($attempts) >= 30) {
        flock($handle, LOCK_UN);
        fclose($handle);
        header('Retry-After: 600');
        login_respond(429, ['error' => 'Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.']);
    }

    $attempts[] = $now;
    $encoded = json_encode($attempts);
    rewind($handle);
    ftruncate($handle, 0);
    $written = fwrite($handle, (string)$encoded);
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    if ($written !== strlen((string)$encoded)) login_respond(503, ['error' => 'Layanan login sementara tidak tersedia.']);
}

$local = [];
$adminConfig = dirname(__DIR__) . '/config/secrets.php';
$sharedConfig = dirname(__DIR__, 2) . '/config/secrets.php';
$localFile = $adminConfig;
if (is_file(dirname(__DIR__, 2) . '/includes/paths.php') && is_file($sharedConfig)) {
    $localFile = $sharedConfig;
} elseif (!is_file($localFile) && is_file(dirname(__DIR__, 2) . '/includes/paths.php')) {
    $localFile = $sharedConfig;
}
if (is_file($localFile)) {
    $loaded = require $localFile;
    if (is_array($loaded)) $local = $loaded;
}
$url = getenv('SUPABASE_URL') ?: ($local['url'] ?? '');
$anonKey = getenv('SUPABASE_ANON_KEY') ?: ($local['anon_key'] ?? '');
$serviceRoleKey = getenv('SUPABASE_SERVICE_ROLE_KEY') ?: ($local['service_role_key'] ?? '');
$managerEmail = strtolower(trim((string)(getenv('ADMIN_MANAGER_EMAIL') ?: ($local['admin_manager_email'] ?? ''))));
$managerUsername = strtolower(trim((string)(getenv('ADMIN_MANAGER_USERNAME') ?: ($local['admin_manager_username'] ?? ''))));
if ($managerUsername === '') $managerUsername = strtolower(trim((string)(strstr($managerEmail, '@', true) ?: '')));

if (!$url || !$anonKey || !$managerUsername || !filter_var($managerEmail, FILTER_VALIDATE_EMAIL)
    || preg_match('/YOUR-PROJECT|YOUR_SUPABASE|PLACEHOLDER/i', $url . ' ' . $anonKey)) {
    login_respond(503, ['error' => 'Konfigurasi login belum lengkap. Isi URL, anon key, admin_manager_email, dan admin_manager_username di admin/config/secrets.php atau environment variables Supabase.']);
}
if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'POST') {
    header('Allow: POST');
    login_respond(405, ['error' => 'Metode permintaan tidak diizinkan.']);
}
enforce_login_rate_limit();

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) login_respond(400, ['error' => 'Isi permintaan tidak valid.']);
$username = strtolower(trim((string)($body['username'] ?? '')));
$password = (string)($body['password'] ?? '');
$isEmail = filter_var($username, FILTER_VALIDATE_EMAIL) !== false;
if ((!$isEmail && preg_match('/^[a-z0-9][a-z0-9._-]{2,29}$/', $username) !== 1) || $password === '') {
    login_respond(401, ['error' => 'Username atau password salah.']);
}

$matches = [];
if ($isEmail) {
    $matches[] = $username;
} elseif ($managerUsername === $username) {
    $matches[] = $managerEmail;
} elseif ($serviceRoleKey !== '' && !preg_match('/YOUR_SUPABASE|PLACEHOLDER/i', $serviceRoleKey)) {
    foreach (login_users((string)$url, (string)$serviceRoleKey) as $user) {
        $email = strtolower(trim((string)($user['email'] ?? '')));
        $metadata = isset($user['user_metadata']) && is_array($user['user_metadata']) ? $user['user_metadata'] : [];
        $storedUsername = strtolower(trim((string)($metadata['username'] ?? '')));
        if ($storedUsername !== '') {
            if ($storedUsername === $username) $matches[] = $email;
        } elseif (strtolower(trim((string)(strstr($email, '@', true) ?: ''))) === $username) {
            $matches[] = $email;
        }
    }
}
if (count($matches) !== 1 || $matches[0] === '') {
    login_respond(401, ['error' => 'Username atau password salah.']);
}

$authenticated = login_supabase_request((string)$url, 'POST', '/auth/v1/token?grant_type=password', (string)$anonKey, (string)$anonKey, [
    'email' => $matches[0],
    'password' => $password,
]);
if ($authenticated['status'] === 400 || $authenticated['status'] === 401) {
    login_respond(401, ['error' => 'Username atau password salah.']);
}
if ($authenticated['status'] < 200 || $authenticated['status'] >= 300 || !is_array($authenticated['data'])
    || empty($authenticated['data']['access_token']) || empty($authenticated['data']['refresh_token'])) {
    login_respond(502, ['error' => 'Login gagal karena layanan autentikasi bermasalah. Coba lagi nanti.']);
}

login_respond(200, [
    'access_token' => (string)$authenticated['data']['access_token'],
    'refresh_token' => (string)$authenticated['data']['refresh_token'],
]);
