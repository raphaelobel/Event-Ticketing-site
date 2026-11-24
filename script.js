// =====================================
// EVENTIFY - MAIN JAVASCRIPT
// =====================================

// 1. EVENT DATABASE

const defaultEvents = [
    {
        id: 1,
        name: "Live Music Concert",
        date: "2026-12-12",
        venue: "Nairobi Arena",
        price: 1500,
        image: "images/concert.jpg",
        description: "Enjoy an unforgettable live music experience."
    },
    {
        id: 2,
        name: "Business Conference",
        date: "2026-12-18",
        venue: "KICC Nairobi",
        price: 2500,
        image: "images/confrence.jpg",
        description: "Connect, learn and grow with professionals."
    },
    {
        id: 3,
        name: "Cultural Festival",
        date: "2026-12-20",
        venue: "Uhuru Gardens",
        price: 1000,
        image: "images/festival.jpg",
        description: "Celebrate culture, food and entertainment."
    },
    {
        id: 4,
        name: "Grand Gala Dinner",
        date: "2026-12-24",
        venue: "Nairobi Serena Hotel",
        price: 5000,
        image: "images/gala.jpg",
        description: "Experience an elegant evening of celebration."
    },
    {
        id: 5,
        name: "Technology Workshop",
        date: "2026-12-27",
        venue: "Dedan Kimathi University",
        price: 1200,
        image: "images/worshop.jpg",
        description: "Learn technology and develop new skills."
    },
    {
        id: 6,
        name: "Football Tournament",
        date: "2026-12-30",
        venue: "Nyayo Stadium",
        price: 800,
        image: "images/sports.jpg",
        description: "Enjoy an exciting sporting experience."
    }
];
const storedEvents = localStorage.getItem("eventifyEvents");
let events = storedEvents ? JSON.parse(storedEvents) : defaultEvents;

if (!localStorage.getItem("eventifyEvents")) {
    localStorage.setItem("eventifyEvents", JSON.stringify(defaultEvents));
}


// 2. HELPER FUNCTIONS

function formatMoney(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
}

