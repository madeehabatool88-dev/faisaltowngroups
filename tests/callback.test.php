<?php
declare(strict_types=1);

function check_callback(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function remove_callback_fixture(string $path): void
{
    if (is_dir($path) && !is_link($path)) {
        foreach (array_diff(scandir($path), ['.', '..']) as $entry) {
            remove_callback_fixture($path.'/'.$entry);
        }
        rmdir($path);
    } elseif (file_exists($path) || is_link($path)) {
        unlink($path);
    }
}

$fixture = sys_get_temp_dir().'/ftg-callback-test-'.bin2hex(random_bytes(8));
$root = $fixture.'/public_html';
mkdir($root.'/callback', 0700, true);
copy(__DIR__.'/../public/callback/lib.php', $root.'/callback/lib.php');
define('FTG_CALLBACK_INTERNAL', true);
require $root.'/callback/lib.php';
try {
    check_callback(ftg_callback_origin_allowed(['HTTP_ORIGIN' => 'https://www.faisaltowngroups.com']), 'Official origin rejected');
    check_callback(!ftg_callback_origin_allowed(['HTTP_ORIGIN' => 'https://evil.example']), 'Foreign origin accepted');
    check_callback(!ftg_callback_origin_allowed(['HTTP_ORIGIN' => 'https://www.faisaltowngroups.com', 'HTTP_SEC_FETCH_SITE' => 'cross-site']), 'Cross-site request accepted');
    $payload = ftg_callback_payload([
        'name' => 'Test Buyer', 'phone' => '0328 6123456', 'interest' => '8 Marla',
        'utm_campaign' => 'Phase 2', 'gclid' => 'test-id',
    ]);
    check_callback($payload['phone'] === '+923286123456', 'Pakistan phone normalization failed');
    check_callback($payload['attribution']['gclid'] === 'test-id', 'Attribution missing');
    check_callback(ftg_callback_payload(['phone' => '00447123456789'])['phone'] === '+447123456789', 'International phone normalization failed');
    foreach ([['phone' => '123'], ['phone' => '+923286123456', 'website' => 'spam'], ['phone' => '+923286123456', 'name' => "A\nB"]] as $invalid) {
        try {
            ftg_callback_payload($invalid);
            throw new RuntimeException('Invalid input accepted');
        } catch (InvalidArgumentException $expected) {
        }
    }
    $now = 1800000000;
    check_callback(ftg_callback_save($root, $payload, '192.0.2.1', $now)['created'], 'First request not saved');
    $duplicate = ftg_callback_save($root, $payload, '192.0.2.1', $now + 1);
    check_callback(!$duplicate['created'] && !$duplicate['limited'], 'Duplicate was not safely acknowledged');
    for ($i = 2; $i < 10; $i++) {
        ftg_callback_save($root, $payload, '192.0.2.1', $now + $i);
    }
    check_callback(ftg_callback_save($root, $payload, '192.0.2.1', $now + 10)['limited'], 'Rate limit missing');
    check_callback(ftg_callback_save($root, $payload, '192.0.2.2', $now + 400)['created'], 'Independent request rejected');
    $private = $fixture.'/ftg-callback-private';
    $state = ftg_callback_read($private);
    check_callback(count($state['leads']) === 2, 'Unexpected request count');
    check_callback(strlen(trim(file_get_contents($private.'/inbox-password.txt'))) === 64, 'Inbox password missing');
    check_callback(!str_contains(file_get_contents($private.'/requests.json'), '192.0.2.1'), 'Raw network address stored');
    check_callback(!is_dir($root.'/ftg-callback-private'), 'Storage must be outside document root');
    echo "Callback tests passed.\n";
} finally {
    remove_callback_fixture($fixture);
}
