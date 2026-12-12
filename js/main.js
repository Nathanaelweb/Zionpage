import {
    db,
    collection,
    getDocs,
    query,
    where,
    limit
} from "./firebase.js";
loadFeaturedProducts();
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("open");

        menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
}

const yearElement = document.getElementById("currentYear");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// Replace this with your real WhatsApp number.
// Use digits only, including the country code.
const WHATSAPP_NUMBER = "2349061391795";

const whatsappFloat = document.getElementById("whatsappFloat");

if (whatsappFloat) {
    const message = encodeURIComponent(
        "Hello SONGS OF ZION PRINTING PRESS. I would like to make an enquiry."
    );

    whatsappFloat.href =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}








/* =========================================
   1. CREATE SAMPLE PRODUCTS IF NONE EXIST
========================================= */

try {
    const savedProducts = JSON.parse(
        localStorage.getItem("products") || "[]"
    );

    const sampleProducts = [
        {
            id: "product-1",
            name: "Business Cards",
            description: "Professional business card printing.",
            price: 5000,
            image: "images/d7ff7ad914064d23e50e4d97f85bac7c.jpg",
            available: true
        },
        {
            id: "product-2",
            name: "Flyers",
            description: "Quality flyers for businesses and events.",
            price: 10000,
            image: "images/2bee63cd92435faffc002b6c853e920b.jpg",
            available: true
        }
    ];

    if (savedProducts.length === 0) {
        localStorage.setItem(
            "products",
            JSON.stringify(sampleProducts)
        );
    }
} catch (error) {
    console.error("Error saving products:", error);
}


/* =========================================
   2. LOAD FEATURED PRODUCTS
========================================= */

function loadFeaturedProducts() {
    const productGrid = document.getElementById("productGrid");

    if (!productGrid) {
        console.error('Product section "#productGrid" was not found.');
        return;
    }

    try {
        const savedProducts = localStorage.getItem("products");
        const products = savedProducts
            ? JSON.parse(savedProducts)
            : [];

        if (!Array.isArray(products)) {
            throw new Error("Saved products must be an array.");
        }

        const featuredProducts = products
            .filter(product => product.available !== false)
            .slice(0, 6);

        if (featuredProducts.length === 0) {
            productGrid.innerHTML =
                "<p>No products available yet. Please add products first.</p>";
            return;
        }

        productGrid.innerHTML = "";

        featuredProducts.forEach(product => {
            const card = document.createElement("article");
            card.className = "product-card";

            /* Product image */
            const imageWrapper = document.createElement("div");
            imageWrapper.className = "product-card-image";

            const image = document.createElement("img");

            image.src = product.image || "images/product-placeholder.jpg";
            image.alt = product.name || "Printing product";
            image.loading = "lazy";

            image.onerror = () => {
                image.onerror = null;
                image.alt = "Product image unavailable";
            };

            imageWrapper.appendChild(image);

            /* Product details */
            const content = document.createElement("div");
            content.className = "product-card-content";

            const name = document.createElement("h3");
            name.className = "product-card-title";
            name.textContent = product.name || "Printing Product";

            const description = document.createElement("p");
            description.className = "product-card-description";
            description.textContent =
                product.description || "Quality printing services.";

            /* Order button */
            const button = document.createElement("a");
            button.className = "product-card-button";
            button.href =
                "contact.html?product=" +
                encodeURIComponent(product.name || "Printing product");
            button.textContent = "Order Now";

            content.append(name, description, button);
            card.append(imageWrapper, content);
            productGrid.appendChild(card);
        });

    } catch (error) {
        console.error("Error loading local products:", error);

        productGrid.innerHTML =
            "<p>Unable to display products. Please check your saved product data.</p>";
    }
}


/* =========================================
   3. DISPLAY PRODUCTS
========================================= */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        loadFeaturedProducts
    );
} else {
    loadFeaturedProducts();
}
document.addEventListener("DOMContentLoaded", function () {

    const video = document.getElementById("heroVideo");

    if (video) {

        // Start video from the beginning
        video.pause();
        video.currentTime = 0;
        video.muted = false;

        // Play video once
        const playVideo = video.play();

        if (playVideo !== undefined) {
            playVideo.catch(function (error) {
                console.warn("Video autoplay was blocked:", error);
            });
        }

        // Handle video errors
        video.addEventListener("error", function () {
            console.error("Unable to load hero video:", video.error);
        });

        // Ensure video does not repeat
        video.loop = false;
    }

});
