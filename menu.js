// URL se kitchen name lena
const params = new URLSearchParams(window.location.search);
const kitchen = params.get("kitchen");

const kitchenName = document.getElementById("kitchenName");
const menuImage = document.getElementById("menuImage");

// Har kitchen ka menu image yaha set karna
if (kitchen === "home") {
    kitchenName.innerText = "The Home Kitchen Menu";
    menuImage.src = "images/home-menu.jpg";
}
else if (kitchen === "mom") {
    kitchenName.innerText = "Mom's Magic Meals Menu";
    menuImage.src = "images/mom-menu.jpg";
}
else if (kitchen === "ghar") {
    kitchenName.innerText = "Ghar Ka Zaika Menu";
    menuImage.src = "images/ghar-menu.jpg";
}
else if (kitchen === "amma") {
    kitchenName.innerText = "Amma's Kitchen Menu";
    menuImage.src = "images/amma-menu.jpg";
}
else if (kitchen === "pure") {
    kitchenName.innerText = "Pure Eats Menu";
    menuImage.src = "images/pure-menu.jpg";
}
else {
    kitchenName.innerText = "Menu Not Found";
}

function goBack() {
    window.history.back();
}