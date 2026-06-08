document.addEventListener("DOMContentLoaded", () => {
    // ==========================
    // EMAILJS INITIALIZATION
    // ==========================
    emailjs.init(EMAIL_CONFIG.publicKey);

    // ==========================
    // SELECTORS
    // ==========================
    const bookingModal = document.getElementById("bookingModal");
    const openBtns = document.querySelectorAll(".btn-open");
    const closeBtn = document.querySelector(".btn-close");
    const appointmentForm = document.getElementById("appointmentForm");
    const dateInput = document.getElementById("bookingDate");
    const slotSelect = document.getElementById("bookingSlot");

    // ==========================
    // DISABLE PAST DATES
    // ==========================
    if (dateInput) {
        const today = new Date().toISOString().split("T")[0];
        dateInput.setAttribute("min", today);
        dateInput.addEventListener("change", updateAvailableSlots);
    }

    // ==========================
    // MODAL FUNCTIONS
    // ==========================
    const openModal = () => {
        bookingModal.style.display = "flex";
        document.body.style.overflow = "hidden";
        updateAvailableSlots();
    };

    const closeModal = () => {
        bookingModal.style.display = "none";
        document.body.style.overflow = "auto";

        if (appointmentForm) {
            appointmentForm.reset();
        }
    };

    openBtns.forEach((btn) => {
        btn.addEventListener("click", openModal);
    });

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }

    window.addEventListener("click", (e) => {
        if (e.target === bookingModal) {
            closeModal();
        }
    });

    // ==========================
    // APPOINTMENT SUBMISSION
    // ==========================
    if (appointmentForm) {
        appointmentForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const clientName =
                document.getElementById("userName").value.trim();

            const clientEmail =
                document.getElementById("userEmail").value.trim();

            const clientDate = dateInput.value;
            const clientSlot = slotSelect.value;

            const today = new Date().toISOString().split("T")[0];

            // Validate date
            if (clientDate < today) {
                showPopup(
                    "Invalid date. You cannot book a past appointment.",
                    true
                );
                return;
            }

            const submitBtn =
                appointmentForm.querySelector(".submit-btn");

            submitBtn.innerText = "Processing...";
            submitBtn.disabled = true;

            // ==========================
            // CHECK FOR DOUBLE BOOKINGS
            // ==========================
            db.collection("appointments")
                .where("date", "==", clientDate)
                .where("slot", "==", clientSlot)
                .get()
                .then((snapshot) => {
                    if (!snapshot.empty) {
                        showPopup(
                            "Conflict: This slot has already been booked.",
                            true
                        );

                        submitBtn.innerText = "Submit Request";
                        submitBtn.disabled = false;
                        return;
                    }

                    // ==========================
                    // SAVE TO FIREBASE
                    // ==========================
                    return db.collection("appointments").add({
                        name: clientName,
                        email: clientEmail,
                        date: clientDate,
                        slot: clientSlot,
                        timestamp: new Date()
                    });
                })
                .then(() => {
                    const emailParams = {
                        user_name: clientName,
                        user_email: clientEmail,
                        booking_date: clientDate,
                        booking_slot: clientSlot
                    };

                    // ==========================
                    // EMAILJS
                    // ==========================
                    return emailjs.send(
                        EMAIL_CONFIG.serviceId,
                        EMAIL_CONFIG.templateId,
                        emailParams
                    );
                })
                .then(() => {
                    // ==========================
                    // CONFETTI
                    // ==========================
                    if (typeof confetti === "function") {
                        confetti({
                            particleCount: 150,
                            spread: 70,
                            origin: { y: 0.6 },
                            colors: [
                                "#008000",
                                "#228B22",
                                "#32CD32"
                            ]
                        });
                    }

                    showPopup(
                        "Success! Your appointment has been confirmed."
                    );

                    closeModal();

                    submitBtn.innerText = "Submit Request";
                    submitBtn.disabled = false;
                })
                .catch((err) => {
                    console.error("Booking Error:", err);

                    showPopup(
                        "Something went wrong. Please try again.",
                        true
                    );

                    submitBtn.innerText = "Submit Request";
                    submitBtn.disabled = false;
                });
        });
    }

    // ==========================
    // AVAILABLE SLOT CHECKER
    // ==========================
    function updateAvailableSlots() {
        if (!dateInput || !slotSelect) return;

        const now = new Date();
        const today = now.toISOString().split("T")[0];
        const currentHour = now.getHours();

        if (dateInput.value === today) {
            Array.from(slotSelect.options).forEach((option) => {
                if (!option.value) return;

                const slotHour = parseInt(
                    option.value.split(":")[0],
                    10
                );

                option.disabled = slotHour <= currentHour;
            });
        } else {
            Array.from(slotSelect.options).forEach((option) => {
                option.disabled = false;
            });
        }
    }
});

// ==========================
// CUSTOM POPUP
// ==========================
function showPopup(message, isError = false) {
    const popup = document.createElement("div");

    popup.id = "customPopup";
    popup.style.borderColor = isError
        ? "#ff0000"
        : "#008000";

    popup.innerHTML = `
        <h3>Apex Dental Care</h3>
        <p>${message}</p>
    `;

    document.body.appendChild(popup);

    setTimeout(() => {
        popup.remove();
    }, 3000);
}