function formatDate(value) {
    const date = new Date(value + "T00:00:00");
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString("en-KE", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

function getEventById(id) {
    return events.find(event => event.id === Number(id));
}


// 3. DISPLAY EVENTS

const eventsContainer =
    document.getElementById("events-container");

if (eventsContainer) {
    const eventSearch = document.getElementById("event-search");

    function renderEvents(searchTerm) {
        const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
        const matchingEvents = events.filter(event =>
            [event.name, event.venue, event.description]
                .some(value => String(value || "").toLocaleLowerCase().includes(normalizedSearch))
        );

        eventsContainer.replaceChildren();

        if (matchingEvents.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-state";
            emptyMessage.textContent = normalizedSearch
                ? "No events match your search."
                : "No events are currently available.";
            eventsContainer.appendChild(emptyMessage);
            return;
        }

        matchingEvents.forEach(event => {
            const card = document.createElement("article");
            card.className = "event-card";

            const image = document.createElement("img");
            image.src = event.image;
            image.alt = event.name;
            image.onerror = function () {
                this.style.display = "none";
            };

            const content = document.createElement("div");
            content.className = "event-content";

            const heading = document.createElement("h3");
            heading.textContent = event.name;

            const description = document.createElement("p");
            description.textContent = event.description;

            const date = document.createElement("p");
            date.textContent = "Date: " + formatDate(event.date);

            const venue = document.createElement("p");
            venue.textContent = "Venue: " + event.venue;

            const price = document.createElement("h4");
            price.textContent = formatMoney(event.price);

            const button = document.createElement("button");
            button.className = "btn";
            button.textContent = "Book Tickets";

            button.addEventListener("click", function () {
                localStorage.setItem("selectedEventId", event.id);
                window.location.href = "booking.html";
            });

            content.append(
                heading,
                description,
                date,
                venue,
                price,
                button
            );

            card.append(image, content);
            eventsContainer.appendChild(card);
        });
    }

    renderEvents("");
    if (eventSearch) {
        eventSearch.addEventListener("input", () => renderEvents(eventSearch.value));
    }
}


// 4. BOOKING PAGE

const bookingForm =
    document.getElementById("booking-form");

if (bookingForm) {

    const eventSelect =
        document.getElementById("event-select");

    const quantityInput =
        document.getElementById("ticket-quantity");

    const eventNameDisplay =
        document.getElementById("event-name");

    const eventDateDisplay =
        document.getElementById("event-date");

    const eventVenueDisplay =
        document.getElementById("event-venue");

    const ticketPriceDisplay =
        document.getElementById("ticket-price");

    const totalPriceDisplay =
        document.getElementById("total-price");


    // Load available events into dropdown

    events.forEach(event => {

        const option = document.createElement("option");

        option.value = event.id;
        option.textContent =
            event.name + " - " + formatMoney(event.price);

        eventSelect.appendChild(option);

    });


    // Retrieve previously selected event

    const savedEventId =
        localStorage.getItem("selectedEventId");

    if (savedEventId && getEventById(savedEventId)) {
        eventSelect.value = savedEventId;
    }


    // Calculate booking total

    function updateBookingDetails() {

        const selectedEvent =
            getEventById(eventSelect.value);

        const quantity =
            Number(quantityInput.value);

        if (!selectedEvent) {

            eventNameDisplay.textContent = "Not selected";
            eventDateDisplay.textContent = "Not selected";
            eventVenueDisplay.textContent = "Not selected";
            ticketPriceDisplay.textContent = formatMoney(0);
            totalPriceDisplay.textContent = formatMoney(0);

            return;

        }

        eventNameDisplay.textContent = selectedEvent.name;
        eventDateDisplay.textContent = formatDate(selectedEvent.date);
        eventVenueDisplay.textContent = selectedEvent.venue;

        ticketPriceDisplay.textContent =
            formatMoney(selectedEvent.price);

        if (
            Number.isInteger(quantity) &&
            quantity >= 1 &&
            quantity <= 10
        ) {

            totalPriceDisplay.textContent =
                formatMoney(selectedEvent.price * quantity);

        } else {

            totalPriceDisplay.textContent = formatMoney(0);

        }

    }


    eventSelect.addEventListener(
        "change",
        updateBookingDetails
    );

    quantityInput.addEventListener(
        "input",
        updateBookingDetails
    );

    updateBookingDetails();


    // PROCESS CUSTOMER BOOKING

    bookingForm.addEventListener("submit", function (e) {

        e.preventDefault();

        const selectedEvent =
            getEventById(eventSelect.value);

        const quantity =
            Number(quantityInput.value);

        const customerName =
            document.getElementById("customer-name").value.trim();

        const customerEmail =
            document.getElementById("customer-email").value.trim();

        const customerPhone =
            document.getElementById("customer-phone").value.trim();


        if (!selectedEvent) {
            alert("Please select an event.");
            return;
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 10
        ) {
            alert("Please select between 1 and 10 tickets.");
            return;
        }

        if (!customerName || !customerEmail || !customerPhone) {
            alert("Please complete all customer details.");
            return;
        }

        const total =
            selectedEvent.price * quantity;


        // Generate booking reference

        const reference =
            "EVT-" + Date.now().toString().slice(-8);


        // SAVE COMPLETE BOOKING

        const booking = {

            reference: reference,

            eventId: selectedEvent.id,
            eventName: selectedEvent.name,
            eventDate: formatDate(selectedEvent.date),
            eventVenue: selectedEvent.venue,

            ticketPrice: selectedEvent.price,
            quantity: quantity,
            total: total,

            customerName: customerName,
            customerEmail: customerEmail,
            customerPhone: customerPhone,

            bookingDate: new Date().toISOString()

        };
        // SAVE ALL BOOKINGS
const allBookings = JSON.parse(
    localStorage.getItem("eventifyBookings") || "[]"
);

allBookings.push(booking);

localStorage.setItem(
    "eventifyBookings",
    JSON.stringify(allBookings)
);


        // Save booking in browser storage

        localStorage.setItem(
            "eventifyBooking",
            JSON.stringify(booking)
        );

        // Maintain individual booking fields too

        localStorage.setItem("ticketEvent", selectedEvent.name);
        localStorage.setItem("ticketQuantity", quantity);
        localStorage.setItem("ticketTotal", total);
        localStorage.setItem("ticketPrice", selectedEvent.price);
        localStorage.setItem("ticketDate", selectedEvent.date);

        localStorage.setItem("customerName", customerName);
        localStorage.setItem("customerEmail", customerEmail);
        localStorage.setItem("customerPhone", customerPhone);

        localStorage.setItem("bookingReference", reference);

        // Go to confirmation page

        window.location.href = "confirmation.html";

    });

}


// 5. CONFIRMATION PAGE

const confirmationReference =
    document.getElementById("reference");

if (confirmationReference) {

    const savedBooking =
        localStorage.getItem("eventifyBooking");

    if (!savedBooking) {

        document.querySelector(".confirmation-card").innerHTML = `
            <h1>No Booking Found</h1>
            <p>Please make a booking before viewing this page.</p>
            <a href="events.html" class="btn">
                Browse Events
            </a>
        `;

    } else {

        const booking = JSON.parse(savedBooking);

        confirmationReference.textContent =
            booking.reference;

        const bookingQr = document.getElementById("booking-qr");
        if (typeof QRCode === "undefined") {
            bookingQr.textContent = "QR code unavailable";
        } else {
            new QRCode(bookingQr, {
                text: booking.reference,
                width: 88,
                height: 88,
                colorDark: "#171717",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
        }

        document.getElementById("confirm-event").textContent =
            booking.eventName;

        document.getElementById("confirm-date").textContent =
            booking.eventDate;

        document.getElementById("confirm-venue").textContent =
            booking.eventVenue;

        document.getElementById("confirm-quantity").textContent =
            booking.quantity;

        document.getElementById("confirm-price").textContent =
            formatMoney(booking.ticketPrice);

        document.getElementById("confirm-total").textContent =
            formatMoney(booking.total);

        document.getElementById("confirm-name").textContent =
            booking.customerName;

        document.getElementById("confirm-email").textContent =
            booking.customerEmail;

        document.getElementById("confirm-phone").textContent =
            booking.customerPhone;

    }

}
/* =================================
   EVENTIFY ADMIN DASHBOARD
================================= */

function renderAdminDashboard() {
    const eventList = document.getElementById("admin-event-list");
    const bookingList = document.getElementById("admin-booking-list");

    const bookings = JSON.parse(
        localStorage.getItem("eventifyBookings") || "[]"
    );

    // Dashboard statistics
    const totalEvents = document.getElementById("total-events");
    const totalBookings = document.getElementById("total-bookings");
    const totalTickets = document.getElementById("total-tickets");
    const totalRevenue = document.getElementById("total-revenue");

    if (totalEvents) totalEvents.textContent = events.length;
    if (totalBookings) totalBookings.textContent = bookings.length;

    const tickets = bookings.reduce(
        (sum, booking) => sum + Number(booking.quantity || 0), 0
    );

    const revenue = bookings.reduce(
        (sum, booking) => sum + Number(booking.total || 0), 0
    );

    if (totalTickets) totalTickets.textContent = tickets;
    if (totalRevenue) {
        totalRevenue.textContent = "KSh " + revenue.toLocaleString();
    }

    // Display events
    if (eventList) {
        eventList.innerHTML = "";

        events.forEach(event => {
            const row = document.createElement("tr");

            const values = [
                event.name,
                event.date,
                event.venue,
                "KSh " + Number(event.price).toLocaleString()
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actions = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.className = "edit-btn";
            editButton.dataset.action = "edit";
            editButton.dataset.id = event.id;

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-btn";
            deleteButton.dataset.action = "delete";
            deleteButton.dataset.id = event.id;

            actions.append(editButton, deleteButton);
            row.appendChild(actions);
            eventList.appendChild(row);
        });
    }

    // Display bookings
    if (bookingList) {
        bookingList.innerHTML = "";

        bookings.forEach(booking => {
            const row = document.createElement("tr");

            const values = [
                booking.reference || "—",
                booking.name || booking.customerName || "—",
                booking.eventName || booking.event || "—",
                booking.quantity || 0,
                "KSh " + Number(booking.total || 0).toLocaleString()
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            bookingList.appendChild(row);
        });
    }
}

// Add or update an event
function normalizeEventImage(image) {
    if (!image || image.startsWith("images/")) {
        return image;
    }
    return "images/" + image;
}

const adminForm = document.getElementById("admin-event-form");

if (adminForm) {
    adminForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const editId = document.getElementById("edit-event-id").value;

        const eventData = {
            id: editId ? Number(editId) :
                Math.max(0, ...events.map(event => Number(event.id))) + 1,

            name: document.getElementById("admin-event-name").value.trim(),
            date: document.getElementById("admin-event-date").value,
            venue: document.getElementById("admin-event-venue").value.trim(),
            price: Number(document.getElementById("admin-event-price").value),
            image: normalizeEventImage(
                document.getElementById("admin-event-image").value.trim()
            ),
            description: document.getElementById("admin-event-description").value.trim()
        };

        if (editId) {
            events = events.map(event =>
                Number(event.id) === Number(editId) ? eventData : event
            );
        } else {
            events.push(eventData);
        }

        localStorage.setItem("eventifyEvents", JSON.stringify(events));

        adminForm.reset();
        document.getElementById("edit-event-id").value = "";
        document.getElementById("admin-save-button").textContent = "Save Event";

        renderAdminDashboard();

        alert(editId ? "Event updated successfully!" : "Event added successfully!");
    });
}

// Edit or delete events
const eventTable = document.getElementById("admin-event-list");

if (eventTable) {
    eventTable.addEventListener("click", function (e) {
        const button = e.target.closest("button");

        if (!button) return;

        const eventId = Number(button.dataset.id);
        const action = button.dataset.action;

        const selectedEvent = events.find(
            event => Number(event.id) === eventId
        );

        if (!selectedEvent) return;

        if (action === "edit") {
            document.getElementById("edit-event-id").value = selectedEvent.id;
            document.getElementById("admin-event-name").value = selectedEvent.name;
            document.getElementById("admin-event-date").value = selectedEvent.date;
            document.getElementById("admin-event-venue").value = selectedEvent.venue;
            document.getElementById("admin-event-price").value = selectedEvent.price;
            document.getElementById("admin-event-image").value = selectedEvent.image || "";
            document.getElementById("admin-event-description").value =
                selectedEvent.description || "";

            document.getElementById("admin-save-button").textContent = "Update Event";

            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        if (action === "delete") {
            const confirmDelete = confirm(
                "Are you sure you want to delete " + selectedEvent.name + "?"
            );

            if (confirmDelete) {
                events = events.filter(
                    event => Number(event.id) !== eventId
                );

                localStorage.setItem(
                    "eventifyEvents",
                    JSON.stringify(events)
                );

                renderAdminDashboard();
                alert("Event deleted successfully!");
            }
        }
    });
}

// Run dashboard when admin page opens
renderAdminDashboard();
/* =================================
   EVENTIFY ADMIN LOGIN
================================= */

const adminLoginForm = document.getElementById("admin-login-form");

if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const username = document.getElementById("admin-username").value.trim();
        const password = document.getElementById("admin-password").value;
        const errorMessage = document.getElementById("login-error");

        // DEMO LOGIN DETAILS
        if (username === "admin" && password === "Eventify@123") {

            sessionStorage.setItem("eventifyAdminLoggedIn", "true");

            window.location.href = "admin.html";

        } else {
            errorMessage.textContent = "Incorrect username or password!";
        }
    });
}

const adminLogoutButton = document.getElementById("admin-logout");
if (adminLogoutButton) {
    adminLogoutButton.addEventListener("click", function () {
        sessionStorage.removeItem("eventifyAdminLoggedIn");
        window.location.href = "admin-login.html";
    });
}

// Protect the admin dashboard
if (window.location.pathname.endsWith("/admin.html") ||
    window.location.pathname.endsWith("admin.html")) {

    if (sessionStorage.getItem("eventifyAdminLoggedIn") !== "true") {
        window.location.href = "admin-login.html";
    }
}