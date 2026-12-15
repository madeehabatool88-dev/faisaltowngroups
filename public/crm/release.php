<?php
declare(strict_types=1);
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
if (isset($_GET['api'])) {
    require __DIR__.'/index.php';
    exit;
}
$privateDir = dirname(__DIR__, 2).'/ftg-private/';
$files = [__FILE__, __DIR__.'/index.php', __DIR__.'/client.js',
          __DIR__.'/ftg-reminders.js', __DIR__.'/manifest.webmanifest',
          __DIR__.'/update-banner.js', $privateDir.'shell.html',
          $privateDir.'logic.php', $privateDir.'save.php'];
$hash = hash_init('sha256');
foreach ($files as $file) {
    if (!is_readable($file)) {
        if (strpos($file, $privateDir) === 0) continue;
        if (isset($_GET['version'])) { http_response_code(503); exit; }
        require __DIR__.'/index.php';
        exit;
    }
    hash_update($hash, hash_file('sha256', $file));
}
$release = hash_final($hash);
if (isset($_GET['version'])) {
    header('Content-Type: text/plain;charset=utf-8');
    echo $release;
    exit;
}
ob_start(static function ($html) use ($release) {
    $client = '<script type="module" src="/crm/client.js"></script>';
    $scripts = '<script defer data-release="'.$release.'" src="/crm/update-banner.js?v='.$release.'"></script>'
             . '<script type="module" src="/crm/client.js?v='.$release.'"></script>';
    return str_replace($client, $scripts, $html);
});
require __DIR__.'/index.php';

