
/* =========================================
   SONGS OF ZION PRINTING PRESS
   ADMIN DASHBOARD
========================================= */

import {
    auth,
    db,
    collection,
    getDocs,
    doc,
    deleteDoc,
    addDoc,
    serverTimestamp
} from "./firebase.js";

import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";


/* =========================================
   1. CONFIGURATION
========================================= */

const ADMIN_UID = "vgYWyRGvwKYEbQD1XqzaOeUAvpq1";

const ANALYTICS_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbxDO42GKUiN4HEjUp4bZsTy_io_DEPsYilAsStG5rlffemPm94Sysb5B8jglpkTNiJu/exec";

const DEFAULT_BOOK_COVER = "images/default-book.png";


/* =========================================
   2. HTML ELEMENTS
========================================= */

const loginSection = document.getElementById("adminLogin");
const dashboard = document.getElementById("adminDashboard");

const loginForm = document.getElementById("adminLoginForm");
const emailInput = document.getElementById("adminEmail");
const passwordInput = document.getElementById("adminPassword");
const loginMessage = document.getElementById("loginMessage");

const logoutButton = document.getElementById("adminLogout");


/* =========================================
   3. HELPER FUNCTIONS
========================================= */

function getElement(id) {
    return document.getElementById(id);
}

function showLoginMessage(message) {
    if (loginMessage) {
        loginMessage.textContent = message;
    }
}

function showDashboardMessage(message, isError = false) {
    const messageElement = getElement("literatureMessage");

    if (!messageElement) {
        console.warn("literatureMessage element not found.");
        return;
    }

    messageElement.textContent = message;
    messageElement.style.color = isError ? "#dc2626" : "#16a34a";
}

function showLogin() {
    if (loginSection) loginSection.hidden = false;
    if (dashboard) dashboard.hidden = true;
}

function showDashboard() {
    if (loginSection) loginSection.hidden = true;
    if (dashboard) dashboard.hidden = false;
}

function getSavedArray(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error(`Could not read ${key}:`, error);
        return [];
    }
}


/* =========================================
   4. GOOGLE ANALYTICS STATISTICS
========================================= */

let analyticsRequestScript = null;
let analyticsRequestTimeout = null;

function loadAnalyticsStats() {
    const totalVisitors = getElement("totalVisitors");
    const totalSessions = getElement("totalSessions");
    const totalPageViews = getElement("totalPageViews");
    const visitorStatus = getElement("visitorStatus");

    if (
        !totalVisitors &&
        !totalSessions &&
        !totalPageViews &&
        !visitorStatus
    ) {
        return;
    }

    if (analyticsRequestScript) {
        analyticsRequestScript.remove();
        analyticsRequestScript = null;
    }

    if (analyticsRequestTimeout) {
        clearTimeout(analyticsRequestTimeout);
        analyticsRequestTimeout = null;
    }

    if (totalVisitors) totalVisitors.textContent = "Loading...";
    if (totalSessions) totalSessions.textContent = "Loading...";
    if (totalPageViews) totalPageViews.textContent = "Loading...";

    if (visitorStatus) {
        visitorStatus.textContent =
            "Loading Google Analytics data for the last 30 days...";
    }

    const callbackName = "songsOfZionAnalyticsCallback";

    try {
        delete window[callbackName];
    } catch (error) {
        console.warn("Could not reset Analytics callback.", error);
    }

    let completed = false;

    function finishRequest() {
        completed = true;

        if (analyticsRequestScript) {
            analyticsRequestScript.remove();
            analyticsRequestScript = null;
        }

        if (analyticsRequestTimeout) {
            clearTimeout(analyticsRequestTimeout);
            analyticsRequestTimeout = null;
        }

        try {
            delete window[callbackName];
        } catch (error) {
            console.warn("Could not clear Analytics callback.", error);
        }
    }

    window[callbackName] = function(data) {
        if (completed) return;

        finishRequest();

        if (!data || data.error) {
            if (totalVisitors) totalVisitors.textContent = "—";
            if (totalSessions) totalSessions.textContent = "—";
            if (totalPageViews) totalPageViews.textContent = "—";

            if (visitorStatus) {
                visitorStatus.textContent =
                    "Analytics report unavailable. Check Apps Script.";
            }

            console.error("Google Analytics response:", data);
            return;
        }

        const activeUsers = Number(data.activeUsers);
        const sessions = Number(data.sessions);
        const pageViews = Number(data.pageViews);

        if (
            !Number.isFinite(activeUsers) ||
            !Number.isFinite(sessions) ||
            !Number.isFinite(pageViews)
        ) {
            if (totalVisitors) totalVisitors.textContent = "—";
            if (totalSessions) totalSessions.textContent = "—";
            if (totalPageViews) totalPageViews.textContent = "—";

            if (visitorStatus) {
                visitorStatus.textContent =
                    "Analytics returned invalid statistics.";
            }

            return;
        }

        if (totalVisitors) {
            totalVisitors.textContent = activeUsers.toLocaleString();
        }

        if (totalSessions) {
            totalSessions.textContent = sessions.toLocaleString();
        }

        if (totalPageViews) {
            totalPageViews.textContent = pageViews.toLocaleString();
        }

        if (visitorStatus) {
            visitorStatus.textContent =
                "Google Analytics connected successfully · " +
                (data.period || "Last 30 days");
        }

        console.log("Google Analytics loaded successfully.");
    };

    const url = new URL(ANALYTICS_ENDPOINT);

    url.searchParams.set("callback", callbackName);
    url.searchParams.set("_", Date.now().toString());

    const script = document.createElement("script");
    script.src = url.toString();

    script.onerror = function() {
        if (completed) return;

        finishRequest();

        if (totalVisitors) totalVisitors.textContent = "—";
        if (totalSessions) totalSessions.textContent = "—";
        if (totalPageViews) totalPageViews.textContent = "—";

        if (visitorStatus) {
            visitorStatus.textContent =
                "Could not connect to Analytics. Check the web app deployment.";
        }
    };

    analyticsRequestScript = script;
    document.head.appendChild(script);

    analyticsRequestTimeout = setTimeout(() => {
        if (completed) return;

        finishRequest();

        if (totalVisitors) totalVisitors.textContent = "—";
        if (totalSessions) totalSessions.textContent = "—";
        if (totalPageViews) totalPageViews.textContent = "—";

        if (visitorStatus) {
            visitorStatus.textContent =
                "Analytics request timed out. Please try again.";
        }
    }, 15000);
}


