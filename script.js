

    // =========================================
    // EVENTIFY CONFIGURATION
    // =========================================

    const API_URL = "";

    const defaultEvents = [
        {
            id: "event1",
            name: "Music Concert",
            date: "2027-01-20",
            venue: "Nairobi",
            price: 1500,
            available: 200,
            image: "images/concert.jpg",
            category: "Music",
            description: "Enjoy an unforgettable music experience."
        },
        {
            id: "event2",
            name: "Business Conference",
            date: "2027-02-15",
            venue: "Nairobi",
            price: 2500,
            available: 150,
            image: "images/confrence.jpg",
            category: "Conference",
            description: "Connect with business professionals."
        },
        {
            id: "event3",
            name: "Cultural Festival",
            date: "2027-03-10",
            venue: "Nyeri",
            price: 1000,
            available: 300,
            image: "images/festival.jpg",
            category: "Festival",
            description: "Celebrate culture and entertainment."
        },
        {
            id: "event4",
            name: "Gala Dinner",
            date: "2027-04-05",
            venue: "Nairobi",
            price: 3500,
            available: 100,
            image: "images/gala.jpg",
            category: "Food & Drink",
            description: "An elegant evening of dining."
        },
        {
            id: "event5",
            name: "Technology Workshop",
            date: "2027-05-12",
            venue: "Dedan Kimathi University",
            price: 1200,
            available: 100,
            image: "images/worshop.jpg",
            category: "Technology",
            description: "Learn about modern technology."
        },
        {
            id: "event6",
            name: "Football Tournament",
            date: "2027-06-20",
            venue: "Nyeri Stadium",
            price: 500,
            available: 500,
            image: "images/sports.jpg",
            category: "Sports",
            description: "Experience exciting football action."
        }
    ];

    // =========================================
    // STORAGE FUNCTIONS
    // =========================================

    function getEvents() {
        let events = JSON.parse(
            localStorage.getItem("eventifyEvents") || "null"
        );

        if (!Array.isArray(events) || events.length === 0) {
            events = defaultEvents;
            saveEvents(events);
        }

        return events;
    }

    function saveEvents(events) {
        localStorage.setItem("eventifyEvents", JSON.stringify(events));
    }

    function getEventImage(image) {
        const existingImageAliases = {
            "images/conference.jpg": "images/confrence.jpg",
            "images/technology.jpg": "images/worshop.jpg",
            "images/football.jpg": "images/sports.jpg"
        };

        return existingImageAliases[image] || image || "images/concert.jpg";
    }

    function getBookings() {
        return JSON.parse(
            localStorage.getItem("eventifyBookings") || "[]"
        );
    }

    function saveBookings(bookings) {
        localStorage.setItem(
            "eventifyBookings",
            JSON.stringify(bookings)
        );
    }

    function formatMoney(amount) {
        return "KSh " + Number(amount).toLocaleString("en-KE");
    }

    function formatDate(date) {
        if (!date) return "-";

        return new Date(date + "T00:00:00").toLocaleDateString("en-KE", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return replacements[character];
        });
    }

    function generateReference() {
        return "EVT-" + Date.now().toString().slice(-8) +
            Math.floor(100 + Math.random() * 900);
    }

    async function readJSON(response) {
        const responseText = await response.text();

        try {
            return JSON.parse(responseText);
        } catch (error) {
            console.error("Invalid server response:", responseText);

            throw new Error(
                "Invalid server response. Open Eventify using http://localhost:3000."
            );
        }
    }

    // =========================================
    // PHONE NUMBER VALIDATION
    // =========================================

    function normalizePhoneNumber(phone) {
        let number = String(phone).replace(/[\s-]/g, "");

        if (number.startsWith("+")) {
            number = number.substring(1);
        }

        if (number.startsWith("0")) {
            number = "254" + number.substring(1);
        }

        if (/^[17]\d{8}$/.test(number)) {
            number = "254" + number;
        }

        if (!/^254[17]\d{8}$/.test(number)) {
            throw new Error(
                "Enter a valid Kenyan number, e.g. 0712345678."
            );
        }

        return number;
    }

    // =========================================
    // DISPLAY EVENTS
    // =========================================

    function displayEvents() {
        const container = document.getElementById("events-container");

        if (!container) return;
        const events = getEvents();
        const searchInput = document.getElementById("event-search");
        const categoryFilter = document.getElementById("event-category-filter");
        const dateFilter = document.getElementById("event-date-filter");
        const params = new URLSearchParams(window.location.search);

        if (categoryFilter) {
            const categories = [...new Set(events.map(event =>
                event.category || "Other"
            ))].sort();

            categoryFilter.innerHTML =
                '<option value="">All categories</option>' +
                categories.map(category =>
                    `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
                ).join("");
        }

        if (searchInput) searchInput.value = params.get("search") || "";
        if (categoryFilter) categoryFilter.value = params.get("category") || "";

        function renderFilteredEvents() {
            const search = (searchInput?.value || "").trim().toLowerCase();
            const category = categoryFilter?.value || "";
            const dateOption = dateFilter?.value || "";
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const filtered = events.filter(event => {
                const searchable = [
                    event.name,
                    event.venue,
                    event.description,
                    event.category
                ].join(" ").toLowerCase();
                const eventDate = new Date(event.date + "T00:00:00");

                if (search && !searchable.includes(search)) return false;
                if (category && (event.category || "Other") !== category) return false;
                if (dateOption === "month" &&
                    (eventDate.getMonth() !== today.getMonth() ||
                     eventDate.getFullYear() !== today.getFullYear())) return false;
                if (dateOption === "upcoming" && eventDate < today) return false;

                return true;
            });

            container.innerHTML = filtered.length ? filtered.map(event => `
                <article class="event-card">
                    <div class="event-image-wrap">
                        <img
                            src="${escapeHTML(getEventImage(event.image))}"
                            alt="${escapeHTML(event.name)}"
                            onerror="this.onerror=null;this.src='images/concert.jpg'"
                        >
                        <span class="event-category-badge">${escapeHTML(event.category || "Event")}</span>
                    </div>
                    <div class="event-content">
                        <h3>${escapeHTML(event.name)}</h3>
                        <p>${escapeHTML(event.description || "")}</p>
                        <p><strong>Date:</strong> ${formatDate(event.date)}</p>
                        <p><strong>Venue:</strong> ${escapeHTML(event.venue)}</p>
                        <h4>${formatMoney(event.price)}</h4>
                        <p class="availability-message">${Number(event.available)} tickets available</p>
                        <a href="booking.html?event=${encodeURIComponent(event.id)}" class="btn"
                           ${Number(event.available) <= 0 ? 'aria-disabled="true"' : ""}>
                           ${Number(event.available) <= 0 ? "Sold Out" : "Book Tickets"}
                        </a>
                    </div>
                </article>
            `).join("") : `
                <div class="empty-state">
                    <h3>No events found</h3>
                    <p>Try changing your search or filters.</p>
                </div>
            `;
        }

        [searchInput, categoryFilter, dateFilter].forEach(element => {
            if (element) element.addEventListener(
                element.tagName === "SELECT" ? "change" : "input",
                renderFilteredEvents
            );
        });

        renderFilteredEvents();
    }

    displayEvents();

    // =========================================
    // HOMEPAGE FEATURES
    // =========================================

    const featuredContainer =
        document.getElementById("featured-events-container");

    if (featuredContainer) {
        const featuredEvents = getEvents()
            .filter(event => Number(event.available) > 0)
            .slice(0, 3);

        featuredContainer.innerHTML = featuredEvents.map(event => `
            <article class="event-card">
                <div class="event-image-wrap">
                    <img src="${escapeHTML(getEventImage(event.image))}"
                         alt="${escapeHTML(event.name)}"
                         onerror="this.onerror=null;this.src='images/concert.jpg'">
                    <span class="event-category-badge">${escapeHTML(event.category || "Event")}</span>
                </div>
                <div class="event-content">
                    <h3>${escapeHTML(event.name)}</h3>
                    <p>${escapeHTML(event.description || "")}</p>
                    <p><strong>Date:</strong> ${formatDate(event.date)}</p>
                    <p><strong>Venue:</strong> ${escapeHTML(event.venue)}</p>
                    <h4>${formatMoney(event.price)}</h4>
                    <a href="booking.html?event=${encodeURIComponent(event.id)}" class="btn">
                        Get Tickets
                    </a>
                </div>
            </article>
        `).join("");

        const eventCount = document.getElementById("homepage-event-count");
        if (eventCount) {
            eventCount.textContent =
                getEvents().filter(event => Number(event.available) > 0).length + "+";
        }
    }

    const heroCountdown = document.getElementById("hero-countdown");

    if (heroCountdown) {
        let countdownDate = new Date("2027-01-20T18:00:00");

        if (countdownDate <= new Date()) {
            countdownDate = new Date();
            countdownDate.setDate(countdownDate.getDate() + 30);
        }

        function updateHeroCountdown() {
            const remaining = Math.max(0, countdownDate - new Date());
            const days = Math.floor(remaining / 86400000);
            const hours = Math.floor((remaining / 3600000) % 24);
            const minutes = Math.floor((remaining / 60000) % 60);

            const values = { days, hours, minutes };

            Object.entries(values).forEach(([key, value]) => {
                const element = heroCountdown.querySelector(`[data-count="${key}"]`);
                if (element) element.textContent = String(value).padStart(2, "0");
            });
        }

        updateHeroCountdown();
        setInterval(updateHeroCountdown, 60000);
    }

    const newsletterForm = document.getElementById("newsletter-form");

    if (newsletterForm) {
        newsletterForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const emailInput = document.getElementById("newsletter-email");
            const email = emailInput?.value.trim();

            if (!email) return;

            const subscribers = JSON.parse(
                localStorage.getItem("eventifySubscribers") || "[]"
            );

            if (!subscribers.includes(email.toLowerCase())) {
                subscribers.push(email.toLowerCase());
                localStorage.setItem(
                    "eventifySubscribers",
                    JSON.stringify(subscribers)
                );
            }

            newsletterForm.reset();
            alert("Thanks! You are subscribed to Eventify updates.");
        });
    }

    // =========================================
    // BOOKING PAGE
    // =========================================

    const bookingForm = document.getElementById("booking-form");

    let isProcessingBooking = false;

    if (bookingForm) {
        setupBookingPage();
    }

    function setupBookingPage() {
        const eventSelect = document.getElementById("event-select");

        if (!eventSelect) return;

        const events = getEvents();

        eventSelect.innerHTML = `
            <option value="">Select an event</option>

            ${events.map(event => `
                <option value="${escapeHTML(event.id)}">
                    ${escapeHTML(event.name)}
                </option>
            `).join("")}
        `;

        const params = new URLSearchParams(window.location.search);

        const selectedId = params.get("event") ||
            localStorage.getItem("selectedEventId");

        if (selectedId) {
            eventSelect.value = selectedId;
        }

        [
            "event-select",
            "ticket-type",
            "ticket-quantity"
        ].forEach(id => {
            const element = document.getElementById(id);

            if (element) {
                element.addEventListener("change", updateBookingSummary);
                element.addEventListener("input", updateBookingSummary);
            }
        });

        updateBookingSummary();

        bookingForm.addEventListener("submit", processBooking);
    }

    function getSelectedEvent() {
        const select = document.getElementById("event-select");

        if (!select) return null;

        return getEvents().find(
            event => event.id != null && String(event.id) === select.value
        );
    }

    function calculateTotal() {
        const selectedEvent = getSelectedEvent();

        if (!selectedEvent) return 0;

        const quantity = Number(
            document.getElementById("ticket-quantity")?.value || 1
        );

        const ticketType =
            document.getElementById("ticket-type")?.value || "Standard";

        const multiplier =
            ticketType.toLowerCase() === "vip" ? 2 : 1;

        return Number(selectedEvent.price) * multiplier * quantity;
    }

    function updateBookingSummary() {
        const selectedEvent = getSelectedEvent();

        const eventName = document.getElementById("event-name");
        const eventDate = document.getElementById("event-date");
        const eventVenue = document.getElementById("event-venue");
        const ticketPrice = document.getElementById("ticket-price");
        const totalPrice = document.getElementById("total-price");
        const availability = document.getElementById("availability-message");

        if (!selectedEvent) {
            if (eventName) eventName.textContent = "No event selected";
            if (eventDate) eventDate.textContent = "-";
            if (eventVenue) eventVenue.textContent = "-";
            if (ticketPrice) ticketPrice.textContent = "KSh 0";
            if (totalPrice) totalPrice.textContent = "KSh 0";
            if (availability) availability.textContent = "";

            return;
        }

        const quantity = Number(
            document.getElementById("ticket-quantity")?.value || 1
        );

        const ticketType =
            document.getElementById("ticket-type")?.value || "Standard";

        const multiplier =
            ticketType.toLowerCase() === "vip" ? 2 : 1;

        if (eventName) {
            eventName.textContent = selectedEvent.name;
        }

        if (eventDate) {
            eventDate.textContent = formatDate(selectedEvent.date);
        }

        if (eventVenue) {
            eventVenue.textContent = selectedEvent.venue;
        }

        if (ticketPrice) {
            ticketPrice.textContent = formatMoney(
                Number(selectedEvent.price) * multiplier
            );
        }

        if (totalPrice) {
            totalPrice.textContent = formatMoney(calculateTotal());
        }

        if (availability) {
            availability.textContent =
                quantity > selectedEvent.available
                    ? "Not enough tickets available."
                    : selectedEvent.available + " tickets available.";
        }
    }

    // =========================================
    // SAVE BOOKING AFTER PAYMENT
    // =========================================

    function savePaidBooking(booking) {
        const bookings = getBookings();

        bookings.push(booking);

        saveBookings(bookings);

        localStorage.setItem(
            "eventifyBooking",
            JSON.stringify(booking)
        );

        localStorage.setItem("bookingReference", booking.reference);
        localStorage.setItem("ticketEvent", booking.eventName);
        localStorage.setItem("ticketQuantity", booking.quantity);
        localStorage.setItem("ticketTotal", booking.total);
        localStorage.setItem("ticketPrice", booking.unitPrice);
        localStorage.setItem("ticketDate", booking.eventDate);
        localStorage.setItem("customerName", booking.customerName);
        localStorage.setItem("customerEmail", booking.customerEmail);
        localStorage.setItem("customerPhone", booking.customerPhone);
    }

    // =========================================
    // PROCESS BOOKING AND M-PESA PAYMENT
    // =========================================

    async function processBooking(event) {
        event.preventDefault();

        if (isProcessingBooking) return;

        isProcessingBooking = true;

        const submitButton = bookingForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        try {
            const selectedEvent = getSelectedEvent();

            if (!selectedEvent) {
                throw new Error("Please select an event.");
            }

            const quantity = Number(
                document.getElementById("ticket-quantity").value
            );

            const customerName =
                document.getElementById("customer-name").value.trim();

            const customerEmail =
                document.getElementById("customer-email").value.trim();

            const customerPhone =
                document.getElementById("customer-phone").value.trim();

            const paymentMethod =
                document.getElementById("payment-method").value;

            const ticketType =
                document.getElementById("ticket-type").value;

            if (!customerName || !customerEmail || !customerPhone) {
                throw new Error("Please fill in all customer details.");
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
                throw new Error("Enter a valid email address.");
            }

            if (!Number.isInteger(quantity) || quantity < 1) {
                throw new Error("Enter a valid ticket quantity.");
            }

            if (quantity > selectedEvent.available) {
                throw new Error("Not enough tickets are available.");
            }

            if (paymentMethod !== "M-Pesa") {
                throw new Error(
                    "Currently, only M-Pesa payment is supported."
                );
            }

            const phoneNumber = normalizePhoneNumber(customerPhone);

            const total = calculateTotal();

            if (!Number.isInteger(total) || total < 1) {
                throw new Error("Invalid payment amount.");
            }

            const reference = generateReference();

            const booking = {
                reference: reference,
                eventId: selectedEvent.id,
                eventName: selectedEvent.name,
                eventDate: selectedEvent.date,
                venue: selectedEvent.venue,
                quantity: quantity,
                ticketType: ticketType,
                unitPrice: Number(selectedEvent.price) *
                    (ticketType.toLowerCase() === "vip" ? 2 : 1),
                total: total,
                customerName: customerName,
                customerEmail: customerEmail,
                customerPhone: phoneNumber,
                paymentMethod: "M-Pesa",
                status: "Pending Payment",
                createdAt: new Date().toISOString()
            };

            if (submitButton) {
                submitButton.disabled = true;

                if (submitButton.tagName === "BUTTON") {
                    submitButton.textContent = "Processing Payment...";
                }
            }

            alert(
                "Sending M-Pesa payment request to " +
                phoneNumber + "."
            );

            const response = await fetch(API_URL + "/api/mpesa/stkpush", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    phoneNumber: phoneNumber,
                    amount: total,
                    accountReference: reference
                })
            });

            const result = await readJSON(response);

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to start M-Pesa payment."
                );
            }

            const checkoutId = result.checkoutRequestId;

            if (!checkoutId) {
                throw new Error("No payment reference was returned.");
            }

            alert(
                "M-Pesa request sent!\n\n" +
                "Check your phone and enter your M-Pesa PIN " +
                "to complete payment."
            );

            const paymentConfirmed = await waitForPayment(checkoutId);

            if (!paymentConfirmed) {
                throw new Error(
                    "Payment has not been confirmed. " +
                    "Check your M-Pesa messages before attempting payment again."
                );
            }

            booking.status = "Confirmed";
            booking.mpesaCheckoutRequestId = checkoutId;

            savePaidBooking(booking);

            // Update available tickets after successful payment
            const events = getEvents();

            const currentEvent = events.find(
                item => item.id === selectedEvent.id
            );

            if (currentEvent) {
                currentEvent.available = Math.max(
                    0,
                    Number(currentEvent.available) - quantity
                );

                saveEvents(events);
            }

            alert("Payment successful! Your ticket is ready.");

            window.location.href = "confirmation.html";

        } catch (error) {
            console.error("Booking error:", error);

            alert(error.message || "An error occurred.");

            if (submitButton) {
                submitButton.disabled = false;

                if (submitButton.tagName === "BUTTON") {
                    submitButton.textContent = "Confirm Booking";
                }
            }

        } finally {
            isProcessingBooking = false;
        }
    }

    // =========================================
    // WAIT FOR M-PESA CALLBACK
    // =========================================

    async function waitForPayment(checkoutId) {
        const maximumAttempts = 40;

        for (let attempt = 0; attempt < maximumAttempts; attempt++) {

            await new Promise(resolve => setTimeout(resolve, 3000));

            const response = await fetch(
                API_URL + "/api/mpesa/status/" +
                encodeURIComponent(checkoutId)
            );

            const payment = await readJSON(response);

            if (!response.ok) {
                throw new Error(
                    payment.message || "Could not check payment status."
                );
            }

            if (payment.status === "paid") {
                return true;
            }

            if (payment.status === "failed") {
                throw new Error(
                    payment.resultDescription ||
                    "M-Pesa payment was unsuccessful."
                );
            }
        }

        return false;
    }

    // =========================================
    // CONFIRMATION PAGE
    // =========================================

    if (document.querySelector(".confirmation-card")) {
        displayConfirmation();
    }

    function displayConfirmation() {
        const booking = JSON.parse(
            localStorage.getItem("eventifyBooking") || "null"
        );

        if (!booking) {
            alert("No booking information found.");

            window.location.href = "events.html";

            return;
        }

        // Never display a pending or failed payment as a confirmed ticket
        const fields = {
            "reference": booking.reference,
            "confirm-event": booking.eventName,
            "confirm-date": formatDate(booking.eventDate),
            "confirm-venue": booking.venue,
            "confirm-quantity": booking.quantity,
            "confirm-price": formatMoney(booking.unitPrice),
            "confirm-ticket-type": booking.ticketType,
            "confirm-payment-method": booking.paymentMethod,
            "confirm-status": booking.status,
            "confirm-total": formatMoney(booking.total),
            "confirm-name": booking.customerName,
            "confirm-email": booking.customerEmail,
            "confirm-phone": booking.customerPhone
        };

        Object.entries(fields).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value ?? "";
            }
        });

        const qrElement = document.getElementById("booking-qr");

        if (
            qrElement &&
            typeof QRCode !== "undefined" &&
            booking.status === "Confirmed"
        ) {
            qrElement.innerHTML = "";

            new QRCode(qrElement, {
                text: JSON.stringify({
                    reference: booking.reference,
                    event: booking.eventName,
                    quantity: booking.quantity,
                    status: booking.status
                }),
                width: 180,
                height: 180
            });
        }

        const cancelButton = document.getElementById("cancel-booking");

        if (cancelButton) {
            cancelButton.addEventListener("click", function () {

                if (!confirm("Are you sure you want to cancel this booking?")) {
                    return;
                }

                const bookings = getBookings();

                const updatedBookings = bookings.map(item => {
                    if (item.reference === booking.reference) {
                        item.status = "Cancelled";
                    }

                    return item;
                });

                saveBookings(updatedBookings);

                booking.status = "Cancelled";

                localStorage.setItem(
                    "eventifyBooking",
                    JSON.stringify(booking)
                );

                const statusElement =
                    document.getElementById("confirm-status");

                if (statusElement) {
                    statusElement.textContent = "Cancelled";
                }

                if (qrElement) {
                    qrElement.innerHTML = "";
                }

                alert("Booking cancelled.");
            });
        }
    }

    // =========================================
    // ADMIN LOGIN
    // =========================================

    const loginForm = document.getElementById("admin-login-form");

    if (loginForm) {
        loginForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const username =
                document.getElementById("admin-username").value.trim();

            const password =
                document.getElementById("admin-password").value;

            if (
                username === "admin" &&
                password === "Eventify@123"
            ) {
                sessionStorage.setItem("eventifyAdminLoggedIn", "true");

                window.location.href = "/dashboard";
            } else {
                alert("Incorrect username or password.");
            }
        });
    }

    // =========================================
    // ADMIN PAGE PROTECTION
    // =========================================

    const adminPath = window.location.pathname.toLowerCase();
    const isAdminPage =
        adminPath === "/dashboard" || adminPath.endsWith("/admin.html");

    if (isAdminPage) {
        if (
            sessionStorage.getItem("eventifyAdminLoggedIn") !== "true"
        ) {
            window.location.href = "/admin-login.html";
        } else {
            displayAdminDashboard();
        }
    }

    // =========================================
    // ADMIN DASHBOARD
    // =========================================

    function displayAdminDashboard() {
        displayAdminEvents();
        displayAdminBookings();
        updateAdminStatistics();
    }

    function updateAdminStatistics() {
        const events = getEvents();
        const bookings = getBookings();

        const confirmedBookings = bookings.filter(
            booking => booking.status === "Confirmed"
        );

        const totalRevenue = confirmedBookings.reduce(
            (total, booking) => total + Number(booking.total || 0),
            0
        );
        const totalTickets = confirmedBookings.reduce(
            (total, booking) => total + Number(booking.quantity || 0),
            0
        );

        const totalEvents = document.getElementById("total-events");
        const totalBookings = document.getElementById("total-bookings");
        const totalTicketsElement = document.getElementById("total-tickets");
        const totalRevenueElement = document.getElementById("total-revenue");

        if (totalEvents) {
            totalEvents.textContent = events.length;
        }

        if (totalBookings) {
            totalBookings.textContent = bookings.length;
        }

        if (totalTicketsElement) {
            totalTicketsElement.textContent = totalTickets;
        }

        if (totalRevenueElement) {
            totalRevenueElement.textContent = formatMoney(totalRevenue);
        }
    }

    // =========================================
    // ADMIN EVENTS
    // =========================================

    function displayAdminEvents() {
        const container =
            document.getElementById("admin-event-list") ||
            document.getElementById("admin-events-list");

        if (!container) return;

        const events = getEvents();

        container.innerHTML = events.map(event => `
            <tr>
                <td>${escapeHTML(event.name)}</td>
                <td>${formatDate(event.date)}</td>
                <td>${escapeHTML(event.venue)}</td>
                <td>${formatMoney(event.price)}</td>
                <td>${escapeHTML(event.category || "Other")}</td>
                <td>${Number(event.available)}</td>

                <td>
                    <button class="edit-event"
                        data-id="${escapeHTML(event.id)}">
                        Edit
                    </button>

                    <button class="delete-event"
                        data-id="${escapeHTML(event.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");

        container.querySelectorAll(".delete-event").forEach(button => {
            button.addEventListener("click", function () {
                deleteEvent(this.dataset.id);
            });
        });

        container.querySelectorAll(".edit-event").forEach(button => {
            button.addEventListener("click", function () {
                editEvent(this.dataset.id);
            });
        });
    }

    function deleteEvent(id) {
        if (!confirm("Delete this event?")) return;

        const events = getEvents().filter(event => event.id !== id);

        saveEvents(events);

        displayAdminDashboard();
    }

    function editEvent(id) {
        const events = getEvents();

        const event = events.find(item => item.id === id);

        if (!event) return;

        const name = prompt("Event name:", event.name);

        if (name === null) return;

        const date = prompt("Event date (YYYY-MM-DD):", event.date);

        if (date === null) return;

        const venue = prompt("Event venue:", event.venue);

        if (venue === null) return;

        const price = Number(prompt("Ticket price:", event.price));

        if (!Number.isFinite(price) || price < 1) {
            alert("Invalid ticket price.");
            return;
        }

        const available = Number(
            prompt("Available tickets:", event.available)
        );

        if (!Number.isInteger(available) || available < 0) {
            alert("Invalid ticket availability.");
            return;
        }

        event.name = name.trim();
        event.date = date;
        event.venue = venue.trim();
        event.price = price;
        event.available = available;

        saveEvents(events);

        displayAdminDashboard();

        alert("Event updated successfully.");
    }

    // =========================================
    // ADD NEW EVENT
    // =========================================

    const addEventForm = document.getElementById("add-event-form");
    const adminEventForm = document.getElementById("admin-event-form");
    const eventForm = addEventForm || adminEventForm;

    if (eventForm) {
        eventForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const nameField =
                document.getElementById("new-event-name") ||
                document.getElementById("admin-event-name");
            const dateField =
                document.getElementById("new-event-date") ||
                document.getElementById("admin-event-date");
            const venueField =
                document.getElementById("new-event-venue") ||
                document.getElementById("admin-event-venue");
            const priceField =
                document.getElementById("new-event-price") ||
                document.getElementById("admin-event-price");
            const availableField =
                document.getElementById("new-event-available") ||
                document.getElementById("admin-event-capacity");
            const categoryField =
                document.getElementById("admin-event-category");
            const imageField =
                document.getElementById("admin-event-image");
            const descriptionField =
                document.getElementById("admin-event-description");

            const name = nameField?.value.trim();
            const date = dateField?.value;
            const venue = venueField?.value.trim();
            const price = Number(priceField?.value);
            const available = Number(availableField?.value);
            const category = categoryField?.value.trim() || "Other";
            const image = imageField?.value.trim() || "images/concert.jpg";
            const description =
                descriptionField?.value.trim() ||
                "Join us for this exciting event.";

            if (
                !name ||
                !date ||
                !venue ||
                !Number.isFinite(price) ||
                price < 1 ||
                !Number.isInteger(available) ||
                available < 0
            ) {
                alert("Please enter valid event details.");
                return;
            }

            const events = getEvents();

            events.push({
                id: "event-" + Date.now(),
                name: name,
                date: date,
                venue: venue,
                price: price,
                available: available,
                image: image.startsWith("images/")
                    ? image
                    : "images/" + image,
                category: category,
                description: description
            });

            saveEvents(events);

            eventForm.reset();

            displayAdminDashboard();

            alert("Event added successfully.");
        });
    }

    // =========================================
    // ADMIN BOOKINGS
    // =========================================

    function displayAdminBookings() {
        const container =
            document.getElementById("admin-booking-list") ||
            document.getElementById("admin-bookings-list");

        if (!container) return;

        const bookings = getBookings();

        container.innerHTML = bookings.map(booking => `
            <tr>
                <td>${escapeHTML(booking.reference)}</td>
                <td>${escapeHTML(booking.customerName)}</td>
                <td>${escapeHTML(booking.eventName)}</td>
                <td>${Number(booking.quantity)}</td>
                <td>${formatMoney(booking.total)}</td>
                <td>${escapeHTML(booking.paymentMethod)}</td>
                <td>${escapeHTML(booking.status)}</td>

                <td>
                    <button class="cancel-admin-booking"
                        data-reference="${escapeHTML(booking.reference)}">
                        Cancel
                    </button>
                </td>
            </tr>
        `).join("");

        container.querySelectorAll(".cancel-admin-booking").forEach(button => {
            button.addEventListener("click", function () {
                cancelAdminBooking(this.dataset.reference);
            });
        });
    }

    function cancelAdminBooking(reference) {
        if (!confirm("Cancel this booking?")) return;

        const bookings = getBookings();

        const updatedBookings = bookings.map(booking => {
            if (booking.reference === reference) {
                booking.status = "Cancelled";
            }

            return booking;
        });

        saveBookings(updatedBookings);

        displayAdminDashboard();

        alert("Booking cancelled.");
    }

    // =========================================
    // ADMIN LOGOUT
    // =========================================

    const logoutButton = document.getElementById("admin-logout");

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            sessionStorage.removeItem("eventifyAdminLoggedIn");

            window.location.href = "admin-login.html";
        });
    }