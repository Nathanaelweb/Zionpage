
// ============================================================
// SONGS OF ZION PRINTING PRESS
// CHRISTIAN BOOKS PAGE - book.js
// ============================================================

import {
    db,
    collection,
    getDocs,
    getDoc,
    doc,
    query,
    where,
    addDoc,
    setDoc,
    deleteDoc,
    serverTimestamp
} from "./firebase.js";

// ============================================================
// CONFIGURATION
// ============================================================

const BOOKS_COLLECTION = "christianBooks";
const DEFAULT_BOOK_COVER = "images/default-book.png";

// ============================================================
// HTML ELEMENTS
// ============================================================

const booksGrid = document.getElementById("books-grid");
const booksSection = document.getElementById("booksSection");

const readerSection = document.getElementById("reader-section");
const readerCover = document.getElementById("readerCover");
const readerTitle = document.getElementById("readerTitle");
const readerAuthor = document.getElementById("readerAuthor");
const readerCategory = document.getElementById("readerCategory");
const readerDescription = document.getElementById("readerDescription");
const bookStory = document.getElementById("bookStory");

const likeBookBtn = document.getElementById("likeBookBtn");
const likeCount = document.getElementById("likeCount");

const shareBookBtn = document.getElementById("shareBookBtn");
const backBooksBtn = document.getElementById("backBooksBtn");

const commentForm = document.getElementById("commentForm");
const commentName = document.getElementById("commentName");
const commentText = document.getElementById("commentText");
const commentSubmit = document.getElementById("commentSubmit");
const commentMessage = document.getElementById("commentMessage");
const commentList = document.getElementById("commentList");

const bookSearch = document.getElementById("bookSearch");
const bookCategory = document.getElementById("categoryFilter");

const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

const currentYear = document.getElementById("currentYear");

// ============================================================
// PAGE STATE
// ============================================================

let allBooks = [];
let currentBookId = null;
let currentBook = null;
let currentLikeCount = 0;
let hasLikedCurrentBook = false;

// ============================================================
// VISITOR ID
// ============================================================

function getVisitorId() {
    let visitorId = localStorage.getItem("zionBookVisitorId");

    if (!visitorId) {
        visitorId =
            "visitor_" +
            Date.now() +
            "_" +
            Math.random().toString(36).substring(2, 12);

        localStorage.setItem("zionBookVisitorId", visitorId);
    }

    return visitorId;
}

const visitorId = getVisitorId();

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function showMessage(element, message, type = "info") {
    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}

function validImageUrl(value) {
    if (typeof value !== "string" || !value.trim()) {
        return false;
    }

    const imagePath = value.trim();

    if (/^(javascript|data):/i.test(imagePath)) {
        return false;
    }

    return true;
}

function getBookCover(book) {
    if (validImageUrl(book?.coverUrl)) {
        return book.coverUrl.trim();
    }

    return DEFAULT_BOOK_COVER;
}

function setImageWithFallback(imageElement, imagePath, altText) {
    if (!imageElement) return;

    imageElement.onerror = function () {
        this.onerror = null;
        this.src = DEFAULT_BOOK_COVER;
    };

    imageElement.src = imagePath || DEFAULT_BOOK_COVER;
    imageElement.alt = altText || "Book cover";
}

function getTimestamp(dateValue) {
    if (dateValue?.toDate) {
        return dateValue.toDate().getTime();
    }

    return 0;
}

// ============================================================
// SHOW BOOKS SECTION
// ============================================================

function showBooksSection() {
    if (readerSection) {
        readerSection.hidden = true;
        readerSection.style.display = "none";
    }

    if (booksSection) {
        booksSection.hidden = false;
        booksSection.style.display = "";
    }
}

// ============================================================
// SHOW READER SECTION
// ============================================================

function showReaderSection() {
    if (booksSection) {
        booksSection.hidden = true;
        booksSection.style.display = "none";
    }

    if (readerSection) {
        readerSection.hidden = false;
        readerSection.style.display = "block";
    }
}

