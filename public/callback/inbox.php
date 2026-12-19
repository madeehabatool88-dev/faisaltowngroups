<?php
declare(strict_types=1);
ini_set('display_errors', '0');
define('FTG_CALLBACK_INTERNAL', true);
require __DIR__.'/lib.php';

header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    http_response_code(405);
    exit;
}
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
    (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
if (!$https && !(PHP_SAPI === 'cli-server' && getenv('FTG_CALLBACK_TEST_ORIGIN'))) {
    header('Location: https://www.faisaltowngroups.com/callback/inbox.php', true, 302);
    exit;
}
try {
    $root = $_SERVER['DOCUMENT_ROOT'] ?? '';
    $password = ftg_callback_locked($root, fn($directory) => ftg_callback_password($directory));
    $user = $_SERVER['PHP_AUTH_USER'] ?? '';
    $provided = $_SERVER['PHP_AUTH_PW'] ?? '';
    if ($user === '') {
        $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
        if (preg_match('/^Basic\s+(.+)$/i', $authorization, $match)) {
            $decoded = base64_decode($match[1], true);
            if (is_string($decoded) && str_contains($decoded, ':')) {
                [$user, $provided] = explode(':', $decoded, 2);
            }
        }
    }
    if ($user !== 'callbacks' || !is_string($provided) || !hash_equals($password, $provided)) {
        header('WWW-Authenticate: Basic realm="FaisalTown Groups callbacks", charset="UTF-8"');
        http_response_code(401);
        echo 'Authentication required.';
        exit;
    }
    $state = ftg_callback_locked($root, fn($directory) => ftg_callback_read($directory));
    $leads = array_reverse($state['leads']);
} catch (Throwable $error) {
    error_log('FaisalTown Groups callback inbox unavailable');
    http_response_code(503);
    echo 'The callback inbox is unavailable.';
    exit;
}

$zone = new DateTimeZone('Asia/Karachi');
$date = static fn($timestamp) => (new DateTimeImmutable('@'.(int) $timestamp))->setTimezone($zone)->format('Y-m-d H:i');
$escape = static fn($value) => htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$csvCell = static function ($value): string {
    $value = (string) $value;
    // Prevent spreadsheet formulas when the CSV is opened in Excel or Sheets.
    return preg_match('/^[\s]*[=+\-@]/u', $value) ? "'".$value : $value;
};
if (isset($_GET['export']) && $_GET['export'] === '1') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="faisaltown-callbacks.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['Received (PKT)', 'Name', 'Phone', 'Interest', 'Source', 'Campaign', 'GCLID', 'GBRAID', 'WBRAID']);
    foreach ($leads as $lead) {
        $a = $lead['attribution'] ?? [];
        fputcsv($out, array_map($csvCell, [
            $date($lead['created_at'] ?? 0), $lead['name'] ?? '', $lead['phone'] ?? '',
            $lead['interest'] ?? '', $a['utm_source'] ?? '', $a['utm_campaign'] ?? '',
            $a['gclid'] ?? '', $a['gbraid'] ?? '', $a['wbraid'] ?? '',
        ]));
    }
    fclose($out);
    exit;
}
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Callback inbox | FaisalTown Groups</title>
  <style>
    body{font:1rem/1.5 system-ui,sans-serif;color:#242126;background:#fbfaf7;max-width:70rem;margin:2rem auto;padding:0 1rem}
    h1{color:#40111c}a{color:#641323}table{border-collapse:collapse;width:100%;background:white}
    th,td{text-align:left;border-bottom:1px solid #d9d5ce;padding:.65rem;vertical-align:top}
    .scroll{overflow:auto}a:focus-visible{outline:3px solid #8a6420;outline-offset:3px}
  </style>
</head>
<body>
  <h1>Callback inbox</h1>
  <p><?= count($leads) ?> requests received. Times are Pakistan time.</p>
  <p><a href="?export=1">Export all requests as CSV</a></p>
  <?php if (!$leads): ?>
    <p>No callback requests yet.</p>
  <?php else: ?>
    <div class="scroll">
      <table>
        <thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Interest</th><th>Campaign</th></tr></thead>
        <tbody>
        <?php foreach (array_slice($leads, 0, 250) as $lead): ?>
          <tr>
            <td><?= $escape($date($lead['created_at'] ?? 0)) ?></td>
            <td><?= $escape($lead['name'] ?? '') ?></td>
            <td><a href="tel:<?= $escape($lead['phone'] ?? '') ?>"><?= $escape($lead['phone'] ?? '') ?></a></td>
            <td><?= $escape($lead['interest'] ?? '') ?></td>
            <td><?= $escape($lead['attribution']['utm_campaign'] ?? '') ?></td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <?php if (count($leads) > 250): ?><p>Showing the latest 250. Export the CSV for all requests.</p><?php endif; ?>
  <?php endif; ?>
</body>
</html>
