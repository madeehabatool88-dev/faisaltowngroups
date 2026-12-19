<?php
declare(strict_types=1);

if (!defined('FTG_CALLBACK_INTERNAL')) {
    http_response_code(404);
    exit;
}

function ftg_callback_directory(string $documentRoot): string
{
    $public = realpath(dirname(__DIR__));
    $root = $documentRoot !== '' ? realpath($documentRoot) : false;
    if ($public === false || $root === false || $public !== $root) {
        throw new RuntimeException('Unexpected document root');
    }
    $directory = dirname($public).'/ftg-callback-private';
    if (is_link($directory) || (!is_dir($directory) && !@mkdir($directory, 0700) && !is_dir($directory))) {
        throw new RuntimeException('Private storage unavailable');
    }
    $resolved = realpath($directory);
    if ($resolved === false || dirname($resolved) !== dirname($public) || $resolved === $public) {
        throw new RuntimeException('Unsafe private storage');
    }
    return $resolved;
}

function ftg_callback_locked(string $documentRoot, callable $operation)
{
    umask(0077);
    $directory = ftg_callback_directory($documentRoot);
    $lockPath = $directory.'/.lock';
    if (is_link($lockPath) || !($lock = @fopen($lockPath, 'c'))) {
        throw new RuntimeException('Lock unavailable');
    }
    try {
        if (!flock($lock, LOCK_EX)) {
            throw new RuntimeException('Lock unavailable');
        }
        return $operation($directory);
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

// Call while holding the private storage lock.
function ftg_callback_password(string $directory): string
{
    $path = $directory.'/inbox-password.txt';
    if (is_link($path)) {
        throw new RuntimeException('Unsafe password file');
    }
    if (!is_file($path)) {
        $password = bin2hex(random_bytes(32));
        if (file_put_contents($path, $password."\n") !== 65) {
            throw new RuntimeException('Password unavailable');
        }
        @chmod($path, 0600);
    }
    $password = trim((string) file_get_contents($path));
    if (!preg_match('/^[a-f0-9]{64}$/D', $password)) {
        throw new RuntimeException('Password unavailable');
    }
    return $password;
}

function ftg_callback_origin_allowed(array $server): bool
{
    if (($server['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
        return false;
    }
    $allowed = ['https://www.faisaltowngroups.com', 'https://faisaltowngroups.com'];
    if (PHP_SAPI === 'cli-server' && getenv('FTG_CALLBACK_TEST_ORIGIN')) {
        $allowed[] = (string) getenv('FTG_CALLBACK_TEST_ORIGIN');
    }
    $origin = $server['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        return in_array(rtrim($origin, '/'), $allowed, true);
    }
    $referer = parse_url($server['HTTP_REFERER'] ?? '');
    if (!is_array($referer) || !isset($referer['scheme'], $referer['host'])) {
        return false;
    }
    $origin = strtolower($referer['scheme'].'://'.$referer['host']).(isset($referer['port']) ? ':'.$referer['port'] : '');
    return in_array($origin, $allowed, true);
}

function ftg_callback_text($value, int $max): string
{
    if (!is_string($value)) {
        throw new InvalidArgumentException('Please check the fields and try again.');
    }
    $value = trim($value);
    if (!preg_match('/^[^\x00-\x1F\x7F]*$/uD', $value) ||
        !preg_match('/^.{0,'.$max.'}$/usD', $value)) {
        throw new InvalidArgumentException('Please check the fields and try again.');
    }
    return $value;
}

function ftg_callback_payload(array $post): array
{
    if (ftg_callback_text($post['website'] ?? '', 200) !== '') {
        throw new InvalidArgumentException('Please check the fields and try again.');
    }
    $name = ftg_callback_text($post['name'] ?? '', 80);
    $interest = ftg_callback_text($post['interest'] ?? '', 100);
    $phone = ftg_callback_text($post['phone'] ?? '', 30);
    $phone = preg_replace('/[\s().-]+/u', '', $phone) ?? '';
    if (preg_match('/^03\d{9}$/D', $phone)) {
        $phone = '+92'.substr($phone, 1);
    } elseif (str_starts_with($phone, '00')) {
        $phone = '+'.substr($phone, 2);
    } elseif (preg_match('/^92\d{10}$/D', $phone)) {
        $phone = '+'.$phone;
    }
    if (!preg_match('/^\+[1-9]\d{7,14}$/D', $phone)) {
        throw new InvalidArgumentException('Enter a valid phone number, including the country code for overseas numbers.');
    }
    $attribution = [];
    foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'] as $key) {
        $value = $post[$key] ?? '';
        if (is_string($value)) {
            $value = substr(preg_replace('/[^a-zA-Z0-9 _.-]/', '', $value) ?? '', 0, 160);
            if ($value !== '') {
                $attribution[$key] = $value;
            }
        }
    }
    return ['name' => $name, 'phone' => $phone, 'interest' => $interest, 'attribution' => $attribution];
}

function ftg_callback_read(string $directory): array
{
    $path = $directory.'/requests.json';
    if (is_link($path)) {
        throw new RuntimeException('Unsafe storage file');
    }
    if (!is_file($path)) {
        return ['leads' => [], 'attempts' => [], 'recent' => []];
    }
    if (filesize($path) > 16777216) {
        throw new RuntimeException('Storage capacity reached');
    }
    $contents = file_get_contents($path);
    $state = json_decode($contents === false ? '' : $contents, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($state) || !isset($state['leads'], $state['attempts'], $state['recent']) ||
        !is_array($state['leads']) || !is_array($state['attempts']) || !is_array($state['recent'])) {
        throw new RuntimeException('Invalid storage file');
    }
    return $state;
}

function ftg_callback_write(string $directory, array $state): void
{
    $json = json_encode($state, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    if (strlen($json) > 16777216) {
        throw new RuntimeException('Storage capacity reached');
    }
    $temporary = tempnam($directory, '.requests-');
    if ($temporary === false) {
        throw new RuntimeException('Storage unavailable');
    }
    try {
        @chmod($temporary, 0600);
        if (file_put_contents($temporary, $json) !== strlen($json) || !rename($temporary, $directory.'/requests.json')) {
            throw new RuntimeException('Storage unavailable');
        }
    } finally {
        if (is_file($temporary)) {
            @unlink($temporary);
        }
    }
}

function ftg_callback_save(string $documentRoot, array $payload, string $ip, ?int $now = null): array
{
    $now = $now ?? time();
    return ftg_callback_locked($documentRoot, function (string $directory) use ($payload, $ip, $now): array {
        $key = ftg_callback_password($directory);
        $ipKey = hash_hmac('sha256', filter_var($ip, FILTER_VALIDATE_IP) ? $ip : 'unknown', $key);
        $state = ftg_callback_read($directory);
        $state['recent'] = array_values(array_filter($state['recent'], fn($time) => is_int($time) && $time > $now - 3600));
        foreach ($state['attempts'] as $hash => $times) {
            $times = is_array($times) ? array_values(array_filter($times, fn($time) => is_int($time) && $time > $now - 86400)) : [];
            if ($times) {
                $state['attempts'][$hash] = $times;
            } else {
                unset($state['attempts'][$hash]);
            }
        }
        $attempts = $state['attempts'][$ipKey] ?? [];
        $shortWindow = array_filter($attempts, fn($time) => $time > $now - 900);
        if (count($shortWindow) >= 10 || count($attempts) >= 100 || count($state['recent']) >= 300) {
            return ['limited' => true, 'created' => false];
        }
        $state['attempts'][$ipKey][] = $now;
        $state['recent'][] = $now;
        $created = true;
        for ($i = count($state['leads']) - 1; $i >= 0; $i--) {
            $lead = $state['leads'][$i];
            if (($lead['created_at'] ?? 0) <= $now - 300) {
                break;
            }
            if (($lead['phone'] ?? '') === $payload['phone'] && ($lead['interest'] ?? '') === $payload['interest']) {
                $created = false;
                break;
            }
        }
        if ($created) {
            if (count($state['leads']) >= 10000) {
                throw new RuntimeException('Storage capacity reached');
            }
            $state['leads'][] = ['id' => bin2hex(random_bytes(8)), 'created_at' => $now, 'source' => 'pricing_callback'] + $payload;
        }
        ftg_callback_write($directory, $state);
        return ['limited' => false, 'created' => $created];
    });
}

function ftg_callback_notify(string $documentRoot): void
{
    try {
        $directory = ftg_callback_directory($documentRoot);
        $path = $directory.'/notification-email.txt';
        if (is_link($path) || !is_file($path)) {
            return;
        }
        $email = trim((string) file_get_contents($path));
        if (filter_var($email, FILTER_VALIDATE_EMAIL) && function_exists('mail')) {
            @mail($email, 'New FaisalTown Groups callback request',
                "A callback request is ready in the protected inbox.\nhttps://www.faisaltowngroups.com/callback/inbox.php\n",
                'From: FaisalTown Groups <callbacks@faisaltowngroups.com>');
        }
    } catch (Throwable $error) {
        // The request is already saved. Notification is optional.
    }
}

function ftg_callback_response(int $status, bool $ok, string $message, array $extra = []): void
{
    http_response_code($status);
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex');
    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message] + $extra, JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        $safe = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        echo '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'.
            '<title>FaisalTown Groups callback</title><body style="font:1rem/1.6 system-ui;max-width:36rem;margin:3rem auto;padding:0 1rem">'.
            '<h1>Callback request</h1><p>'.$safe.'</p><p><a href="/#callback">Return to the page</a> · '.
            '<a href="tel:+923286123456">Call +92 328 6123456</a></p></body></html>';
    }
}
