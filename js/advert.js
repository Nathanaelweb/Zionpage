import {
    db,
    collection,
    addDoc,
    getDocs,
    query,
    where,
    serverTimestamp
} from "./firebase.js";


/* =========================================
   CONFIGURATION
========================================= */

// Replace this with your actual WhatsApp number.
// Use country code and numbers only, without + or spaces.
// Example format: 2348012345678
const BUSINESS_WHATSAPP = "2349061391795";

const ADVERT_COLLECTION = "advertisements";

const DEFAULT_IMAGE = "images/default-book.png";


/* =========================================
   ELEMENTS
========================================= */

const menuToggle = document.getElementById("menuToggle");
const mainNavigation = document.getElementById("mainNavigation");

const advertGrid = document.getElementById("businessAdvertGrid");
const advertSearch = document.getElementById("advertSearch");
const advertCategory = document.getElementById("advertCategory");
const advertResultsMessage = document.getElementById("advertResultsMessage");

const advertForm = document.getElementById("advertSubmissionForm");
const submitButton = document.getElementById("submitAdvertButton");
const formMessage = document.getElementById("advertFormMessage");

const whatsappAdvertButton = document.getElementById("whatsappAdvertButton");

const sliderLoading = document.getElementById("sliderLoading");
const sliderContent = document.getElementById("sliderContent");
const sliderEmpty = document.getElementById("sliderEmpty");
const sliderControls = document.getElementById("sliderControls");

const sliderImage = document.getElementById("sliderImage");
const sliderTitle = document.getElementById("sliderTitle");
const sliderDescription = document.getElementById("sliderDescription");
const sliderCompany = document.getElementById("sliderCompany");
const sliderLink = document.getElementById("sliderLink");

const previousSlide = document.getElementById("previousSlide");
const nextSlide = document.getElementById("nextSlide");
const sliderDots = document.getElementById("sliderDots");


/* =========================================
   PAGE SETUP
========================================= */

document.getElementById("currentYear").textContent =
    new Date().getFullYear();

menuToggle?.addEventListener("click", () => {
    mainNavigation.classList.toggle("open");
});

mainNavigation?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        mainNavigation.classList.remove("open");
    });
});


/* =========================================
   WHATSAPP LINK
========================================= */

