document.addEventListener("DOMContentLoaded", function () {
    const revealItems = document.querySelectorAll(".reveal, .feature-card, .usp-card");

    const observer = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.18
        }
    );

    revealItems.forEach(function (item, index) {
        if (!item.classList.contains("reveal")) {
            item.classList.add("reveal");
            item.style.transitionDelay = `${Math.min(index * 60, 240)}ms`;
        }

        observer.observe(item);
    });

    const ecoHero = document.getElementById("ecohero");
    if (ecoHero) {
        const updateParallax = function () {
            const rect = ecoHero.getBoundingClientRect();
            const viewportHeight = window.innerHeight;

            if (rect.bottom > 0 && rect.top < viewportHeight) {
                const progress = (viewportHeight - rect.top) * 0.12;
                ecoHero.style.backgroundPosition = `center ${Math.max(0, progress)}px`;
            }
        };

        window.addEventListener("scroll", updateParallax, { passive: true });
        updateParallax();
    }
});

function searchKitchen(event) {
    if (event) {
        event.preventDefault();
    }

    const searchInput = document.getElementById("searchInput");
    const query = searchInput ? searchInput.value.trim() : "";

    if (query) {
        window.location.href = `tiffinservices.html?search=${encodeURIComponent(query)}`;
        return;
    }

    window.location.href = "tiffinservices.html";
}