// ============================================================
// LOAD BOOKS FROM FIRESTORE
// ============================================================

async function loadBooks() {
    if (!booksGrid) {
        console.error(
            "Books grid element not found. Check id='books-grid' in book.html."
        );
        return;
    }

    booksGrid.innerHTML = `
        <div class="books-loading">
            <p>Loading Christian books...</p>
        </div>
    `;

    try {
        console.log("Connecting to Firestore to load published books...");

        const booksQuery = query(
            collection(db, BOOKS_COLLECTION),
            where("status", "==", "published")
        );

        const snapshot = await getDocs(booksQuery);

        allBooks = snapshot.docs.map(bookDocument => ({
            id: bookDocument.id,
            ...bookDocument.data()
        }));

        allBooks.sort((a, b) => {
            return getTimestamp(b.createdAt) - getTimestamp(a.createdAt);
        });

        console.log("Published books loaded:", allBooks.length);

        populateCategories();
        displayBooks(allBooks);

        const urlParams = new URLSearchParams(window.location.search);
        const requestedBookId = urlParams.get("id");

        if (requestedBookId) {
            await openBook(requestedBookId, false);
        }

    } catch (error) {
        console.error("Error loading books from Firestore:", error);

        booksGrid.innerHTML = `
            <div class="books-error">
                <h3>Unable to Load Books</h3>
                <p>${escapeHTML(error.message || "Please try again later.")}</p>
                <button type="button" id="retryBooksBtn">
                    Try Again
                </button>
            </div>
        `;

        document.getElementById("retryBooksBtn")?.addEventListener(
            "click",
            loadBooks
        );
    }
}

// ============================================================
// POPULATE CATEGORY FILTER
// ============================================================

