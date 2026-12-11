const assert = require("node:assert/strict");
const test = require("node:test");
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
                    phoneNumber: "0712345678",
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
