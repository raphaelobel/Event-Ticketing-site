# Event-Ticketing-site

A site that lists upcoming events and lets users buy tickets with M-Pesa.

## Run locally

1. Copy `.env.example` to `.env`.
2. Set the Daraja credentials for the environment you want to use.
3. Run `npm install` and then `npm start`.
4. Open `http://localhost:3000`.

The server uses the Daraja sandbox by default. Sandbox credentials and the
sandbox shortcode (`174379`) are required for sandbox testing; sandbox requests
do not charge real customers. To accept live payments, set
`DARAJA_ENVIRONMENT=production` and configure the production consumer key,
consumer secret, passkey, and shortcode issued for your M-Pesa business.

## Callback URL

Safaricom must be able to reach `POST /api/mpesa/callback` over public HTTPS.
When the app is accessed through its public Railway domain, the server builds
the callback URL from that incoming public host. For local testing, set
`CALLBACK_URL` to the current HTTPS URL provided by an active tunnel, ending in
`/api/mpesa/callback`; `localhost` is not reachable by Safaricom. Set the
`DARAJA_*` variables in Railway's service variables for deployments, and do not
commit `.env` or production credentials.