/* =========================================
   5. UPDATE DASHBOARD STATISTICS
========================================= */

function updateStatistics() {
    const products = getSavedArray("products");
    const orders = getSavedArray("orders");
    const customers = getSavedArray("customers");

    const availableProducts = products.filter(
        product => product.available !== false
    );

    const totalProducts = getElement("totalProducts");
    const totalOrders = getElement("totalOrders");
    const totalCustomers = getElement("totalCustomers");

    if (totalProducts) {
        totalProducts.textContent =
            availableProducts.length.toLocaleString();
    }

    if (totalOrders) {
        totalOrders.textContent = orders.length.toLocaleString();
    }

    if (totalCustomers) {
        totalCustomers.textContent = customers.length.toLocaleString();
    }
}


/* =========================================
   6. DISPLAY PRODUCT TABLE
========================================= */

function displayProducts() {
    const products = getSavedArray("products");
    const productTable = getElement("productTable");

    if (!productTable) return;

    productTable.replaceChildren();

    if (products.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 3;
        cell.textContent =
            "No products found. Add products to get started.";

        row.appendChild(cell);
        productTable.appendChild(row);
        return;
    }

    products.forEach(product => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = product.name || "Unnamed product";

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent =
            product.description || "No description";

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        const isAvailable = product.available !== false;

        status.className = isAvailable
            ? "status"
            : "status unavailable";

        status.textContent = isAvailable
            ? "Available"
            : "Unavailable";

        statusCell.appendChild(status);

        row.append(nameCell, descriptionCell, statusCell);
        productTable.appendChild(row);
    });
}


/* =========================================
   7. LOAD PUBLISHED CHRISTIAN BOOKS
========================================= */

