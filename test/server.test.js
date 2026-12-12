const assert = require("node:assert/strict");
const test = require("node:test");
const axios = require("axios");
const app = require("../server");

test("GET /api/status reports a healthy server", async () => {
    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/api/status`);
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.equal(body.message, "Eventify server is running successfully!");
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("GET / serves the user page without an admin link", async () => {
    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/`);
        const page = await response.text();

        assert.equal(response.status, 200);
        assert.doesNotMatch(page, /admin-login\.html|>Admin</i);
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("GET /dashboard serves the admin dashboard page", async () => {
    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/dashboard`);
        const page = await response.text();

        assert.equal(response.status, 200);
        assert.match(page, /Admin Dashboard/);
        assert.doesNotMatch(page, />Website</);
        assert.doesNotMatch(page, />Dashboard</);
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("default event image files are served", async () => {
    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();

        for (const image of ["concert.jpg", "confrence.jpg", "festival.jpg", "gala.jpg", "worshop.jpg", "sports.jpg"]) {
            const response = await fetch(
                `http://127.0.0.1:${address.port}/images/${image}`
            );
            assert.equal(response.status, 200, `${image} should be available`);
        }
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("POST /api/mpesa/stkpush rejects an invalid phone number", async () => {
    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();
        const response = await fetch(
            `http://127.0.0.1:${address.port}/api/mpesa/stkpush`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    phoneNumber: "123456",
                    amount: 100
                })
            }
        );
        const body = await response.json();

        assert.equal(response.status, 400);
        assert.equal(body.success, false);
    } finally {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

test("POST /api/mpesa/stkpush reports Daraja request rejections", async () => {
    const originalGet = axios.get;
    const originalPost = axios.post;
    const originalEnvironment = {
        DARAJA_CONSUMER_KEY: process.env.DARAJA_CONSUMER_KEY,
        DARAJA_CONSUMER_SECRET: process.env.DARAJA_CONSUMER_SECRET,
        DARAJA_PASSKEY: process.env.DARAJA_PASSKEY,
        DARAJA_ENVIRONMENT: process.env.DARAJA_ENVIRONMENT
    };
    const requestedUrls = [];

    process.env.DARAJA_CONSUMER_KEY = "test-key";
    process.env.DARAJA_CONSUMER_SECRET = "test-secret";
    process.env.DARAJA_PASSKEY = "test-passkey";
    delete process.env.DARAJA_ENVIRONMENT;
    axios.get = async url => {
        requestedUrls.push(url);
        return { data: { access_token: "test-token" } };
    };
    axios.post = async url => {
        requestedUrls.push(url);
        return {
            data: {
                ResponseCode: "1",
                ResponseDescription: "Invalid shortcode."
            }
        };
    };

    const server = app.listen(0);

    try {
        await new Promise(resolve => server.once("listening", resolve));
        const address = server.address();
        const initiatePayment = () => fetch(
            `http://127.0.0.1:${address.port}/api/mpesa/stkpush`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    phoneNumber: "0712345678",
                    amount: 100
                })
            }
        );
        let response = await initiatePayment();
        let body = await response.json();

        assert.equal(response.status, 502);
        assert.equal(body.success, false);
        assert.equal(body.message, "Invalid shortcode.");
        assert.match(requestedUrls[0], /^https:\/\/sandbox\.safaricom\.co\.ke\//);
        assert.match(requestedUrls[1], /^https:\/\/sandbox\.safaricom\.co\.ke\//);

        const providerError = new Error("Request failed");
        providerError.response = {
            status: 401,
            data: { errorMessage: "Invalid consumer key." }
        };
        process.env.DARAJA_ENVIRONMENT = "production";
        axios.post = async url => {
            requestedUrls.push(url);
            throw providerError;
        };

        response = await initiatePayment();
        body = await response.json();

        assert.equal(response.status, 401);
        assert.equal(body.message, "Invalid consumer key.");
        assert.match(requestedUrls[2], /^https:\/\/api\.safaricom\.co\.ke\//);
        assert.match(requestedUrls[3], /^https:\/\/api\.safaricom\.co\.ke\//);
    } finally {
        axios.get = originalGet;
        axios.post = originalPost;

        for (const [key, value] of Object.entries(originalEnvironment)) {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }

        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});