function openWhatsApp(message) {
    if (!/^234\d{10}$/.test(BUSINESS_WHATSAPP)) {
        alert("The website administrator needs to configure the WhatsApp number in js/advert.js.");
        return;
    }

    const url =
        `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
}


whatsappAdvertButton?.addEventListener("click", event => {
    event.preventDefault();

    openWhatsApp(
        "Hello SONGS OF ZION PRINTING PRESS. I want to advertise my business on your website. Please send me the advertising details and bank payment information."
    );
});


/* =========================================
   ADVERTISEMENT DATA
========================================= */

let advertisements = [];
let featuredAdvertisements = [];

let currentSlide = 0;
let sliderTimer = null;


/* =========================================
   SAFE URL HELPERS
========================================= */

function safeImageSource(value) {
    if (!value || typeof value !== "string") {
        return DEFAULT_IMAGE;
    }

    const trimmed = value.trim();

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const url = new URL(trimmed);

            if (url.protocol === "https:" || url.protocol === "http:") {
                return url.href;
            }
        } catch {
            return DEFAULT_IMAGE;
        }

        return DEFAULT_IMAGE;
    }

    // Allow ordinary local image paths, but not script or data URLs.
    if (
        !trimmed.startsWith("/") &&
        !trimmed.startsWith("\\") &&
        !trimmed.includes("..") &&
        /^[a-zA-Z0-9_\-./ ]+\.(jpg|jpeg|png|webp|gif)$/i.test(trimmed)
    ) {
        return trimmed;
    }

    return DEFAULT_IMAGE;
}


function safeWebsiteLink(value) {
    if (!value || typeof value !== "string") {
        return "";
    }

    try {
        const url = new URL(value);

        if (url.protocol === "https:" || url.protocol === "http:") {
            return url.href;
        }
    } catch {
        return "";
    }

    return "";
}


function safeWhatsAppNumber(value) {
    return String(value || "").replace(/\D/g, "");
}


function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


/* =========================================
   LOAD APPROVED ADVERTISEMENTS
========================================= */

async function loadAdvertisements() {
    try {
        const advertsQuery = query(
            collection(db, ADVERT_COLLECTION),
            where("status", "==", "approved"),
            where("paymentStatus", "==", "confirmed")
        );

        const snapshot = await getDocs(advertsQuery);

        advertisements = snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        })).filter(advert => {
            if (advert.endAt) {
                const endDate = advert.endAt.toDate
                    ? advert.endAt.toDate()
                    : new Date(advert.endAt);

                if (!Number.isNaN(endDate.getTime()) && endDate < new Date()) {
                    return false;
                }
            }

            return true;
        });

        featuredAdvertisements = advertisements.filter(advert =>
            advert.featured === true
        );

        renderBusinessAdvertisements();
        setupSlider();

    } catch (error) {
        console.error("Error loading advertisements:", error);

        advertGrid.innerHTML =
            `<p class="advert-loading">Unable to load advertisements. Please try again later.</p>`;

        advertResultsMessage.textContent =
            "Please check your internet connection and Firebase permissions.";

        sliderLoading.hidden = true;
        sliderEmpty.hidden = false;
        sliderEmpty.querySelector("h3").textContent =
            "Advertisements are temporarily unavailable";
        sliderEmpty.querySelector("p").textContent =
            "Please visit again later.";
    }
}


/* =========================================
   BUSINESS ADVERT CARDS
========================================= */

function renderBusinessAdvertisements() {
    const searchText = advertSearch.value.trim().toLowerCase();
    const selectedCategory = advertCategory.value;

    const filtered = advertisements.filter(advert => {
        const title = String(advert.title || "").toLowerCase();
        const company = String(advert.company || "").toLowerCase();
        const description = String(advert.description || "").toLowerCase();
        const category = String(advert.category || "");

        const matchesSearch =
            title.includes(searchText) ||
            company.includes(searchText) ||
            description.includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    advertGrid.innerHTML = "";

    if (filtered.length === 0) {
        advertGrid.innerHTML = `
            <p class="advert-loading">
                No advertisements found. Try another search or category.
            </p>
        `;

        advertResultsMessage.textContent =
            advertisements.length === 0
                ? "No approved advertisements are available yet."
                : "";

        return;
    }

    advertResultsMessage.textContent =
        `${filtered.length} advertisement${filtered.length === 1 ? "" : "s"} found.`;

    filtered.forEach(advert => {
        const image = safeImageSource(advert.imageUrl);
        const website = safeWebsiteLink(advert.link);
        const phone = safeWhatsAppNumber(advert.whatsapp);

        const card = document.createElement("article");
        card.className = "business-advert-card";

        const imageElement = document.createElement("img");
        imageElement.src = image;
        imageElement.alt = advert.title || "Business advertisement";
        imageElement.loading = "lazy";

        imageElement.onerror = () => {
            imageElement.onerror = null;
            imageElement.src = DEFAULT_IMAGE;
        };

        const body = document.createElement("div");
        body.className = "business-advert-card-body";

        const category = document.createElement("span");
        category.className = "business-advert-category";
        category.textContent = advert.category || "Business";

        const title = document.createElement("h3");
        title.textContent = advert.title || "Business Advertisement";

        const company = document.createElement("p");
        company.textContent = advert.company || "";

        const description = document.createElement("p");
        description.textContent = advert.description || "";

        const actions = document.createElement("div");
        actions.className = "business-advert-actions";

        if (website) {
            const websiteButton = document.createElement("a");
            websiteButton.href = website;
            websiteButton.target = "_blank";
            websiteButton.rel = "noopener noreferrer";
            websiteButton.textContent = "Visit Website";
            actions.appendChild(websiteButton);
        }

        if (phone) {
            const whatsappButton = document.createElement("a");
            whatsappButton.href =
                `https://wa.me/${phone}?text=${encodeURIComponent(
                    "Hello, I saw your business advertisement on SONGS OF ZION PRINTING PRESS."
                )}`;

            whatsappButton.target = "_blank";
            whatsappButton.rel = "noopener noreferrer";
            whatsappButton.textContent = "WhatsApp";
            whatsappButton.className = "whatsapp-link";

            actions.appendChild(whatsappButton);
        }

        body.append(category, title, company, description, actions);
        card.append(imageElement, body);

        advertGrid.appendChild(card);
    });
}


advertSearch.addEventListener("input", renderBusinessAdvertisements);
advertCategory.addEventListener("change", renderBusinessAdvertisements);


/* =========================================
   AUTOMATIC FEATURED SLIDER
========================================= */

function setupSlider() {
    clearInterval(sliderTimer);

    sliderLoading.hidden = true;

    if (featuredAdvertisements.length === 0) {
        sliderContent.hidden = true;
        sliderControls.hidden = true;
        sliderEmpty.hidden = false;
        return;
    }

    sliderEmpty.hidden = true;
    sliderContent.hidden = false;

    sliderControls.hidden = featuredAdvertisements.length < 2;

    createSliderDots();
    showSlide(0);

    if (featuredAdvertisements.length > 1) {
        sliderTimer = setInterval(() => {
            showSlide(
                (currentSlide + 1) % featuredAdvertisements.length
            );
        }, 5000);
    }
}


function createSliderDots() {
    sliderDots.innerHTML = "";

    featuredAdvertisements.forEach((advert, index) => {
        const dot = document.createElement("button");

        dot.type = "button";
        dot.className = "slider-dot";
        dot.setAttribute("aria-label", `Show advertisement ${index + 1}`);

        dot.addEventListener("click", () => {
            showSlide(index);
            restartSlider();
        });

        sliderDots.appendChild(dot);
    });
}


function showSlide(index) {
    if (featuredAdvertisements.length === 0) return;

    currentSlide =
        (index + featuredAdvertisements.length) %
        featuredAdvertisements.length;

    const advert = featuredAdvertisements[currentSlide];

    sliderImage.src = safeImageSource(advert.imageUrl);
    sliderImage.alt = advert.title || "Featured advertisement";

    sliderImage.onerror = () => {
        sliderImage.onerror = null;
        sliderImage.src = DEFAULT_IMAGE;
    };

    sliderTitle.textContent = advert.title || "Featured Business";
    sliderDescription.textContent = advert.description || "";
    sliderCompany.textContent = advert.company || "";

    const website = safeWebsiteLink(advert.link);

    if (website) {
        sliderLink.href = website;
        sliderLink.style.display = "inline-flex";
        sliderLink.target = "_blank";
        sliderLink.rel = "noopener noreferrer";
    } else {
        sliderLink.style.display = "none";
    }

    sliderDots.querySelectorAll(".slider-dot").forEach((dot, dotIndex) => {
        dot.classList.toggle("active", dotIndex === currentSlide);
    });
}


function restartSlider() {
    clearInterval(sliderTimer);

    if (featuredAdvertisements.length > 1) {
        sliderTimer = setInterval(() => {
            showSlide(
                (currentSlide + 1) % featuredAdvertisements.length
            );
        }, 5000);
    }
}


previousSlide?.addEventListener("click", () => {
    showSlide(currentSlide - 1);
    restartSlider();
});

nextSlide?.addEventListener("click", () => {
    showSlide(currentSlide + 1);
    restartSlider();
});


/* =========================================
   PACKAGE SELECTION
========================================= */

document.querySelectorAll("[data-package]").forEach(button => {
    button.addEventListener("click", () => {
        const packageSelect = document.getElementById("advertPackage");

        packageSelect.value = button.dataset.package;
    });
});


/* =========================================
   SUBMIT ADVERTISEMENT TO FIREBASE
========================================= */

advertForm.addEventListener("submit", async event => {
    event.preventDefault();

    formMessage.textContent = "";
    formMessage.className = "form-message";

    const businessName =
        document.getElementById("businessName").value.trim();

    const ownerName =
        document.getElementById("ownerName").value.trim();

    const email =
        document.getElementById("businessEmail").value.trim();

    const phone =
        document.getElementById("businessPhone").value.trim();

    const whatsapp =
        document.getElementById("businessWhatsApp").value.trim();

    const category =
        document.getElementById("businessCategory").value;

    const title =
        document.getElementById("advertTitle").value.trim();

    const description =
        document.getElementById("advertDescription").value.trim();

    const imageUrl =
        document.getElementById("advertImage").value.trim();

    const linkInput =
        document.getElementById("businessLink").value.trim();

    const selectedPackage =
        document.getElementById("advertPackage").value;

    const agreement =
        document.getElementById("advertAgreement").checked;

    const validLink = linkInput ? safeWebsiteLink(linkInput) : "";

    if (linkInput && !validLink) {
        formMessage.textContent =
            "Please enter a valid website or social media link beginning with http:// or https://.";

        formMessage.classList.add("error");
        return;
    }

    if (imageUrl && safeImageSource(imageUrl) === DEFAULT_IMAGE) {
        formMessage.textContent =
            "Please enter a valid image URL or a local image path such as images/my-advert.jpg.";

        formMessage.classList.add("error");
        return;
    }

    if (!agreement) {
        formMessage.textContent =
            "Please confirm that the information is accurate.";

        formMessage.classList.add("error");
        return;
    }

    if (!businessName || !ownerName || !phone || !whatsapp ||
        !category || !title || !description || !selectedPackage) {
        formMessage.textContent =
            "Please complete all required fields.";

        formMessage.classList.add("error");
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        await addDoc(collection(db, ADVERT_COLLECTION), {
            company: businessName,
            ownerName,
            email,
            phone,
            whatsapp,
            category,
            title,
            description,
            imageUrl: imageUrl ? safeImageSource(imageUrl) : "",
            link: validLink,
            package: selectedPackage,

            status: "pending",
            paymentStatus: "pending",
            featured: false,

            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });

        formMessage.textContent =
            "Your advertisement has been submitted successfully! Please contact us on WhatsApp for bank details and payment confirmation. Your advert will appear after payment and admin approval.";

        formMessage.classList.add("success");

        const message = [
            "Hello SONGS OF ZION PRINTING PRESS.",
            "",
            "I have submitted an advertisement through your website.",
            `Business: ${businessName}`,
            `Contact Person: ${ownerName}`,
            `Package: ${selectedPackage}`,
            "",
            "Please send me your bank details and instructions for payment confirmation."
        ].join("\n");

        // Keep the form submission successful even if the advertiser
        // chooses not to open WhatsApp.
        const shouldOpenWhatsApp = confirm(
            "Your advert details have been submitted. Would you also like to contact us on WhatsApp for bank payment details?"
        );

        if (shouldOpenWhatsApp) {
            openWhatsApp(message);
        }

        advertForm.reset();

    } catch (error) {
        console.error("Error submitting advertisement:", error);

        formMessage.textContent =
            "We could not submit your advertisement. Please check your internet connection and try again.";

        formMessage.classList.add("error");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Advertisement";
    }
});


/* =========================================
   START PAGE
========================================= */

loadAdvertisements();