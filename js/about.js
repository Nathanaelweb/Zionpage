
/* SONGS OF ZION PRINTING PRESS
   ABOUT PAGE INTERACTIONS */

   document.addEventListener("DOMContentLoaded", () => {
    const sections = document.querySelectorAll(
        ".about-story, .about-values, .about-services, " +
        ".about-commitment, .about-team"
    );

    if (!("IntersectionObserver" in window)) {
        return;
    }

    const observer = new IntersectionObserver(
        (entries, currentObserver) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("about-visible");
                    currentObserver.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12
        }
    );

    sections.forEach((section) => {
        section.classList.add("about-reveal");
        observer.observe(section);
    });
});
