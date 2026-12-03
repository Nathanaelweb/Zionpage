


import {
    auth,
    db,
    collection,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp
} from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

import {
    Timestamp
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";


/* ========================================================
   1. CONFIGURATION
======================================================== */

const ADMIN_UID = "vgYWyRGvwKYEbQD1XqzaOeUAvpq1";
const ADVERT_COLLECTION = "advertisements";

let advertisements = [];
let currentFilter = "all";
let isLoading = false;


/* ========================================================
   2. HTML ELEMENTS
======================================================== */

const advertList = document.getElementById("advertAdminList");
const advertMessage = document.getElementById("advertAdminMessage");
const filterButtons = document.querySelectorAll(".advert-filter");


/* ========================================================
   3. HELPER FUNCTIONS
======================================================== */

function showAdvertMessage(message, isError = false) {
    if (!advertMessage) return;

    advertMessage.textContent = message;
    advertMessage.style.color = isError ? "#dc2626" : "#16a34a";
}

function isAdministrator() {
    return auth.currentUser?.uid === ADMIN_UID;
}

function getExpiryDate(advert) {
    if (!advert.endAt) return null;

    if (typeof advert.endAt.toDate === "function") {
        return advert.endAt.toDate();
    }

    const date = new Date(advert.endAt);
    return Number.isNaN(date.getTime()) ? null : date;
}

function isExpired(advert) {
    const expiry = getExpiryDate(advert);
    return expiry !== null && expiry.getTime() <= Date.now();
}

function isActive(advert) {
    return (
        advert.status === "approved" &&
        advert.paymentStatus === "confirmed" &&
        !isExpired(advert)
    );
}

function formatDate(date) {
    if (!date) return "Not set";

    return date.toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function createButton(label, action, advertId, className = "") {
    const button = createElement("button", className, label);

    button.type = "button";
    button.dataset.action = action;
    button.dataset.advertId = advertId;

    return button;
}

function updateAdvertStatistics() {
    const pending = advertisements.filter(
        advert => advert.status === "pending"
    );

    const unpaid = advertisements.filter(
        advert => advert.paymentStatus === "pending"
    );

    const active = advertisements.filter(isActive);

    const expired = advertisements.filter(
        advert =>
            advert.status === "approved" &&
            advert.paymentStatus === "confirmed" &&
            isExpired(advert)
    );

    const counts = {
        pendingAdvertCount: pending.length,
        unpaidAdvertCount: unpaid.length,
        activeAdvertCount: active.length,
        expiredAdvertCount: expired.length
    };

    Object.entries(counts).forEach(([id, count]) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = count.toLocaleString();
        }
    });
}


/* ========================================================
   4. LOAD ADVERTISEMENTS
======================================================== */

async function loadAdvertisements() {
    if (!isAdministrator() || isLoading) return;

    isLoading = true;

    if (advertList) {
        advertList.textContent = "Loading advertisements...";
    }

    try {
        const snapshot = await getDocs(
            collection(db, ADVERT_COLLECTION)
        );

        advertisements = snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        advertisements.sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
        });

        updateAdvertStatistics();
        displayAdvertisements();

        showAdvertMessage(
            `${advertisements.length} advertisement(s) loaded.`
        );

    } catch (error) {
        console.error("Advertisement loading error:", error);

        if (advertList) {
            advertList.textContent =
                "Unable to load advertisements. Check your Firestore rules and internet connection.";
        }

        showAdvertMessage(
            error.message || "Could not load advertisements.",
            true
        );

    } finally {
        isLoading = false;
    }
}


/* ========================================================
   5. FILTER ADVERTISEMENTS
======================================================== */

function matchesFilter(advert) {
    switch (currentFilter) {
        case "pending":
            return advert.status === "pending";

        case "unpaid":
            return advert.paymentStatus === "pending";

        case "active":
            return isActive(advert);

        case "expired":
            return (
                advert.status === "approved" &&
                advert.paymentStatus === "confirmed" &&
                isExpired(advert)
            );

        case "rejected":
            return advert.status === "rejected";

        default:
            return true;
    }
}


/* ========================================================
   6. DISPLAY ADVERTISEMENTS
======================================================== */

function displayAdvertisements() {
    if (!advertList) return;

    advertList.replaceChildren();

    const filtered = advertisements.filter(matchesFilter);

    if (filtered.length === 0) {
        advertList.appendChild(
            createElement(
                "p",
                "",
                "No advertisements found in this category."
            )
        );
        return;
    }

    filtered.forEach(advert => {
        advertList.appendChild(createAdvertCard(advert));
    });
}

