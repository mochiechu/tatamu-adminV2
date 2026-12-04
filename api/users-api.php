<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    exit;
}

function supabase_request(string $base, string $method, string $path, string $apiKey, string $bearer, ?array $payload = null): array
{
    $curl = curl_init(rtrim($base, '/') . $path);
    if ($curl === false) return ['status' => 500, 'data' => null, 'error' => 'Tidak bisa menyiapkan koneksi Supabase.'];
    $headers = [
        'apikey: ' . $apiKey,
        'Authorization: Bearer ' . $bearer,
        'Content-Type: application/json',
    ];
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
    $error = curl_error($curl);
    curl_close($curl);
    if ($raw === false) {
        return ['status' => 502, 'data' => null, 'error' => 'Koneksi Supabase gagal: ' . ($error ?: 'tidak ada respons.')];
    }
    $decoded = json_decode($raw, true);
    return ['status' => $status, 'data' => is_array($decoded) ? $decoded : null, 'error' => 'Respons Supabase tidak valid.'];
}

function upstream_message(array $response): string
{
    $data = $response['data'] ?? [];
    foreach (['msg', 'message', 'error_description', 'error'] as $key) {
        if (isset($data[$key]) && is_string($data[$key])) return $data[$key];
    }
    return $response['error'] ?? 'Permintaan ke Supabase gagal.';
}

function user_summary(array $user): array
{
    global $managerEmail, $managerUsername;
    $metadata = isset($user['user_metadata']) && is_array($user['user_metadata']) ? $user['user_metadata'] : [];
    $email = (string)($user['email'] ?? '');
    $username = strtolower(trim((string)($metadata['username'] ?? '')));
    if ($username === '') {
        $username = strtolower(trim((string)(strstr($email, '@', true) ?: $email)));
        if (strtolower(trim($email)) === $managerEmail && $managerUsername !== '') $username = $managerUsername;
    }
    return [
        'id' => (string)($user['id'] ?? ''),
        'username' => $username,
        'name' => (string)($metadata['name'] ?? $metadata['full_name'] ?? ''),
        'created_at' => (string)($user['created_at'] ?? ''),
        'last_sign_in_at' => (string)($user['last_sign_in_at'] ?? ''),
        'protected' => strtolower(trim($email)) === $managerEmail,
    ];
}

function normalize_username(string $value): string
{
    return strtolower(trim($value));
}

function valid_username(string $value): bool
{
    return preg_match('/^[a-z0-9][a-z0-9._-]{2,29}$/', $value) === 1;
}

function username_email(string $username): string
{
    return $username . '@admin.tatamu.invalid';
}

function all_auth_users(): array
{
    global $url, $serviceRoleKey;
    $users = [];
    for ($page = 1; $page <= 100; $page++) {
        $response = supabase_request((string)$url, 'GET', '/auth/v1/admin/users?page=' . $page . '&per_page=100', (string)$serviceRoleKey, (string)$serviceRoleKey);
        if ($response['status'] < 200 || $response['status'] >= 300 || !isset($response['data']['users']) || !is_array($response['data']['users'])) {
            respond($response['status'] >= 400 ? $response['status'] : 502, ['error' => upstream_message($response)]);
        }
        $batch = $response['data']['users'];
        foreach ($batch as $user) {
            if (is_array($user)) $users[] = $user;
        }
        if (count($batch) < 100) return $users;
    }
    respond(413, ['error' => 'Daftar akun terlalu besar untuk dimuat sekaligus.']);
}

function username_for_user(array $user): string
{
    global $managerEmail, $managerUsername;
    $metadata = isset($user['user_metadata']) && is_array($user['user_metadata']) ? $user['user_metadata'] : [];
    $username = normalize_username((string)($metadata['username'] ?? ''));
    if ($username !== '') return $username;
    $email = strtolower(trim((string)($user['email'] ?? '')));
    if ($email === $managerEmail && $managerUsername !== '') return $managerUsername;
    return normalize_username((string)(strstr($email, '@', true) ?: $email));
}

