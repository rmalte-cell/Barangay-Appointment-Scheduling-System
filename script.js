const STORAGE_KEY = "bass_complete_project_v1";

    function localDate() {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Manila",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const value = type =>
            parts.find(part => part.type === type).value;

        return '${value("year")}-${value("month")}-${value("day")}';
    }

    function sampleData() {
        return {
            appointments: [
                {
                    id: "A001",
                    resident: "Sample Person 01",
                    contact: "09XXXXXXXXX",
                    zone: "Zone 1",
                    service: "Barangay Clearance",
                    date: localDate(),
                    time: "8:00 AM",
                    status: "Pending"
                },
                {
                    id: "A002",
                    resident: "Sample Person 02",
                    contact: "09XXXXXXXXX",
                    zone: "Zone 2",
                    service: "Certificate of Residency",
                    date: localDate(),
                    time: "9:00 AM",
                    status: "Confirmed"
                },
                {
                    id: "A003",
                    resident: "Sample Person 03",
                    contact: "09XXXXXXXXX",
                    zone: "Zone 3",
                    service: "Certificate of Indigency",
                    date: localDate(),
                    time: "10:00 AM",
                    status: "Pending"
                }
            ],
            complaints: [
                {
                    id: "C001",
                    complainant: "Sample Person 04",
                    respondent: "Sample Person 05",
                    zone: "Zone 4",
                    category: "Noise Concern",
                    description: "Sample complaint for demonstration.",
                    status: "Pending"
                }
            ]
        };
    }

    function loadData() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed.appointments) &&
                    Array.isArray(parsed.complaints)) {
                    return parsed;
                }
            }
        } catch (error) {
            console.warn("Browser storage unavailable.");
        }

        return sampleData();
    }

    let database = loadData();
    let selectedAppointment = null;
    let selectedCase = null;

    function saveData() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(database)
            );
            return true;
        } catch (error) {
            notify("Browser storage is unavailable. Changes may be lost.");
            return false;
        }
    }

    function notify(text) {
        const message = document.getElementById("message");
        message.textContent = text;
        message.style.display = "block";
        clearTimeout(notify.timer);
        notify.timer = setTimeout(() => {
            message.style.display = "none";
        }, 6000);
    }

    function showPage(page) {
        document.querySelectorAll(".page").forEach(section => {
            section.classList.toggle("active", section.id === page);
        });

        document.querySelectorAll("nav [data-page]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });

        if (page === "admin") {
            database = loadData();
            renderAdmin();
        }

        window.scrollTo(0, 0);
    }

    document.querySelectorAll("[data-page]").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    function selectService(service) {
        document.getElementById("service").value = service;
        showPage("booking");
    }

    function nextId(prefix, records) {
        const highest = records.reduce((max, record) => {
            const number = Number(record.id.slice(1)) || 0;
            return Math.max(max, number);
        }, 0);

        return prefix + String(highest + 1).padStart(3, "0");
    }

    document.getElementById("bookingDate").min = localDate();
    document.getElementById("scheduleDate").value = localDate();

    document.getElementById("bookingForm")
        .addEventListener("submit", event => {
            event.preventDefault();

            const form = Object.fromEntries(
                new FormData(event.currentTarget)
            );

            if (form.date < localDate()) {
                notify("Please choose today or a future date.");
                return;
            }

            const day = new Date(form.date + "T12:00:00").getDay();

            if (day === 0 || day === 6) {
                notify("Please select a weekday.");
                return;
            }

            database = loadData();

            const id = nextId("A", database.appointments);

            database.appointments.push({
                ...form,
                id,
                status: "Pending"
            });

            const saved = saveData();

            if (saved) {
                event.currentTarget.reset();
                notify("Appointment " + id + " saved as Pending.");
            }

            window.scrollTo(0, 0);
        });

    document.getElementById("complaintForm")
        .addEventListener("submit", event => {
            event.preventDefault();

            const form = Object.fromEntries(
                new FormData(event.currentTarget)
            );

            if (form.respondent &&
                form.complainant.trim().toLowerCase() ===
                form.respondent.trim().toLowerCase()) {
                notify("Complainant and respondent must be different.");
                return;
            }

            database = loadData();

            const id = nextId("C", database.complaints);

            database.complaints.push({
                ...form,
                id,
                status: "Pending"
            });

            if (saveData()) {
                event.currentTarget.reset();
                notify("Complaint " + id + " saved.");
            }

            window.scrollTo(0, 0);
        });

    function makeCell(row, value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
        return cell;
    }

    function statusCell(row, status) {
        const cell = document.createElement("td");
        const tag = document.createElement("span");
        tag.className = "tag " + status;
        tag.textContent = status;
        cell.appendChild(tag);
        row.appendChild(cell);
    }

    function actionCell(row, callback) {
        const cell = document.createElement("td");
        const button = document.createElement("button");

        button.className = "secondary small-btn";
        button.textContent = "Review";
        button.addEventListener("click", callback);

        cell.appendChild(button);
        row.appendChild(cell);
    }

    function renderAdmin() {
        const appointments = database.appointments;

        document.getElementById("totalCount").textContent =
            appointments.length;

        document.getElementById("pendingCount").textContent =
            appointments.filter(a => a.status === "Pending").length;

        document.getElementById("confirmedCount").textContent =
            appointments.filter(a => a.status === "Confirmed").length;

        document.getElementById("complaintCount").textContent =
            database.complaints.length;

        renderAppointments();
        renderComplaints();
        renderSchedule();
    }

    function renderAppointments() {
        const body = document.getElementById("appointmentRows");
        const search = document.getElementById("search")
            .value.toLowerCase();

        const status = document.getElementById("statusFilter").value;

        body.replaceChildren();

        const records = database.appointments.filter(a => {
            const matchesSearch =
                (a.resident + " " + a.service + " " + a.id)
                    .toLowerCase().includes(search);

            return matchesSearch &&
                (status === "All" || a.status === status);
        });

        records.forEach(a => {
            const row = document.createElement("tr");

            makeCell(row, a.id);
            makeCell(row, a.resident);
            makeCell(row, a.service);
            makeCell(row, a.date + " · " + a.time);
            statusCell(row, a.status);
            actionCell(row, () => openReview(a.id));

            body.appendChild(row);
        });

        if (!records.length) {
            const row = document.createElement("tr");
            const cell = makeCell(row, "No matching requests.");
            cell.colSpan = 6;
            body.appendChild(row);
        }
    }

    function openReview(id) {
        const a = database.appointments.find(item => item.id === id);
        if (!a) return;

        selectedAppointment = id;

        document.getElementById("reviewInfo").textContent =
            a.id + " · " + a.resident + " · " +
            a.zone + " · " + a.service;

        document.getElementById("reviewStatus").value = a.status;
        document.getElementById("reviewDate").value = a.date;
        document.getElementById("reviewTime").value = a.time;

        document.getElementById("reviewDialog").showModal();
    }

    document.getElementById("reviewForm")
        .addEventListener("submit", event => {
            event.preventDefault();

            const a = database.appointments.find(
                item => item.id === selectedAppointment
            );

            if (!a) return;

            a.status = document.getElementById("reviewStatus").value;
            a.date = document.getElementById("reviewDate").value;
            a.time = document.getElementById("reviewTime").value;

            const saved = saveData();

            document.getElementById("reviewDialog").close();
            renderAdmin();

            if (saved) notify("Appointment updated.");
        });

    function renderComplaints() {
        const body = document.getElementById("complaintRows");
        body.replaceChildren();

        database.complaints.forEach(c => {
            const row = document.createElement("tr");

            makeCell(row, c.id);
            makeCell(row, c.complainant);
            makeCell(row, c.category);
            statusCell(row, c.status);
            actionCell(row, () => openCase(c.id));

            body.appendChild(row);
        });
    }

    function openCase(id) {
        const c = database.complaints.find(item => item.id === id);
        if (!c) return;

        selectedCase = id;

        document.getElementById("caseInfo").textContent =
            c.id + " · " + c.category + " · " + c.description;

        document.getElementById("caseStatus").value = c.status;
        document.getElementById("caseDialog").showModal();
    }

    document.getElementById("caseForm")
        .addEventListener("submit", event => {
            event.preventDefault();

            const c = database.complaints.find(
                item => item.id === selectedCase
            );

            if (!c) return;

            c.status = document.getElementById("caseStatus").value;

            const saved = saveData();

            document.getElementById("caseDialog").close();
            renderAdmin();

            if (saved) notify("Complaint status updated.");
        });

    function renderSchedule() {
        const date = document.getElementById("scheduleDate").value;
        const container = document.getElementById("scheduleList");

        container.replaceChildren();

        const records = database.appointments.filter(a =>
            a.date === date &&
            (a.status === "Confirmed" || a.status === "Rescheduled")
        );

        if (!records.length) {
            container.textContent = "No scheduled visits for this date.";
            return;
        }

        records.forEach(a => {
            const item = document.createElement("div");
            item.className = "hours";
            item.textContent =
                a.time + " · " + a.resident + " · " + a.service;
            container.appendChild(item);
        });
    }

    document.getElementById("search")
        .addEventListener("input", renderAppointments);

    document.getElementById("statusFilter")
        .addEventListener("change", renderAppointments);

    document.getElementById("scheduleDate")
        .addEventListener("change", renderSchedule);

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            database = loadData();
            renderAdmin();
        }
    });

    renderAdmin();