function populateCategories() {
    if (!bookCategory) return;

    const currentSelection = bookCategory.value || "all";

    const categories = [
        ...new Set(
            allBooks
                .map(book => book.category?.trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    bookCategory.innerHTML = `
        <option value="all">All Categories</option>
        ${categories.map(category => `
            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>
        `).join("")}
    `;

    const matchingCategory = categories.find(
        category =>
            category.toLowerCase() === currentSelection.toLowerCase()
    );

    bookCategory.value = matchingCategory || "all";
}

// ============================================================
// DISPLAY BOOKS
// ============================================================

function displayBooks(books) {
    if (!booksGrid) return;

    if (!books || books.length === 0) {
        booksGrid.innerHTML = `
            <div class="no-books">
                <h3>No Books Found</h3>
                <p>
                    No published books are currently available.
                    Please check again later.
                </p>
            </div>
        `;

        return;
    }

    booksGrid.innerHTML = books.map(book => {
        const title = escapeHTML(book.title || "Untitled Book");
        const author = escapeHTML(book.author || "Unknown Author");
        const category = escapeHTML(book.category || "Christian Book");

        const description = escapeHTML(
            book.description ||
            "Discover this inspiring Christian book."
        );

        const cover = escapeHTML(getBookCover(book));
        const bookId = escapeHTML(book.id);

        return `
            <article class="book-card" data-book-id="${bookId}">

               

                <div class="book-card-content">

                    <span class="book-category">
                        ${category}
                    </span>

                    <h3>${title}</h3>

                    <p class="book-author">
                        By ${author}
                    </p>

                    <p class="book-description">
                        ${description}
                    </p>

                    <button
                        type="button"
                        class="read-book-btn"
                        data-book-id="${bookId}"
                    >
                        Read Book
                    </button>

                </div>

            </article>
        `;
    }).join("");
}

// ============================================================
// READ BOOK BUTTON - EVENT DELEGATION
// ============================================================

if (booksGrid) {
    booksGrid.addEventListener("click", async event => {
        const button = event.target.closest(".read-book-btn");

        if (!button || !booksGrid.contains(button)) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const bookId = button.getAttribute("data-book-id");

        console.log("Read Book clicked. Book ID:", bookId);

        if (!bookId) {
            console.error("Read Book button has no book ID.");
            alert("Unable to identify this book. Please refresh the page.");
            return;
        }

        button.disabled = true;
        button.textContent = "Opening Book...";

        try {
            await openBook(bookId);
        } finally {
            button.disabled = false;
            button.textContent = "Read Book";
        }
    });
}

// ============================================================
// SEARCH AND CATEGORY FILTERING
// ============================================================

if (bookSearch) {
    bookSearch.addEventListener("input", filterBooks);
}

if (bookCategory) {
    bookCategory.addEventListener("change", filterBooks);
}

function filterBooks() {
    const searchTerm = bookSearch
        ? bookSearch.value.trim().toLowerCase()
        : "";

    const selectedCategory = bookCategory
        ? bookCategory.value.trim().toLowerCase()
        : "all";

    const filteredBooks = allBooks.filter(book => {
        const title = (book.title || "").toLowerCase();
        const author = (book.author || "").toLowerCase();
        const category = (book.category || "").toLowerCase();
        const description = (book.description || "").toLowerCase();

        const matchesSearch =
            title.includes(searchTerm) ||
            author.includes(searchTerm) ||
            category.includes(searchTerm) ||
            description.includes(searchTerm);

        const matchesCategory =
            selectedCategory === "all" ||
            !selectedCategory ||
            category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    displayBooks(filteredBooks);
}

// ============================================================
// OPEN A BOOK
// ============================================================

async function openBook(bookId, updateHistory = true) {
    if (!bookId) {
        console.error("No book ID supplied to openBook().");
        return;
    }

    try {
        console.log("Opening book:", bookId);

        const bookReference = doc(
            db,
            BOOKS_COLLECTION,
            bookId
        );

        const bookSnapshot = await getDoc(bookReference);

        if (!bookSnapshot.exists()) {
            alert("This book could not be found.");
            return;
        }

        const book = {
            id: bookSnapshot.id,
            ...bookSnapshot.data()
        };

        if (book.status !== "published") {
            alert("This book is not currently available.");
            return;
        }

        currentBookId = bookId;
        currentBook = book;

        // Populate book details.
        if (readerTitle) {
            readerTitle.textContent = book.title || "Untitled Book";
        }

        if (readerAuthor) {
            readerAuthor.textContent =
                "By " + (book.author || "Unknown Author");
        }

        if (readerCategory) {
            readerCategory.textContent =
                book.category || "Christian Book";
        }

        if (readerDescription) {
            readerDescription.textContent = book.description || "";
        }

        

        if (readerCover) {
            readerCover.hidden = false;
        }

        // Display book content.
        if (bookStory) {
            bookStory.textContent =
                book.content ||
                "The content of this book is not available yet.";
        }

        // Show the reader and hide the book list.
        showReaderSection();

        // Update the browser URL.
        if (updateHistory) {
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.set("id", bookId);

            window.history.pushState({}, "", newUrl);
        }

        // Reset the comments and likes before loading.
        currentLikeCount = 0;
        hasLikedCurrentBook = false;
        updateLikeDisplay();

        // Load likes and comments.
        await Promise.all([
            loadLikes(bookId),
            loadComments(bookId)
        ]);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        console.log("Book opened successfully:", bookId);

    } catch (error) {
        console.error("Error opening book:", error);

        alert(
            "Unable to open this book. Please check your internet connection and try again."
        );
    }
}

// ============================================================
// BACK TO BOOK LIST
// ============================================================

if (backBooksBtn) {
    backBooksBtn.addEventListener("click", event => {
        event.preventDefault();
        backToBooks();
    });
}

function backToBooks(updateHistory = true) {
    currentBookId = null;
    currentBook = null;
    currentLikeCount = 0;
    hasLikedCurrentBook = false;

    showBooksSection();

    if (updateHistory) {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("id");

        window.history.pushState({}, "", newUrl);
    }

    updateLikeDisplay();

    if (commentList) {
        commentList.innerHTML = "";
    }

    if (commentMessage) {
        commentMessage.textContent = "";
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// ============================================================
// LOAD BOOK LIKES
// ============================================================

async function loadLikes(bookId) {
    if (!bookId) return;

    try {
        const likesReference = collection(
            db,
            BOOKS_COLLECTION,
            bookId,
            "likes"
        );

        const likesSnapshot = await getDocs(likesReference);

        if (currentBookId !== bookId) return;

        currentLikeCount = likesSnapshot.size;

        hasLikedCurrentBook = likesSnapshot.docs.some(
            likeDocument => likeDocument.id === visitorId
        );

        updateLikeDisplay();

    } catch (error) {
        console.error("Error loading likes:", error);

        if (currentBookId !== bookId) return;

        currentLikeCount = 0;
        hasLikedCurrentBook = false;

        updateLikeDisplay();
    }
}

// ============================================================
// UPDATE LIKE DISPLAY
// ============================================================

function updateLikeDisplay() {
    if (likeCount) {
        likeCount.textContent = currentLikeCount;
    }

    if (likeBookBtn) {
        likeBookBtn.classList.toggle(
            "liked",
            hasLikedCurrentBook
        );

        likeBookBtn.setAttribute(
            "aria-pressed",
            String(hasLikedCurrentBook)
        );

        const buttonText = likeBookBtn.querySelector(".like-text");

        if (buttonText) {
            buttonText.textContent = hasLikedCurrentBook
                ? "Liked"
                : "Like";
        }
    }
}

// ============================================================
// LIKE AND UNLIKE BOOK
// ============================================================

if (likeBookBtn) {
    likeBookBtn.addEventListener("click", event => {
        event.preventDefault();
        toggleLike();
    });
}

async function toggleLike() {
    if (!currentBookId) {
        alert("Please open a book first.");
        return;
    }

    const bookId = currentBookId;

    try {
        const likeReference = doc(
            db,
            BOOKS_COLLECTION,
            bookId,
            "likes",
            visitorId
        );

        if (hasLikedCurrentBook) {
            await deleteDoc(likeReference);

            if (currentBookId !== bookId) return;

            hasLikedCurrentBook = false;
            currentLikeCount = Math.max(0, currentLikeCount - 1);

        } else {
            await setDoc(likeReference, {
                visitorId,
                createdAt: serverTimestamp()
            });

            if (currentBookId !== bookId) return;

            hasLikedCurrentBook = true;
            currentLikeCount++;
        }

        updateLikeDisplay();

    } catch (error) {
        console.error("Error updating like:", error);
        alert("Unable to update your like. Please try again.");
    }
}

// ============================================================
// LOAD BOOK COMMENTS
// ============================================================

async function loadComments(bookId) {
    if (!bookId || !commentList) return;

    commentList.innerHTML = `
        <p class="comments-loading">Loading comments...</p>
    `;

    try {
        const commentsReference = collection(
            db,
            BOOKS_COLLECTION,
            bookId,
            "comments"
        );

        const commentsSnapshot = await getDocs(commentsReference);

        const comments = commentsSnapshot.docs.map(commentDocument => ({
            id: commentDocument.id,
            ...commentDocument.data()
        }));

        comments.sort((a, b) => {
            return getTimestamp(b.createdAt) - getTimestamp(a.createdAt);
        });

        if (currentBookId !== bookId) return;

        displayComments(comments);

    } catch (error) {
        console.error("Error loading comments:", error);

        if (currentBookId !== bookId) return;

        commentList.innerHTML = `
            <p>Unable to load comments.</p>
        `;
    }
}

// ============================================================
// DISPLAY COMMENTS
// ============================================================

function displayComments(comments) {
    if (!commentList) return;

    if (!comments.length) {
        commentList.innerHTML = `
            <p class="no-comments">
                No comments yet. Be the first to share your thoughts.
            </p>
        `;

        return;
    }

    commentList.innerHTML = comments.map(comment => {
        const name = escapeHTML(comment.name || "Reader");
        const message = escapeHTML(comment.text || "");

        const dateText = comment.createdAt?.toDate
            ? comment.createdAt.toDate().toLocaleDateString()
            : "";

        return `
            <div class="comment-item">

                <div class="comment-header">
                    <strong>${name}</strong>
                    <span>${escapeHTML(dateText)}</span>
                </div>

                <p>${message}</p>

            </div>
        `;
    }).join("");
}

// ============================================================
// SUBMIT A COMMENT
// ============================================================

if (commentForm) {
    commentForm.addEventListener("submit", submitComment);
}

async function submitComment(event) {
    event.preventDefault();

    if (!currentBookId) {
        showMessage(
            commentMessage,
            "Please open a book before commenting.",
            "error"
        );

        return;
    }

    const bookId = currentBookId;
    const name = commentName?.value.trim() || "";
    const text = commentText?.value.trim() || "";

    if (!name || !text) {
        showMessage(
            commentMessage,
            "Please enter your name and comment.",
            "error"
        );

        return;
    }

    if (text.length > 1000) {
        showMessage(
            commentMessage,
            "Your comment is too long. Please keep it under 1000 characters.",
            "error"
        );

        return;
    }

    try {
        if (commentSubmit) {
            commentSubmit.disabled = true;
            commentSubmit.textContent = "Submitting...";
        }

        const commentsReference = collection(
            db,
            BOOKS_COLLECTION,
            bookId,
            "comments"
        );

        await addDoc(commentsReference, {
            name,
            text,
            visitorId,
            createdAt: serverTimestamp()
        });

        if (currentBookId !== bookId) return;

        commentForm.reset();

        showMessage(
            commentMessage,
            "Your comment has been submitted successfully.",
            "success"
        );

        await loadComments(bookId);

    } catch (error) {
        console.error("Error submitting comment:", error);

        showMessage(
            commentMessage,
            "Unable to submit your comment. Please try again.",
            "error"
        );

    } finally {
        if (commentSubmit) {
            commentSubmit.disabled = false;
            commentSubmit.textContent = "Submit Comment";
        }
    }
}

// ============================================================
// SHARE BOOK
// ============================================================

if (shareBookBtn) {
    shareBookBtn.addEventListener("click", event => {
        event.preventDefault();
        shareBook();
    });
}

async function shareBook() {
    if (!currentBookId || !currentBook) {
        alert("Please open a book first.");
        return;
    }

    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set("id", currentBookId);

    const shareData = {
        title: currentBook.title || "Christian Book",

        text: currentBook.description ||
            "Read this Christian book from Songs of Zion Printing Press.",

        url: shareUrl.toString()
    };

    try {
        if (navigator.share) {
            await navigator.share(shareData);

        } else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareData.url);

            alert("Book link copied. You can now share it.");

        } else {
            window.prompt("Copy this book link:", shareData.url);
        }

    } catch (error) {
        if (error.name !== "AbortError") {
            console.error("Error sharing book:", error);
            alert("Unable to share this book right now.");
        }
    }
}

// ============================================================
// MOBILE NAVIGATION
// ============================================================

if (menuToggle && navigation) {

    menuToggle.addEventListener("click", () => {

        // Toggle the menu using the CSS class "open"
        navigation.classList.toggle("open");

        const isExpanded = navigation.classList.contains("open");

        menuToggle.setAttribute(
            "aria-expanded",
            String(isExpanded)
        );

        // Change the hamburger icon
        menuToggle.textContent = isExpanded ? "✕" : "☰";

    });

    // Close menu after clicking a navigation link
    navigation.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            navigation.classList.remove("open");

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

            menuToggle.textContent = "☰";

        });

    });

}

// ============================================================
// CURRENT YEAR
// ============================================================

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// ============================================================
// HANDLE BROWSER BACK AND FORWARD BUTTONS
// ============================================================

window.addEventListener("popstate", async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get("id");

    if (bookId) {
        await openBook(bookId, false);
    } else {
        backToBooks(false);
    }
});

// ============================================================
// START THE BOOKS PAGE
// ============================================================

console.log("Songs of Zion Christian Books JavaScript loaded.");

loadBooks();