function text_length(string $value): int
{
    $count = preg_match_all('/./us', $value, $matches);
    return $count === false ? strlen($value) : $count;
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
$managerUsername = normalize_username((string)(getenv('ADMIN_MANAGER_USERNAME') ?: ($local['admin_manager_username'] ?? '')));
if ($managerUsername === '') $managerUsername = normalize_username((string)(strstr($managerEmail, '@', true) ?: ''));
if (!valid_username($managerUsername)) $managerUsername = '';

if (!$url || !$anonKey || !$serviceRoleKey || !filter_var($managerEmail, FILTER_VALIDATE_EMAIL)
    || preg_match('/YOUR-PROJECT|YOUR_SUPABASE|PLACEHOLDER/i', $url . ' ' . $anonKey . ' ' . $serviceRoleKey)) {
    respond(503, ['error' => 'Pengelolaan akun belum dikonfigurasi. Isi service_role_key dan admin_manager_email di admin/config/secrets.php atau environment variables Supabase.']);
}

$headers = function_exists('getallheaders') ? getallheaders() : [];
$authorization = '';
foreach ($headers as $name => $value) {
    if (strcasecmp((string)$name, 'Authorization') === 0) $authorization = (string)$value;
}
if ($authorization === '' && isset($_SERVER['HTTP_AUTHORIZATION'])) $authorization = (string)$_SERVER['HTTP_AUTHORIZATION'];
if ($authorization === '' && isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) $authorization = (string)$_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
if (!preg_match('/^Bearer\s+([A-Za-z0-9._~+\/=-]+)$/', $authorization, $matches)) {
    respond(401, ['error' => 'Sesi login tidak valid. Silakan masuk kembali.']);
}
$accessToken = $matches[1];
$verified = supabase_request((string)$url, 'GET', '/auth/v1/user', (string)$anonKey, $accessToken);
if ($verified['status'] === 401) {
    respond(401, ['error' => 'Sesi login tidak valid atau sudah kedaluwarsa.']);
}
if ($verified['status'] !== 200 || !is_array($verified['data'])) {
    respond(502, ['error' => 'Sesi login tidak dapat diverifikasi ke Supabase. Coba lagi nanti.']);
}
$currentUser = $verified['data'];
$currentEmail = strtolower(trim((string)($currentUser['email'] ?? '')));
if ($currentEmail === '' || !hash_equals($managerEmail, $currentEmail)) {
    respond(403, ['error' => 'Hanya akun pengelola yang diizinkan mengelola akun admin.']);
}

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if (!in_array($method, ['GET', 'POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    respond(405, ['error' => 'Metode permintaan tidak diizinkan.']);
}
$body = [];
if (in_array($method, ['POST', 'PUT'], true)) {
    $decoded = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($decoded)) respond(400, ['error' => 'Isi permintaan tidak valid.']);
    $body = $decoded;
}

if ($method === 'GET') {
    $users = array_map('user_summary', all_auth_users());
    usort($users, static function (array $a, array $b): int {
        return strcmp($b['created_at'], $a['created_at']);
    });
    respond(200, ['users' => $users, 'current_user_id' => (string)($currentUser['id'] ?? '')]);
}

$id = trim((string)($_GET['id'] ?? ''));
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $id)) {
    if ($method !== 'POST') respond(400, ['error' => 'ID akun tidak valid.']);
}