async function loadPublishedBooks() {
    const literatureTable = getElement("literatureTable");

    if (!literatureTable) {
        console.error("literatureTable not found in admin.html.");
        return;
    }

    literatureTable.innerHTML = `
        <tr>
            <td colspan="4">Loading published stories...</td>
        </tr>
    `;

    try {
        const booksRef = collection(db, "christianBooks");
        const snapshot = await getDocs(booksRef);

        const publishedBooks = snapshot.docs
            .map(bookDoc => ({
                id: bookDoc.id,
                ...bookDoc.data()
            }))
            .filter(book => book.status === "published");

        publishedBooks.sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
        });

        literatureTable.replaceChildren();

        if (publishedBooks.length === 0) {
            literatureTable.innerHTML = `
                <tr>
                    <td colspan="4">No published stories found.</td>
                </tr>
            `;
            return;
        }

        publishedBooks.forEach(book => {
            const row = document.createElement("tr");

            const titleCell = document.createElement("td");
            titleCell.textContent = book.title || "Untitled";

            const authorCell = document.createElement("td");
            authorCell.textContent = book.author || "Unknown";

            const categoryCell = document.createElement("td");
            categoryCell.textContent =
                book.category || "Uncategorized";

            const actionCell = document.createElement("td");

            const viewButton = document.createElement("button");
            viewButton.type = "button";
            viewButton.textContent = "View Book";
            viewButton.className = "view-story-btn";

            viewButton.addEventListener("click", () => {
                window.open(
                    `book.html?id=${encodeURIComponent(book.id)}`,
                    "_blank"
                );
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-story-btn";
            deleteButton.dataset.bookId = book.id;

            actionCell.append(viewButton, deleteButton);

            row.append(
                titleCell,
                authorCell,
                categoryCell,
                actionCell
            );

            literatureTable.appendChild(row);
        });

        console.log(
            `${publishedBooks.length} published stories displayed.`
        );

    } catch (error) {
        console.error("Firestore loading error:", error);
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);

        let errorMessage = "Could not load books.";

        if (error.code === "permission-denied") {
            errorMessage =
                "Access denied. Check your Firestore security rules.";
        } else if (error.code === "unavailable") {
            errorMessage =
                "Firebase is unavailable. Check your internet connection.";
        } else if (error.code === "unauthenticated") {
            errorMessage =
                "Please sign in to access the admin dashboard.";
        } else if (error.message) {
            errorMessage = error.message;
        }

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = errorMessage;

        row.appendChild(cell);
        literatureTable.replaceChildren(row);
    }
}


/* =========================================
   8. DELETE PUBLISHED STORY
========================================= */

async function deletePublishedBook(bookId, deleteButton) {
    const user = auth.currentUser;

    if (!user || user.uid !== ADMIN_UID) {
        alert("Only the administrator can delete stories.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to permanently delete this story?"
    );

    if (!confirmed) return;

    try {
        deleteButton.disabled = true;
        deleteButton.textContent = "Deleting...";

        await deleteDoc(doc(db, "christianBooks", bookId));

        showDashboardMessage(
            "Story deleted successfully!"
        );

        await loadPublishedBooks();

    } catch (error) {
        console.error("Story deletion error:", error);
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);

        let message = "Unable to delete story.";

        if (error.code === "permission-denied") {
            message =
                "Permission denied. Check your Firestore security rules.";
        } else if (error.code === "unavailable") {
            message =
                "Firebase is unavailable. Check your internet connection.";
        }

        showDashboardMessage(message, true);

        deleteButton.disabled = false;
        deleteButton.textContent = "Delete";
    }
}


/* =========================================
   9. DELETE BUTTON EVENT LISTENER
========================================= */

const literatureTable = getElement("literatureTable");

if (literatureTable) {
    literatureTable.addEventListener("click", async event => {
        const deleteButton = event.target.closest(
            ".delete-story-btn"
        );

        if (!deleteButton) return;

        const bookId = deleteButton.dataset.bookId;

        if (!bookId) {
            alert("Story ID not found.");
            return;
        }

        await deletePublishedBook(bookId, deleteButton);
    });
}


/* =========================================
   10. LOAD DASHBOARD
========================================= */

function loadDashboard() {
    updateStatistics();
    displayProducts();
    loadAnalyticsStats();
    loadPublishedBooks();

    const currentYear = getElement("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    console.log("Admin dashboard refreshed.");
}


/* =========================================
   11. ADMIN EMAIL/PASSWORD LOGIN
========================================= */

if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        showLoginMessage("");

        const email = emailInput?.value.trim();
        const password = passwordInput?.value;

        if (!email || !password) {
            showLoginMessage("Enter your email and password.");
            return;
        }

        const submitButton = loginForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Signing in...";
        }

        try {
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            showLoginMessage("");

        } catch (error) {
            console.error(
                "Admin sign-in failed:",
                error.code,
                error.message
            );

            let message = "Unable to sign in. Please try again.";

            if (error.code === "auth/invalid-credential") {
                message = "Incorrect email or password.";
            } else if (error.code === "auth/invalid-email") {
                message = "Please enter a valid email address.";
            } else if (error.code === "auth/too-many-requests") {
                message = "Too many attempts. Please try again later.";
            } else if (error.code === "auth/network-request-failed") {
                message = "Network error. Check your internet connection.";
            }

            showLoginMessage(message);

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Sign In";
            }
        }
    });
}


/* =========================================
   12. ADMIN SIGN OUT
========================================= */

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        try {
            await signOut(auth);
            showLoginMessage("You have signed out.");

        } catch (error) {
            console.error("Sign-out failed:", error);

            showLoginMessage(
                "Could not sign out. Please try again."
            );
        }
    });
}


/* =========================================
   13. AUTHENTICATION CHECK
========================================= */

showLogin();

