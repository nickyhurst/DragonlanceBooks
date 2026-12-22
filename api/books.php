<?php
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

try {
    // The private directory sits beside the web root.
    $file = dirname(__DIR__, 2) . '/dragonlance-private/db.php';
    if (!is_readable($file)) {
        throw new RuntimeException('Configuration unavailable');
    }
    $db = require $file;
    if (!isset($db['host'], $db['dbname'], $db['username'], $db['password'])) {
        throw new RuntimeException('Configuration incomplete');
    }
    $pdo = new PDO(
        'mysql:host=' . $db['host'] . ';dbname=' . $db['dbname'] . ';charset=utf8',
        $db['username'],
        $db['password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    $books = $pdo->query('SELECT * FROM books')->fetchAll(PDO::FETCH_ASSOC);
    $json = json_encode($books, JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        throw new RuntimeException('Encoding failed');
    }
    echo $json;
} catch (Throwable $e) {
    error_log('Dragonlance catalog request failed: ' . get_class($e));
    http_response_code(500);
    echo '{"error":"Catalog unavailable"}';
}