function createAdvertCard(advert) {
    const card = createElement("article", "advert-admin-card");

    const heading = createElement(
        "h3",
        "",
        advert.title || "Untitled advertisement"
    );

    card.appendChild(heading);

    // Business image
    if (advert.imageUrl) {
        const image = createElement("img");

        image.src = advert.imageUrl;
        image.alt = advert.title || "Advertisement image";
        image.loading = "lazy";

        image.onerror = () => {
            image.style.display = "none";
        };

        card.appendChild(image);
    }

    // Business information
    const details = [
        `Company: ${advert.company || "Not provided"}`,
        `Owner: ${advert.ownerName || "Not provided"}`,
        `Email: ${advert.email || "Not provided"}`,
        `Phone: ${advert.phone || "Not provided"}`,
        `WhatsApp: ${advert.whatsapp || "Not provided"}`,
        `Category: ${advert.category || "Not specified"}`,
        `Package: ${advert.package || "Not specified"}`,
        `Description: ${advert.description || "No description"}`
    ];

    details.forEach(detail => {
        card.appendChild(createElement("p", "", detail));
    });

    // Website link
    if (advert.link) {
        try {
            const url = new URL(advert.link);

            if (url.protocol === "https:" || url.protocol === "http:") {
                const link = createElement(
                    "a",
                    "",
                    "Visit Advertiser Website"
                );

                link.href = url.href;
                link.target = "_blank";
                link.rel = "noopener noreferrer";

                card.appendChild(link);
            }
        } catch (error) {
            console.warn("Invalid advertiser link:", advert.link);
        }
    }

    // Advertisement and payment status
    const statusText =
        `Advertisement: ${advert.status || "unknown"} | ` +
        `Payment: ${advert.paymentStatus || "unknown"}`;

    card.appendChild(
        createElement("p", "advert-status", statusText)
    );

    card.appendChild(
        createElement(
            "p",
            "advert-status",
            advert.featured ? "Featured" : "Not featured"
        )
    );

    const expiry = getExpiryDate(advert);

    card.appendChild(
        createElement(
            "p",
            "",
            `Expiry date: ${expiry ? formatDate(expiry) : "Not set"}`
        )
    );

    // Action buttons
    const actions = createElement("div", "advert-admin-actions");

    if (advert.status === "pending") {
        actions.appendChild(
            createButton(
                "Approve Advertisement",
                "approve",
                advert.id
            )
        );

        actions.appendChild(
            createButton(
                "Reject Advertisement",
                "reject",
                advert.id
            )
        );
    }

    if (advert.paymentStatus === "pending") {
        actions.appendChild(
            createButton(
                "Confirm Bank Transfer",
                "confirm-payment",
                advert.id
            )
        );
    }

    if (
        advert.status === "approved" &&
        advert.paymentStatus === "confirmed"
    ) {
        actions.appendChild(
            createButton(
                advert.featured ? "Remove Featured" : "Mark as Featured",
                "toggle-feature",
                advert.id
            )
        );
    }

    // Expiry date control
    const dateLabel = createElement(
        "label",
        "",
        "Advertising expiry date"
    );

    dateLabel.htmlFor = `expiry-${advert.id}`;

    const expiryInput = createElement("input");

    expiryInput.type = "date";
    expiryInput.id = `expiry-${advert.id}`;
    expiryInput.dataset.expiryId = advert.id;

    if (expiry) {
        const localDate = new Date(
            expiry.getTime() - expiry.getTimezoneOffset() * 60000
        );

        expiryInput.value = localDate.toISOString().slice(0, 10);
    }

    actions.append(dateLabel, expiryInput);

    actions.appendChild(
        createButton(
            "Save Expiry Date",
            "save-expiry",
            advert.id
        )
    );

    // Delete button - available for every advertisement
    actions.appendChild(
        createButton(
            "Delete Advertisement",
            "delete",
            advert.id,
            "delete-advert-btn"
        )
    );

    card.appendChild(actions);

    return card;
}


/* ========================================================
   7. UPDATE ADVERTISEMENT
======================================================== */

async function updateAdvertisement(advertId, changes) {
    if (!isAdministrator()) {
        throw new Error(
            "You are not authorized to manage advertisements."
        );
    }

    await updateDoc(
        doc(db, ADVERT_COLLECTION, advertId),
        {
            ...changes,
            updatedAt: serverTimestamp()
        }
    );
}


/* ========================================================
   8. DELETE ADVERTISEMENT
======================================================== */

