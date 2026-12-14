function searchKitchen(event){
    if (event) {
        event.preventDefault();
    }

    let input = document.getElementById("searchInput").value.trim().toLowerCase();
    let cards = document.querySelectorAll(".card");
    let noResult = document.getElementById("noResult");

    // 🟢 If input is empty → show all cards & hide message
    if(input === ""){
        cards.forEach(function(card){
            card.style.display = "block";
        });
        noResult.style.display = "none";
        return;   // stop function here
    }

    let visibleCount = 0;

    cards.forEach(function(card){
        let title = card.querySelector("h3").textContent.toLowerCase();

        if(title.includes(input)){
            card.style.display = "block";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    if(visibleCount === 0){
        noResult.style.display = "block";
    } else {
        noResult.style.display = "none";
    }
}

function openMenu(kitchenId) {
    window.location.href = `tiffinservices.html?kitchen=${kitchenId}`;
}

function openTiffinServices() {
    window.location.href = "tiffinservices.html";
}