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
        description: "Enjoy an unforgettable live music experience.",
        category: "Music",
        capacity: 500
    },
    {
        id: 2,
        name: "Business Conference",
        date: "2026-12-18",
        venue: "KICC Nairobi",
        price: 2500,
        image: "images/confrence.jpg",
        description: "Connect, learn and grow with professionals.",
        category: "Conference",
        capacity: 300
    },
    {
        id: 3,
        name: "Cultural Festival",
        date: "2026-12-20",
        venue: "Uhuru Gardens",
        price: 1000,
        image: "images/festival.jpg",
        description: "Celebrate culture, food and entertainment.",
        category: "Festival",
        capacity: 1000
    },
    {
        id: 4,
        name: "Grand Gala Dinner",
        date: "2026-12-24",
        venue: "Nairobi Serena Hotel",
        price: 5000,
        image: "images/gala.jpg",
        description: "Experience an elegant evening of celebration.",
        category: "Dining",
        capacity: 200
    },
    {
        id: 5,
        name: "Technology Workshop",
        date: "2026-12-27",
        venue: "Dedan Kimathi University",
        price: 1200,
        image: "images/worshop.jpg",
        description: "Learn technology and develop new skills.",
        category: "Workshop",
        capacity: 150
    },
    {
        id: 6,
        name: "Football Tournament",
        date: "2026-12-30",
        venue: "Nyayo Stadium",
        price: 800,
        image: "images/sports.jpg",
        description: "Enjoy an exciting sporting experience.",
        category: "Sports",
        capacity: 2000
    }
];
const storedEvents = localStorage.getItem("eventifyEvents");
let events = storedEvents ? JSON.parse(storedEvents) : defaultEvents;

events = events.map((event, index) => ({
    ...event,
    category: event.category || "Other",
    capacity: Number(event.capacity || 500),
    description: event.description || "Join us for this upcoming experience.",
    id: Number(event.id || index + 1)
}));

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

function getBookings() {
    return JSON.parse(localStorage.getItem("eventifyBookings") || "[]");
}

function getSoldTicketCount(eventId) {
    return getBookings().reduce((total, booking) => {
        if (Number(booking.eventId) !== Number(eventId) || booking.status === "Cancelled") {
            return total;
        }
        return total + Number(booking.quantity || 0);
    }, 0);
}


// 3. DISPLAY EVENTS

const eventsContainer =
    document.getElementById("events-container");

