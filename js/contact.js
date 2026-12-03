
"use strict";

// Replace this placeholder with your real WhatsApp number.
// Nigerian format: 234 followed by your number.
// Do not include +, spaces or dashes.
const WHATSAPP_NUMBER = "2349061391795";

// Automatically update the footer copyright year.
const yearElement = document.getElementById("currentYear");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// Open WhatsApp with the customer's completed enquiry.
const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!contactForm.reportValidity()) {
            return;
        }

        if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
            alert(
                "Please enter your correct WhatsApp number in js/contact.js."
            );
            return;
        }

        const name = document
            .getElementById("customerName")
            .value.trim();

        const email = document
            .getElementById("customerEmail")
            .value.trim();

        const phone = document
            .getElementById("customerPhone")
            .value.trim();

        const service = document
            .getElementById("service")
            .value;

        const message = document
            .getElementById("customerMessage")
            .value.trim();

        if (!name || !email || !service || !message) {
            alert("Please complete all required fields.");
            return;
        }

        const enquiry = [
            "NEW CUSTOMER ENQUIRY",
            "",
            "Business: Songs of Zion Printing Press",
            "Customer Name: " + name,
            "Email: " + email,
            "Phone: " + (phone || "Not provided"),
            "Service Required: " + service,
            "",
            "Message:",
            message
        ].join("\n");

        const whatsappURL =
            "https://wa.me/" +
            WHATSAPP_NUMBER +
            "?text=" +
            encodeURIComponent(enquiry);

        window.open(
            whatsappURL,
            "_blank",
            "noopener,noreferrer"
        );
    });
}

// MOBILE NAVIGATION
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("open");

        menuToggle.setAttribute("aria-expanded", isOpen);
        menuToggle.textContent = isOpen ? "✕" : "☰";
    });

    navigation.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navigation.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.textContent = "☰";
        });
    });
}


// AUTOMATIC FOOTER YEAR
const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}
