require("dotenv").config();

const express = require("express");
const axios = require("axios");
const path = require("node:path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.static(__dirname));

app.get("/dashboard", (req, res) => {
    res.sendFile(path.join(__dirname, "admin.html"));
});

// Temporary payment storage for sandbox testing
const payments = new Map();

// Nairobi timestamp
function getTimestamp() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const p = Object.fromEntries(parts.map(x => [x.type, x.value]));

    return `${p.year}${p.month}${p.day}${p.hour}${p.minute}${p.second}`;
}

function normalizePhoneNumber(phone) {
    let number = String(phone || "").replace(/[\s+-]/g, "");

    if (number.startsWith("0")) {
        number = "254" + number.substring(1);
    } else if (/^[17]\d{8}$/.test(number)) {
        number = "254" + number;
    }

    return number;
}

function getCallbackUrl(req) {
    const forwardedHost = req.get("x-forwarded-host");
    const forwardedProtocol = req.get("x-forwarded-proto");
    const host = forwardedHost || req.get("host");
    const protocol = forwardedProtocol || req.protocol;

    if (host && !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)) {
        return `${protocol === "https" ? "https" : "http"}://${host}/api/mpesa/callback`;
    }

    return process.env.CALLBACK_URL;
}

function getDarajaBaseUrl() {
    const environment = (process.env.DARAJA_ENVIRONMENT || "sandbox")
        .toLowerCase();

    if (environment === "sandbox") {
        return "https://sandbox.safaricom.co.ke";
    }

    if (environment === "production") {
        return "https://api.safaricom.co.ke";
    }

    throw new Error(
        "DARAJA_ENVIRONMENT must be either sandbox or production."
    );
}

// Generate Daraja access token
async function getAccessToken(baseUrl) {
    const credentials = Buffer.from(
        `${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}`
    ).toString("base64");

    const response = await axios.get(
        `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        {
            headers: {
                Authorization: `Basic ${credentials}`
            }
        }
    );

    return response.data.access_token;
}

// Server status
app.get("/api/status", (req, res) => {
    res.json({
        message: "Eventify server is running successfully!"
    });
});

// Initiate M-Pesa STK Push
app.post("/api/mpesa/stkpush", async (req, res) => {
    try {
        const { phoneNumber, amount, accountReference } = req.body;
        const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);

        if (!/^254[17]\d{8}$/.test(normalizedPhoneNumber)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid Kenyan phone number, e.g. 0712345678."
            });
        }

        const paymentAmount = Number(amount);

        if (!Number.isInteger(paymentAmount) || paymentAmount < 1) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid whole-number amount."
            });
        }

        if (
            !process.env.DARAJA_CONSUMER_KEY ||
            !process.env.DARAJA_CONSUMER_SECRET ||
            !process.env.DARAJA_PASSKEY
        ) {
            return res.status(500).json({
                success: false,
                message: "M-Pesa configuration is incomplete."
            });
        }

        const shortcode = process.env.DARAJA_SHORTCODE || "174379";
        const timestamp = getTimestamp();
        const callbackUrl = getCallbackUrl(req);
        const darajaBaseUrl = getDarajaBaseUrl();

        if (!callbackUrl) {
            return res.status(500).json({
                success: false,
                message: "M-Pesa callback URL is not configured."
            });
        }

        const password = Buffer.from(
            shortcode + process.env.DARAJA_PASSKEY + timestamp
        ).toString("base64");

        const accessToken = await getAccessToken(darajaBaseUrl);

        const response = await axios.post(
            `${darajaBaseUrl}/mpesa/stkpush/v1/processrequest`,
            {
                BusinessShortCode: shortcode,
                Password: password,
                Timestamp: timestamp,
                TransactionType: "CustomerPayBillOnline",
                Amount: paymentAmount,
                PartyA: normalizedPhoneNumber,
                PartyB: shortcode,
                PhoneNumber: normalizedPhoneNumber,
                CallBackURL: callbackUrl,
                AccountReference: String(accountReference || "EVENTIFY").slice(0, 12),
                TransactionDesc: "Event ticket payment"
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const checkoutId = response.data.CheckoutRequestID;

        if (
            response.data.ResponseCode !== undefined &&
            String(response.data.ResponseCode) !== "0"
        ) {
            return res.status(502).json({
                success: false,
                message: response.data.ResponseDescription ||
                    "Safaricom rejected the M-Pesa payment request."
            });
        }

        if (!checkoutId) {
            return res.status(502).json({
                success: false,
                message: response.data.ResponseDescription ||
                    "Safaricom did not return a payment reference."
            });
        }

        payments.set(checkoutId, {
            status: "pending",
            amount: paymentAmount,
            phoneNumber: normalizedPhoneNumber,
            createdAt: new Date().toISOString()
        });

        res.json({
            success: true,
            message: response.data.CustomerMessage ||
                "Payment prompt request submitted.",
            checkoutRequestId: checkoutId,
            response: response.data
        });

    } catch (error) {
    console.error("STK PUSH ERROR DETAILS:");
    console.error("HTTP STATUS:", error.response?.status);
    console.error("SAFARICOM RESPONSE:", JSON.stringify(error.response?.data, null, 2));
    console.error("ERROR MESSAGE:", error.message);

    const providerMessage =
        error.response?.data?.errorMessage ||
        error.response?.data?.ResponseDescription ||
        error.response?.data?.message;

    res.status(error.response?.status || 500).json({
        success: false,
        message: typeof providerMessage === "string"
            ? providerMessage
            : error.message || "Unable to initiate M-Pesa payment.",
        error: error.response?.data || error.message
    });
}
});

// Receive Safaricom payment callback
app.post("/api/mpesa/callback", (req, res) => {
    console.log("M-Pesa callback received:");
    console.log(JSON.stringify(req.body, null, 2));

    const callback = req.body?.Body?.stkCallback;

    if (callback) {
        const checkoutId = callback.CheckoutRequestID;
        const payment = payments.get(checkoutId);

        if (payment) {
            payment.status = callback.ResultCode === 0
                ? "paid"
                : "failed";

            payment.resultDescription = callback.ResultDesc;

            if (callback.CallbackMetadata?.Item) {
                payment.metadata = callback.CallbackMetadata.Item;
            }

            payments.set(checkoutId, payment);
        }
    }

    res.json({
        ResultCode: 0,
        ResultDesc: "Accepted"
    });
});

// Check payment status
app.get("/api/mpesa/status/:checkoutId", (req, res) => {
    const payment = payments.get(req.params.checkoutId);

    if (!payment) {
        return res.status(404).json({
            success: false,
            message: "Payment not found."
        });
    }

    res.json(payment);
});

if (require.main === module) {
    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`Eventify server running on port ${PORT}`);
    });

    server.on("error", (error) => {
        console.error("Unable to start the Eventify server:", error);
        process.exit(1);
    });
}

module.exports = app;