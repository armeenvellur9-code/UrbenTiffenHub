(function(){
    const AUTH_KEY = "uthLoggedIn";
    const USER_KEY = "uthCurrentUser";
    const publicPages = ["uth.html","login.html","register.html","forgotpwd.html"];
    const redirectPages = ["uth.html","login.html","register.html"];

    function getCurrentPage(){
        const path = window.location.pathname.split("/");
        return (path[path.length-1] || "").toLowerCase();
    }

    function isLoggedIn(){ return sessionStorage.getItem(AUTH_KEY) === "true"; }

    function login(userName){
        sessionStorage.setItem(AUTH_KEY,"true");
        if(userName) sessionStorage.setItem(USER_KEY,userName);
    }

    function logout(){
        sessionStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem(USER_KEY);
        sessionStorage.removeItem("role");
        window.location.replace("welcome.html");
    }

    function requireAuth(){
        if(!isLoggedIn()) window.location.replace("Login.html");
    }

    function redirectIfAuthenticated(){
        if(isLoggedIn()){
            let role = sessionStorage.getItem("role");
            if(role === "homechef") window.location.replace("homechef.html");
            else if(role === "customer") window.location.replace("hotels.html");
            else if(role === "admin") window.location.replace("admin.html");
            else window.location.replace("uth.html");
        }
    }

    function bindLogoutLinks(){
        document.querySelectorAll(".logout-link").forEach(link=>{
            link.addEventListener("click", e=>{ e.preventDefault(); logout(); });
        });
    }

    function getStoredProfilePhoto(){
        const customerId = localStorage.getItem("currentCustomerId");
        const keys = [];

        if(customerId) keys.push("uthProfileData:" + customerId);
        keys.push("uthProfileDataLegacy", "uthProfileData");

        for(const key of keys){
            try {
                const raw = localStorage.getItem(key);
                if(!raw) continue;
                const parsed = JSON.parse(raw);
                if(parsed && parsed.photo) return String(parsed.photo);
            } catch (error) {
                // Ignore malformed data and continue to next key.
            }
        }

        return "";
    }

    function bindProfileIcons(){
        const iconLinks = document.querySelectorAll(".profile-icon-link");
        if(!iconLinks.length) return;

        const profilePhoto = getStoredProfilePhoto();

        iconLinks.forEach(link => {
            const svg = link.querySelector("svg");
            const existingAvatar = link.querySelector("img.profile-icon-avatar");

            if(profilePhoto){
                const avatar = existingAvatar || document.createElement("img");
                avatar.className = "profile-icon-avatar";
                avatar.alt = "Profile";
                avatar.src = profilePhoto;
                avatar.style.width = "100%";
                avatar.style.height = "100%";
                avatar.style.objectFit = "cover";
                avatar.style.borderRadius = "999px";
                if(!existingAvatar) link.appendChild(avatar);
                if(svg) svg.style.display = "none";
            } else {
                if(existingAvatar) existingAvatar.remove();
                if(svg) svg.style.display = "";
            }
        });
    }

    window.uthAuth = {isLoggedIn,login,logout,requireAuth,redirectIfAuthenticated};

    document.addEventListener("DOMContentLoaded", ()=>{
        const currentPage = getCurrentPage();
        bindLogoutLinks();
        bindProfileIcons();
        if(redirectPages.includes(currentPage)){
            redirectIfAuthenticated();
            return;
        }
        if(!publicPages.includes(currentPage)) requireAuth();
    });
})();