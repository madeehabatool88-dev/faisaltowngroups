<?php
declare(strict_types=1);
ini_set('display_errors', '0');
define('FTG_CALLBACK_INTERNAL', true);
require __DIR__.'/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    ftg_callback_response(405, false, 'Please submit the callback form on our website.');
    exit;
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192 || !ftg_callback_origin_allowed($_SERVER)) {
    ftg_callback_response(403, false, 'Please submit the callback form on our website.');
    exit;
}
try {
    $payload = ftg_callback_payload($_POST);
    $root = $_SERVER['DOCUMENT_ROOT'] ?? '';
    $result = ftg_callback_save($root, $payload, $_SERVER['REMOTE_ADDR'] ?? '');
    if ($result['limited']) {
        ftg_callback_response(429, false, 'Too many requests. Please try later or call us.');
        exit;
    }
    if ($result['created']) {
        ftg_callback_notify($root);
    }
    ftg_callback_response(200, true, 'Your callback request was received.', ['created' => $result['created']]);
} catch (InvalidArgumentException $error) {
    ftg_callback_response(422, false, $error->getMessage());
} catch (Throwable $error) {
    error_log('FaisalTown Groups callback storage unavailable');
    ftg_callback_response(503, false, 'We couldn’t receive the request. Please try again or call us.');
}
