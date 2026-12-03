
// WHATSAPP CONFIGURATION
// Replace with your actual number: country code + number, without +
// Example format: 2348012345678

const WHATSAPP_NUMBER = "2349061391795";

function openWhatsApp(message) {
    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
        alert(
            "Please add your correct WhatsApp number " +
            "in js/products.js before accepting orders."
        );
        return;
    }

    const url =
        "https://wa.me/" +
        WHATSAPP_NUMBER +
        "?text=" +
        encodeURIComponent(message);

    window.open(url, "_blank", "noopener,noreferrer");
}


// PRODUCT ORDER BUTTONS
document.querySelectorAll("[data-product]").forEach(button => {
    button.addEventListener("click", () => {
        const product = button.dataset.product;

        openWhatsApp(
            "Hello Songs of Zion Printing Press! " +
            "I would like to make an enquiry/order for: " +
            product +
            ". Please send me your prices and available options."
        );
    });
});


// CUSTOM QUOTE BUTTON
const customOrderButton =
    document.getElementById("customOrderButton");

if (customOrderButton) {
    customOrderButton.addEventListener("click", event => {
        event.preventDefault();

        openWhatsApp(
            "Hello Songs of Zion Printing Press! " +
            "I would like to request a quote for a custom " +
            "printing project. Please assist me."
        );
    });
}


// FOOTER WHATSAPP LINK
const footerWhatsApp =
    document.getElementById("footerWhatsApp");

if (footerWhatsApp) {
    footerWhatsApp.addEventListener("click", event => {
        event.preventDefault();

        openWhatsApp(
            "Hello Songs of Zion Printing Press! " +
            "I would like to make an enquiry."
        );
    });
}


// PRODUCT SEARCH AND CATEGORY FILTERS
const searchInput =
    document.getElementById("productSearch");

const filterButtons =
    document.querySelectorAll(".filter-button");

const productCards =
    document.querySelectorAll(".product-card");

const emptyResults =
    document.getElementById("emptyResults");

let activeCategory = "all";

function filterProducts() {
    if (!searchInput || !emptyResults) return;

    const searchTerm =
        searchInput.value.trim().toLowerCase();

    let visibleCount = 0;

    productCards.forEach(card => {
        const category = card.dataset.category;
        const text = card.textContent.toLowerCase();

        const matchesCategory =
            activeCategory === "all" ||
            category === activeCategory ||
            category === "all";

        const matchesSearch = text.includes(searchTerm);

        const show = matchesCategory && matchesSearch;

        card.hidden = !show;

        if (show) visibleCount++;
    });

    emptyResults.style.display =
        visibleCount === 0 ? "block" : "none";
}

if (searchInput) {
    searchInput.addEventListener("input", filterProducts);
}

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        activeCategory = button.dataset.category;

        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        filterProducts();
    });
});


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