onAuthStateChanged(auth, user => {
    if (!user) {
        showLogin();
        return;
    }

    if (user.uid !== ADMIN_UID) {
        showLogin();

        showLoginMessage(
            "This account is not authorized to access the admin dashboard."
        );

        signOut(auth).catch(error => {
            console.error(
                "Could not sign out unauthorized user:",
                error
            );
        });

        return;
    }

    showDashboard();
    loadDashboard();
});


/* =========================================
   14. REFRESH DASHBOARD BUTTON
========================================= */

const refreshButton = getElement("refreshDashboard");

if (refreshButton) {
    refreshButton.addEventListener("click", loadDashboard);
}


/* =========================================
   15. REFRESH ANALYTICS BUTTON
========================================= */

const refreshAnalyticsButton = getElement("refreshAnalytics");

if (refreshAnalyticsButton) {
    refreshAnalyticsButton.addEventListener(
        "click",
        loadAnalyticsStats
    );
}


/* =========================================
   16. BOOK COVER IMAGE PREVIEW
========================================= */

const bookCover = getElement("bookCover");
const bookCoverPreview = getElement("bookCoverPreview");

if (bookCover && bookCoverPreview) {

    bookCover.addEventListener("input", () => {

        const imagePath = bookCover.value.trim();

        bookCoverPreview.onerror = function() {
            this.onerror = null;
            this.src = DEFAULT_BOOK_COVER;
        };

        bookCoverPreview.src = imagePath || DEFAULT_BOOK_COVER;
    });
}


/* =========================================
   17. CHRISTIAN LITERATURE PUBLISHING
========================================= */

const literatureForm = getElement("literatureForm");

const bookTitle = getElement("bookTitle");
const bookAuthor = getElement("bookAuthor");
const bookCategory = getElement("bookCategory");
const bookDescription = getElement("bookDescription");
const bookContent = getElement("bookContent");

const publishBookButton = getElement("publishBookBtn");

let isPublishingBook = false;

if (literatureForm) {

    literatureForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (isPublishingBook) return;

        const user = auth.currentUser;

        if (!user || user.uid !== ADMIN_UID) {
            showDashboardMessage(
                "You are not authorized to publish books.",
                true
            );
            return;
        }

        const title = bookTitle?.value.trim() || "";
        const author = bookAuthor?.value.trim() || "";
        const category = bookCategory?.value.trim() || "";
        const description = bookDescription?.value.trim() || "";
        const imageInput = bookCover?.value.trim() || "";
        const content = bookContent?.value.trim() || "";

        if (!title || !author || !category || !description || !content) {
            showDashboardMessage(
                "Please complete all required book fields.",
                true
            );
            return;
        }

        /*
          IMAGE OPTIONS:

          1. Online image URL
          2. Local website image path
          3. Default image when left empty
        */

        let coverUrl = DEFAULT_BOOK_COVER;

        if (imageInput) {
            coverUrl = imageInput;
        }

        isPublishingBook = true;

        if (publishBookButton) {
            publishBookButton.disabled = true;
            publishBookButton.textContent = "Publishing...";
        }

        showDashboardMessage("Publishing your book...");

        try {

            const bookData = {
                title,
                author,
                category,
                description,
                coverUrl,
                content,
                status: "published",
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };

            const bookRef = await addDoc(
                collection(db, "christianBooks"),
                bookData
            );

            console.log(
                "Book successfully published:",
                bookRef.id
            );

            showDashboardMessage(
                "Your book has been published successfully!"
            );

            literatureForm.reset();

            if (bookCoverPreview) {
                bookCoverPreview.src = DEFAULT_BOOK_COVER;
            }

            await loadPublishedBooks();

        } catch (error) {

            console.error("BOOK PUBLISHING ERROR:", error);
            console.error("Error code:", error.code);
            console.error("Error message:", error.message);

            let message = "Publishing failed. " + error.message;

            if (error.code === "permission-denied") {
                message =
                    "Permission denied. Check your Firestore security rules and administrator UID.";

            } else if (error.code === "unauthenticated") {
                message =
                    "Your admin session has expired. Please sign in again.";

            } else if (error.code === "unavailable") {
                message =
                    "Firebase is unavailable. Check your internet connection.";

            } else if (error.code === "invalid-argument") {
                message =
                    "Invalid book information. Check the form fields.";
            }

            showDashboardMessage(message, true);

        } finally {

            isPublishingBook = false;

            if (publishBookButton) {
                publishBookButton.disabled = false;
                publishBookButton.textContent = "Publish Book";
            }
        }
    });

} else {
    console.error(
        "Literature form not found. Check id='literatureForm' in admin.html."
    );
}


/* =========================================
   18. ADMIN DASHBOARD READY
========================================= */

console.log("Songs of Zion Admin JavaScript loaded.");
