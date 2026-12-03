import {
    db,
    collection,
    getDocs,
    query,
    where
} from "./firebase.js";

const advertBox = document.getElementById("floatingAdvert");
const closeButton = document.getElementById("closeFloatingAdvert");

const advertImage = document.getElementById("floatingAdvertImage");
const advertTitle = document.getElementById("floatingAdvertTitle");
const advertDescription = document.getElementById("floatingAdvertDescription");
const advertCompany = document.getElementById("floatingAdvertCompany");
const advertLink = document.getElementById("floatingAdvertLink");
const advertMore = document.getElementById("floatingAdvertMore");

let adverts = [];
let currentIndex = 0;
let rotationTimer;

// Do not show again after the visitor closes it in this tab.
const dismissed = sessionStorage.getItem("zionFloatingAdvertClosed");

function safeLink(url) {
    try {
        const parsed = new URL(url);

        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
            return parsed.href;
        }
    } catch (error) {
        // Invalid URL
    }

    return "advert.html";
}

function displayAdvert(index) {
    if (!adverts.length) return;

    const advert = adverts[index];

    advertTitle.textContent = advert.title || "Featured Business";
    advertDescription.textContent = advert.description || "";
    advertCompany.textContent = advert.company || "";

    advertImage.src = advert.imageUrl || "images/default-book.png";
    advertImage.onerror = () => {
        advertImage.src = "images/default-book.png";
    };

    const link = safeLink(advert.link);

    advertLink.href = link;
    advertMore.href = link;

    advertBox.hidden = false;
}

async function loadFloatingAdverts() {
    if (dismissed) return;

    try {
        const advertsQuery = query(
            collection(db, "advertisements"),
            where("status", "==", "approved"),
            where("paymentStatus", "==", "confirmed"),
            where("featured", "==", true)
        );

        const snapshot = await getDocs(advertsQuery);

        const now = Date.now();

        adverts = snapshot.docs
            .map(document => ({
                id: document.id,
                ...document.data()
            }))
            .filter(advert => {
                if (!advert.endAt) return true;

                return advert.endAt.toDate().getTime() > now;
            });

        if (!adverts.length) return;

        displayAdvert(currentIndex);

        // Automatically rotate advertisements every 7 seconds.
        if (adverts.length > 1) {
            rotationTimer = setInterval(() => {
                currentIndex = (currentIndex + 1) % adverts.length;
                displayAdvert(currentIndex);
            }, 7000);
        }

    } catch (error) {
        console.error("Unable to load floating advertisements:", error);
    }
}

// Close advertisement when visitor clicks X.
closeButton.addEventListener("click", () => {
    advertBox.hidden = true;

    sessionStorage.setItem("zionFloatingAdvertClosed", "true");

    if (rotationTimer) {
        clearInterval(rotationTimer);
    }
});

loadFloatingAdverts();