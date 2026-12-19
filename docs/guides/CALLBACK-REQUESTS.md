# Callback requests

The homepage offers an optional callback form below the residential prices. The visitor can submit a phone number directly. Name and property preference are optional. WhatsApp remains the main enquiry path.

## Hostinger setup

The callback receiver requires PHP 8 or later, HTTPS, and permission for PHP to write a directory beside the domain's document root. The website files stay in `public_html`. Callback data is created in `ftg-callback-private` one level above it.

1. After publishing to a PHP-enabled staging or production host, open `https://www.faisaltowngroups.com/callback/inbox.php` on the appropriate domain. The first request creates the private directory and a random `inbox-password.txt` file.
2. In Hostinger File Manager, open the domain directory above `public_html` and read `ftg-callback-private/inbox-password.txt`. Sign in to the inbox with the username `callbacks` and that password. Keep the password and private directory out of the public website.
3. Optionally create `ftg-callback-private/notification-email.txt` containing one recipient email address. The receiver attempts to send a notification through PHP mail after saving a new request. Test delivery on the host. Requests remain in the inbox if mail delivery fails.
4. Submit a test callback with your own number, check the inbox and CSV export, and verify that the phone link works. Check the form's error response and the WhatsApp alternative before advertising.

The inbox uses HTTPS and HTTP Basic authentication. If the login prompt repeats despite the correct password, confirm that Hostinger passes the Authorization header to PHP. The callback directory includes an Apache setting for this. The host must allow PHP access to the private directory outside the document root.

## Operations

The private inbox shows the latest 250 requests and exports all requests as CSV. The export includes available campaign and ad-click identifiers for follow-up. The private data file is `requests.json`. Keep a secure backup and archive or remove records when they are no longer needed. There is no automatic deletion. The receiver stops accepting new entries at its storage limit to protect existing records.

Requests are validated, rate-limited, and deduplicated for five minutes. A successful `callback_request` analytics event is emitted after the receiver confirms the request. The event contains attribution and page context, without the visitor's name or phone number. A WhatsApp click remains a separate event. Record qualified calls and visits in the sales process to measure actual outcomes.

The office address, hours, and Google Maps directions are managed in Pages CMS under Site Settings. Enter the office's own details there. The footer displays the directions link only for a valid Google Maps URL.
