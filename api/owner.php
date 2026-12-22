<?php
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}
try {
    $private = dirname(__DIR__, 2) . '/dragonlance-private/';
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'GET' && $method !== 'POST') respond(405, []);
    if ($method === 'POST' && ($_SERVER['HTTP_X_DRAGONLANCE'] ?? '') !== 'owner') respond(403, []);
    session_name('__Host-dragonlance');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_set_cookie_params(['path'=>'/', 'domain'=>'', 'secure'=>true, 'httponly'=>true, 'samesite'=>'Strict']);
    if (!session_start()) respond(503, []);
    $hash = require $private . 'owner.php';
    $active = ($_SESSION['until'] ?? 0) > time() &&
        hash_equals(hash('sha256', $hash), $_SESSION['version'] ?? '');
    if ($method === 'GET') respond(200, ['owner'=>$active]);
    $data = json_decode(file_get_contents('php://input', false, null, 0, 8192), true);
    $action = $data['action'] ?? '';
    if ($action === 'login') {
        $password = $data['password'] ?? '';
        if (!is_string($password) || strlen($password) !== 32 || !password_verify($password, $hash)) {
            respond(401, []);
        }
        if (!session_regenerate_id(true)) respond(503, []);
        $_SESSION = ['version'=>hash('sha256', $hash), 'until'=>time()+3600];
        respond(200, ['owner'=>true]);
    }
    if ($action === 'logout') {
        $_SESSION = [];
        session_destroy();
        respond(200, ['owner'=>false]);
    }
    if (!$active) respond(401, []);
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    if ($action !== 'set' || !$id || $id < 1 || !is_bool($data['collected'] ?? null)) respond(400, []);
    $details = $data['details'] ?? [];
    if (!is_array($details) || array_diff_key($details, ['Edition'=>1, 'Version'=>1])) respond(400, []);
    $columns = ['Collected = ?'];
    $values = [(int)$data['collected']];
    foreach (['Edition', 'Version'] as $field) {
        if (!$data['collected'] || !array_key_exists($field, $details)) continue;
        $value = $details[$field];
        if (!is_string($value) || !preg_match('/^[^\x00-\x1F]{0,255}\z/u', $value)) respond(400, []);
        $columns[] = "`$field` = ?";
        $values[] = trim($value);
    }
    $values[] = $id;
    $db = require $private . 'db.php';
    $pdo = new PDO('mysql:host='.$db['host'].';dbname='.$db['dbname'].';charset=utf8',
        $db['username'], $db['password'], [
            PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
            PDO::MYSQL_ATTR_FOUND_ROWS=>true,
        ]);
    $update = $pdo->prepare('UPDATE books SET '.implode(', ', $columns).' WHERE Id = ? LIMIT 1');
    $update->execute($values);
    if ($update->rowCount() !== 1) respond(404, []);
    respond(200, ['owner'=>true, 'saved'=>true]);
} catch (Throwable $e) {
    error_log('Collection editor: '.get_class($e));
    respond(500, []);
}