if (eventsContainer) {
    const eventSearch = document.getElementById("event-search");
    const categoryFilter = document.getElementById("event-category-filter");
    const dateFilter = document.getElementById("event-date-filter");

    if (categoryFilter) {
        [...new Set(events.map(event => event.category))].sort().forEach(category => {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    }

    function renderEvents(searchTerm) {
        const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
        const selectedCategory = categoryFilter ? categoryFilter.value : "";
        const selectedDate = dateFilter ? dateFilter.value : "";
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const matchingEvents = events.filter(event => {
            const matchesSearch = [event.name, event.venue, event.description, event.category]
                .some(value => String(value || "").toLocaleLowerCase().includes(normalizedSearch));
            const matchesCategory = !selectedCategory || event.category === selectedCategory;
            const eventDate = new Date(event.date + "T00:00:00");
            const matchesDate =
                !selectedDate ||
                (selectedDate === "upcoming" && eventDate >= today) ||
                (selectedDate === "month" &&
                    eventDate.getMonth() === today.getMonth() &&
                    eventDate.getFullYear() === today.getFullYear());
            return matchesSearch && matchesCategory && matchesDate;
        });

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

            const sold = getSoldTicketCount(event.id);
            const remaining = Math.max(0, Number(event.capacity) - sold);
            const availability = document.createElement("p");
            availability.textContent = remaining > 0
                ? event.category + " - " + remaining + " tickets remaining"
                : "Sold out";

            const button = document.createElement("button");
            button.className = "btn";
            button.textContent = remaining > 0 ? "Book Tickets" : "Sold Out";
            button.disabled = remaining === 0;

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
                availability,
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
    if (categoryFilter) {
        categoryFilter.addEventListener("change", () => renderEvents(eventSearch ? eventSearch.value : ""));
    }
    if (dateFilter) {
        dateFilter.addEventListener("change", () => renderEvents(eventSearch ? eventSearch.value : ""));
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
    const ticketTypeInput =
        document.getElementById("ticket-type");
    const availabilityMessage =
        document.getElementById("availability-message");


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
        const ticketType = ticketTypeInput ? ticketTypeInput.value : "Standard";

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

        const unitPrice = selectedEvent.price * (ticketType === "VIP" ? 2 : 1);
        const sold = getSoldTicketCount(selectedEvent.id);
        const remaining = Math.max(0, Number(selectedEvent.capacity) - sold);

        ticketPriceDisplay.textContent = formatMoney(unitPrice);
        quantityInput.max = Math.min(10, remaining);
        if (availabilityMessage) {
            availabilityMessage.textContent = remaining
                ? remaining + " tickets available"
                : "This event is sold out";
        }

        if (
            Number.isInteger(quantity) &&
            quantity >= 1 &&
            quantity <= Number(quantityInput.max)
        ) {

            totalPriceDisplay.textContent =
                formatMoney(unitPrice * quantity);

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
    if (ticketTypeInput) {
        ticketTypeInput.addEventListener("change", updateBookingDetails);
    }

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
        const ticketType =
            document.getElementById("ticket-type").value;
        const paymentMethod =
            document.getElementById("payment-method").value;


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

        const remaining =
            Number(selectedEvent.capacity) - getSoldTicketCount(selectedEvent.id);
        if (quantity > remaining) {
            alert("Only " + remaining + " tickets remain for this event.");
            return;
        }

        if (!customerName || !customerEmail || !customerPhone) {
            alert("Please complete all customer details.");
            return;
        }

        const total =
            selectedEvent.price * (ticketType === "VIP" ? 2 : 1) * quantity;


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
            ticketType: ticketType,
            paymentMethod: paymentMethod,
            status: "Confirmed",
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
        document.getElementById("confirm-ticket-type").textContent =
            booking.ticketType || "Standard";
        document.getElementById("confirm-payment-method").textContent =
            booking.paymentMethod || "M-Pesa";
        document.getElementById("confirm-status").textContent =
            booking.status || "Confirmed";

        const cancelButton = document.getElementById("cancel-booking");
        if (booking.status === "Cancelled" && cancelButton) {
            cancelButton.disabled = true;
            cancelButton.textContent = "Booking Cancelled";
        } else if (cancelButton) {
            cancelButton.addEventListener("click", function () {
                if (!confirm("Cancel this booking and release the tickets?")) return;
                const bookings = getBookings();
                const updated = bookings.map(item =>
                    item.reference === booking.reference
                        ? { ...item, status: "Cancelled" }
                        : item
                );
                localStorage.setItem("eventifyBookings", JSON.stringify(updated));
                booking.status = "Cancelled";
                localStorage.setItem("eventifyBooking", JSON.stringify(booking));
                document.getElementById("confirm-status").textContent = "Cancelled";
                cancelButton.disabled = true;
                cancelButton.textContent = "Booking Cancelled";
                alert("Your booking was cancelled.");
            });
        }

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
        (sum, booking) => booking.status === "Cancelled"
            ? sum
            : sum + Number(booking.quantity || 0),
        0
    );

    const revenue = bookings.reduce(
        (sum, booking) => booking.status === "Cancelled"
            ? sum
            : sum + Number(booking.total || 0),
        0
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
                "KSh " + Number(event.price).toLocaleString(),
                event.category || "Other",
                event.capacity || 0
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
                "KSh " + Number(booking.total || 0).toLocaleString(),
                booking.status || "Confirmed"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actions = document.createElement("td");
            const cancelButton = document.createElement("button");
            cancelButton.textContent = booking.status === "Cancelled" ? "Cancelled" : "Cancel";
            cancelButton.className = "delete-btn";
            cancelButton.disabled = booking.status === "Cancelled";
            cancelButton.dataset.reference = booking.reference;
            cancelButton.addEventListener("click", function () {
                if (!confirm("Cancel booking " + booking.reference + "?")) return;
                const allBookings = getBookings();
                localStorage.setItem("eventifyBookings", JSON.stringify(
                    allBookings.map(item => item.reference === booking.reference
                        ? { ...item, status: "Cancelled" }
                        : item)
                ));
                renderAdminDashboard();
            });
            actions.appendChild(cancelButton);
            row.appendChild(actions);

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
            description: document.getElementById("admin-event-description").value.trim(),
            category: document.getElementById("admin-event-category").value.trim(),
            capacity: Number(document.getElementById("admin-event-capacity").value)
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
        document.getElementById("admin-save-button").textContent = "Add Event";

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
            document.getElementById("admin-event-category").value =
                selectedEvent.category || "Other";
            document.getElementById("admin-event-capacity").value =
                selectedEvent.capacity || 500;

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