async function deleteAdvertisement(advertId, button) {
    if (!isAdministrator()) {
        showAdvertMessage(
            "Administrator access required.",
            true
        );
        return;
    }

    const advert = advertisements.find(
        item => item.id === advertId
    );

    if (!advert) {
        showAdvertMessage("Advertisement not found.", true);
        return;
    }

    const confirmed = confirm(
        `Permanently delete "${advert.title || advert.company || "this advertisement"}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
        if (button) {
            button.disabled = true;
            button.textContent = "Deleting...";
        }

        await deleteDoc(
            doc(db, ADVERT_COLLECTION, advertId)
        );

        showAdvertMessage("Advertisement deleted successfully.");

        await loadAdvertisements();

    } catch (error) {
        console.error("Advertisement delete error:", error);

        showAdvertMessage(
            error.message || "Unable to delete advertisement.",
            true
        );

        if (button) {
            button.disabled = false;
            button.textContent = "Delete Advertisement";
        }
    }
}


/* ========================================================
   9. ADVERTISEMENT ACTIONS
======================================================== */

async function handleAdvertAction(action, advertId, button) {
    const advert = advertisements.find(
        item => item.id === advertId
    );

    if (!advert) {
        showAdvertMessage("Advertisement not found.", true);
        return;
    }

    if (!isAdministrator()) {
        showAdvertMessage("Administrator access required.", true);
        return;
    }

    // Handle deletion separately because it removes the document,
    // rather than updating its fields.
    if (action === "delete") {
        await deleteAdvertisement(advertId, button);
        return;
    }

    let changes = {};
    let successMessage = "";

    switch (action) {
        case "approve":
            if (advert.status !== "pending") return;

            if (!confirm("Approve this advertisement?")) return;

            changes.status = "approved";
            successMessage = "Advertisement approved.";
            break;

        case "reject":
            if (!confirm("Reject this advertisement?")) return;

            changes.status = "rejected";
            changes.featured = false;
            successMessage = "Advertisement rejected.";
            break;

        case "confirm-payment":
            if (advert.paymentStatus !== "pending") return;

            if (!confirm(
                "Have you verified that this business transferred the correct payment?"
            )) return;

            changes.paymentStatus = "confirmed";
            successMessage = "Bank transfer confirmed.";
            break;

        case "toggle-feature":
            if (
                advert.status !== "approved" ||
                advert.paymentStatus !== "confirmed"
            ) {
                showAdvertMessage(
                    "Only approved and paid advertisements can be featured.",
                    true
                );
                return;
            }

            if (isExpired(advert)) {
                showAdvertMessage(
                    "This advertisement has expired. Set a future expiry date first.",
                    true
                );
                return;
            }

            changes.featured = !advert.featured;

            successMessage = changes.featured
                ? "Advertisement marked as featured."
                : "Advertisement removed from featured adverts.";
            break;

        case "save-expiry": {
            // Use the element ID instead of CSS.escape for better
            // compatibility with older browsers.
            const input = document.getElementById(
                `expiry-${advertId}`
            );

            if (!input || !input.value) {
                showAdvertMessage(
                    "Please select an expiry date.",
                    true
                );
                return;
            }

            // End the advertisement at 11:59:59 PM on the selected date.
            const expiryDate = new Date(
                `${input.value}T23:59:59.999`
            );

            if (
                Number.isNaN(expiryDate.getTime()) ||
                expiryDate.getTime() <= Date.now()
            ) {
                showAdvertMessage(
                    "Choose an expiry date in the future.",
                    true
                );
                return;
            }

            if (
                advert.status !== "approved" ||
                advert.paymentStatus !== "confirmed"
            ) {
                showAdvertMessage(
                    "Approve the advertisement and confirm its payment before setting its advertising expiry.",
                    true
                );
                return;
            }

            changes.endAt = Timestamp.fromDate(expiryDate);
            successMessage = "Advertising expiry date saved.";
            break;
        }

        default:
            return;
    }

    try {
        if (button) {
            button.disabled = true;
            button.textContent = "Saving...";
        }

        await updateAdvertisement(advertId, changes);

        showAdvertMessage(successMessage);

        await loadAdvertisements();

    } catch (error) {
        console.error("Advertisement update error:", error);

        showAdvertMessage(
            error.message || "Unable to update advertisement.",
            true
        );

        if (button) {
            button.disabled = false;
            button.textContent = "Try Again";
        }
    }
}


/* ========================================================
   10. FILTER BUTTON EVENTS
======================================================== */

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter || "all";

        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        displayAdvertisements();
    });
});


/* ========================================================
   11. ADVERTISEMENT ACTION EVENTS
======================================================== */

if (advertList) {
    advertList.addEventListener("click", async event => {
        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) return;

        const action = button.dataset.action;
        const advertId = button.dataset.advertId;

        if (!action || !advertId) return;

        await handleAdvertAction(
            action,
            advertId,
            button
        );
    });
}


/* ========================================================
   12. AUTHENTICATION CHECK
======================================================== */

onAuthStateChanged(auth, user => {
    if (!user || user.uid !== ADMIN_UID) {
        advertisements = [];

        if (advertList) {
            advertList.textContent =
                "Sign in with your authorized administrator account to manage advertisements.";
        }

        updateAdvertStatistics();
        return;
    }

    loadAdvertisements();
});