if ($method === 'POST') {
    $username = normalize_username((string)($body['username'] ?? ''));
    $name = trim((string)($body['name'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if (!valid_username($username)) respond(400, ['error' => 'Username harus 3–30 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.']);
    if ($name === '' || text_length($name) > 100) respond(400, ['error' => 'Nama wajib diisi dan maksimal 100 karakter.']);
    if (text_length($password) < 8) respond(400, ['error' => 'Password minimal 8 karakter.']);
    foreach (all_auth_users() as $existingUser) {
        if (username_for_user($existingUser) === $username) respond(409, ['error' => 'Username sudah digunakan.']);
    }
    $created = supabase_request((string)$url, 'POST', '/auth/v1/admin/users', (string)$serviceRoleKey, (string)$serviceRoleKey, [
        'email' => username_email($username),
        'password' => $password,
        'email_confirm' => true,
        'user_metadata' => ['username' => $username, 'name' => $name, 'full_name' => $name],
        'app_metadata' => ['role' => 'admin'],
    ]);
    if ($created['status'] < 200 || $created['status'] >= 300 || !is_array($created['data'])) {
        respond($created['status'] >= 400 ? $created['status'] : 502, ['error' => upstream_message($created)]);
    }
    respond(201, ['user' => user_summary($created['data'])]);
}

if ($method === 'PUT') {
    $username = normalize_username((string)($body['username'] ?? ''));
    $name = trim((string)($body['name'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if (!valid_username($username)) respond(400, ['error' => 'Username harus 3–30 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.']);
    if ($name === '' || text_length($name) > 100) respond(400, ['error' => 'Nama wajib diisi dan maksimal 100 karakter.']);
    if ($password !== '' && text_length($password) < 8) respond(400, ['error' => 'Password baru minimal 8 karakter.']);
    foreach (all_auth_users() as $existingUser) {
        if ((string)($existingUser['id'] ?? '') !== $id && username_for_user($existingUser) === $username) {
            respond(409, ['error' => 'Username sudah digunakan.']);
        }
    }
    $existing = supabase_request((string)$url, 'GET', '/auth/v1/admin/users/' . rawurlencode($id), (string)$serviceRoleKey, (string)$serviceRoleKey);
    if ($existing['status'] < 200 || $existing['status'] >= 300 || !is_array($existing['data'])) {
        respond($existing['status'] >= 400 ? $existing['status'] : 502, ['error' => upstream_message($existing)]);
    }
    $user = isset($existing['data']['user']) && is_array($existing['data']['user']) ? $existing['data']['user'] : $existing['data'];
    $metadata = isset($user['user_metadata']) && is_array($user['user_metadata']) ? $user['user_metadata'] : [];
    $metadata['username'] = $username;
    $metadata['name'] = $name;
    $metadata['full_name'] = $name;
    $changes = ['user_metadata' => $metadata];
    if (strtolower(trim((string)($user['email'] ?? ''))) !== $managerEmail) {
        $changes['email'] = username_email($username);
        $changes['email_confirm'] = true;
    }
    if ($password !== '') $changes['password'] = $password;
    $updated = supabase_request((string)$url, 'PUT', '/auth/v1/admin/users/' . rawurlencode($id), (string)$serviceRoleKey, (string)$serviceRoleKey, $changes);
    if ($updated['status'] < 200 || $updated['status'] >= 300 || !is_array($updated['data'])) {
        respond($updated['status'] >= 400 ? $updated['status'] : 502, ['error' => upstream_message($updated)]);
    }
    $updatedUser = isset($updated['data']['user']) && is_array($updated['data']['user']) ? $updated['data']['user'] : $updated['data'];
    respond(200, ['user' => user_summary($updatedUser)]);
}

if ($method === 'DELETE') {
    if ($id === (string)($currentUser['id'] ?? '')) respond(400, ['error' => 'Akun pengelola yang sedang digunakan tidak dapat dihapus.']);
    $target = supabase_request((string)$url, 'GET', '/auth/v1/admin/users/' . rawurlencode($id), (string)$serviceRoleKey, (string)$serviceRoleKey);
    if ($target['status'] < 200 || $target['status'] >= 300 || !is_array($target['data'])) {
        respond($target['status'] >= 400 ? $target['status'] : 502, ['error' => upstream_message($target)]);
    }
    $targetUser = isset($target['data']['user']) && is_array($target['data']['user']) ? $target['data']['user'] : $target['data'];
    if (strtolower(trim((string)($targetUser['email'] ?? ''))) === $managerEmail) {
        respond(400, ['error' => 'Akun pengelola utama tidak dapat dihapus.']);
    }
    $deleted = supabase_request((string)$url, 'DELETE', '/auth/v1/admin/users/' . rawurlencode($id), (string)$serviceRoleKey, (string)$serviceRoleKey);
    if ($deleted['status'] < 200 || $deleted['status'] >= 300) {
        respond($deleted['status'] >= 400 ? $deleted['status'] : 502, ['error' => upstream_message($deleted)]);
    }
    respond(200, ['success' => true]);
}

respond(405, ['error' => 'Metode permintaan tidak diizinkan.']);
