(function () {
    // LocalStorage keys for profile modules.
    var STORAGE_PROFILE = "uthProfileData";
    var STORAGE_ADDRESSES = "uthProfileAddresses";
    var STORAGE_PLAN = "uthProfilePlan";
    var STORAGE_PROFILE_OLD = "uthProfileDataLegacy";
    var STORAGE_ADDRESSES_OLD = "uthProfileAddressesLegacy";
    var STORAGE_PLAN_OLD = "uthProfilePlanLegacy";

    // In-memory app state used by all sections.
    var state = {
        profile: {
            fullName: "",
            email: "",
            phone: "",
            photo: ""
        },
        addresses: [],
        plan: {
            type: "Monthly",
            mealType: "Veg",
            startDate: "",
            endDate: "",
            status: "Active"
        }
    };

    var ui = {
        messageBar: document.getElementById("messageBar"),
        loader: document.getElementById("loader"),
        currentUserSummary: document.getElementById("currentUserSummary"),

        navButtons: Array.prototype.slice.call(document.querySelectorAll(".nav-btn")),
        panels: Array.prototype.slice.call(document.querySelectorAll(".panel")),

        profileForm: document.getElementById("profileForm"),
        fullName: document.getElementById("fullName"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        profilePreview: document.getElementById("profilePreview"),
        profilePhotoInput: document.getElementById("profilePhotoInput"),

        addressList: document.getElementById("addressList"),
        addressSection: document.getElementById("addressSection"),
        addressForm: document.getElementById("addressForm"),
        addressId: document.getElementById("addressId"),
        house: document.getElementById("house"),
        street: document.getElementById("street"),
        city: document.getElementById("city"),
        stateField: document.getElementById("state"),
        pincode: document.getElementById("pincode"),
        isDefault: document.getElementById("isDefault"),
        openAddressSectionBtn: document.getElementById("openAddressSectionBtn"),

        openPasswordModalBtn: document.getElementById("openPasswordModalBtn"),
        passwordModal: document.getElementById("passwordModal"),
        closePasswordModalBtn: document.getElementById("closePasswordModalBtn"),
        passwordForm: document.getElementById("passwordForm"),
        currentPassword: document.getElementById("currentPassword"),
        newPassword: document.getElementById("newPassword"),
        confirmPassword: document.getElementById("confirmPassword"),

        planCard: document.getElementById("planCard"),
        planModal: document.getElementById("planModal"),
        closePlanModalBtn: document.getElementById("closePlanModalBtn"),
        planForm: document.getElementById("planForm"),
        planType: document.getElementById("planType"),
        mealType: document.getElementById("mealType"),
        startDate: document.getElementById("startDate"),
        endDate: document.getElementById("endDate")
    };

    function getCurrentCustomer() {
        var customerId = localStorage.getItem("currentCustomerId");
        if (!customerId) {
            return null;
        }

        try {
            var customers = JSON.parse(localStorage.getItem("uthCustomers")) || [];
            return customers.find(function (c) {
                return String(c.id) === String(customerId);
            }) || null;
        } catch (error) {
            return null;
        }
    }

    function getScopedStorageKey(prefix) {
        var customer = getCurrentCustomer();
        return prefix + ":" + (customer ? customer.id : "guest");
    }

    function readStoredValue(scopedPrefix, fallbackKey) {
        var scopedKey = getScopedStorageKey(scopedPrefix);
        var value = localStorage.getItem(scopedKey);
        if (value !== null) {
            return value;
        }

        value = localStorage.getItem(fallbackKey);
        if (value !== null) {
            localStorage.setItem(scopedKey, value);
        }
        return value;
    }

    function showLoader(show) {
        if (!ui.loader) return;
        ui.loader.classList.toggle("hidden", !show);
    }

    function showMessage(type, text) {
        if (!ui.messageBar) return;
        ui.messageBar.className = "message show " + (type === "error" ? "error" : "success");
        ui.messageBar.textContent = text;
        setTimeout(function () {
            ui.messageBar.className = "message";
            ui.messageBar.textContent = "";
        }, 2400);
    }

    function withLoading(action, successText, errorText) {
        showLoader(true);
        setTimeout(function () {
            try {
                action();
                showLoader(false);
                if (successText) showMessage("success", successText);
            } catch (error) {
                showLoader(false);
                showMessage("error", errorText || "Something went wrong.");
            }
        }, 450);
    }

    function loadState() {
        // Load saved profile data, then hydrate from logged-in customer if needed.
        try {
            var profileStored = JSON.parse(readStoredValue(STORAGE_PROFILE, STORAGE_PROFILE_OLD));
            var addressesStored = JSON.parse(readStoredValue(STORAGE_ADDRESSES, STORAGE_ADDRESSES_OLD));
            var planStored = JSON.parse(readStoredValue(STORAGE_PLAN, STORAGE_PLAN_OLD));

            if (profileStored) state.profile = Object.assign(state.profile, profileStored);
            if (Array.isArray(addressesStored)) state.addresses = addressesStored;
            if (planStored) state.plan = Object.assign(state.plan, planStored);
        } catch (error) {
            // Ignore malformed storage.
        }

        hydrateFromCustomerRecord();

        if (!state.plan.startDate || !state.plan.endDate) {
            var today = new Date();
            var end = new Date(today);
            end.setDate(end.getDate() + 30);
            state.plan.startDate = formatDateInput(today);
            state.plan.endDate = formatDateInput(end);
        }
    }

    function persistState() {
        // Persist all three sections together for a consistent dashboard state.
        localStorage.setItem(getScopedStorageKey(STORAGE_PROFILE), JSON.stringify(state.profile));
        localStorage.setItem(getScopedStorageKey(STORAGE_ADDRESSES), JSON.stringify(state.addresses));
        localStorage.setItem(getScopedStorageKey(STORAGE_PLAN), JSON.stringify(state.plan));
    }

    function hydrateFromCustomerRecord() {
        var customer = getCurrentCustomer();
        if (!customer) {
            return;
        }

        state.profile.fullName = state.profile.fullName || customer.name || "";
        state.profile.email = state.profile.email || customer.email || "";
        state.profile.phone = state.profile.phone || customer.phone || "";

        if (customer.address) {
            var customerAddress = {
                house: customer.address.house || "",
                street: customer.address.area || "",
                city: customer.address.city || customer.address.district || "",
                state: customer.address.state || "",
                pincode: customer.address.pincode || ""
            };

            var existingIndex = state.addresses.findIndex(function (addr) {
                return String(addr.house || "").trim() === String(customerAddress.house).trim()
                    && String(addr.street || "").trim() === String(customerAddress.street).trim()
                    && String(addr.state || "").trim() === String(customerAddress.state).trim()
                    && String(addr.pincode || "").trim() === String(customerAddress.pincode).trim();
            });

            if (existingIndex === -1) {
                state.addresses.forEach(function (addr) { addr.isDefault = false; });
                state.addresses.unshift({
                    id: "ADDR-" + Date.now(),
                    house: customerAddress.house,
                    street: customerAddress.street,
                    city: customerAddress.city,
                    state: customerAddress.state,
                    pincode: customerAddress.pincode,
                    isDefault: true
                });
            }
        }

        if (!state.addresses.length) {
            return;
        }

        if (!state.addresses.some(function (addr) { return !!addr.isDefault; })) {
            state.addresses[0].isDefault = true;
        }
    }

    function formatDateInput(date) {
        var year = date.getFullYear();
        var month = String(date.getMonth() + 1).padStart(2, "0");
        var day = String(date.getDate()).padStart(2, "0");
        return year + "-" + month + "-" + day;
    }

    function formatDateDisplay(input) {
        if (!input) return "-";
        var date = new Date(input + "T00:00:00");
        if (Number.isNaN(date.getTime())) return "-";
        return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    }

    function renderProfile() {
        ui.fullName.value = state.profile.fullName || "";
        ui.email.value = state.profile.email || "";
        ui.phone.value = state.profile.phone || "";

        if (state.profile.photo) {
            ui.profilePreview.src = state.profile.photo;
        }

        renderCurrentUserSummary();
    }

    function renderCurrentUserSummary() {
        if (!ui.currentUserSummary) {
            return;
        }

        var defaultAddress = state.addresses.find(function (addr) { return addr.isDefault; });
        ui.currentUserSummary.innerHTML = ''
            + '<div class="user-summary-avatar-wrap">'
            + '<img class="user-summary-avatar" src="' + escapeHtml(state.profile.photo || "images/customer.jpeg") + '" alt="Current user profile photo">'
            + '</div>'
            + '<div class="user-summary-meta">'
            + '<h3>Signed-in User</h3>'
            + '<p><strong>Name:</strong> ' + escapeHtml(state.profile.fullName || "Customer") + '</p>'
            + '<p><strong>Email:</strong> ' + escapeHtml(state.profile.email || "-") + '</p>'
            + '<p><strong>Phone:</strong> ' + escapeHtml(state.profile.phone || "-") + '</p>'
            + '<p><strong>Default Address:</strong> ' + escapeHtml(defaultAddress ? (defaultAddress.house + ", " + defaultAddress.street + ", " + defaultAddress.city + ", " + defaultAddress.state + " - " + defaultAddress.pincode) : "No default address saved") + '</p>'
            + '</div>';
    }

    function renderAddresses() {
        if (!state.addresses.length) {
            ui.addressList.innerHTML = '<div class="card empty-state">No addresses yet. Add your first delivery address.</div>';
            return;
        }

        ui.addressList.innerHTML = state.addresses.map(function (address) {
            return ''
                + '<article class="card address-card" data-id="' + escapeHtml(address.id) + '">'
                + '<div class="row-between">'
                + '<h3>' + escapeHtml(address.house) + '</h3>'
                + (address.isDefault ? '<span class="badge default">Default</span>' : '')
                + '</div>'
                + '<p>' + escapeHtml(address.street) + '</p>'
                + '<p>' + escapeHtml(address.city) + ', ' + escapeHtml(address.state) + ' - ' + escapeHtml(address.pincode) + '</p>'
                + '<div class="address-actions">'
                + '<button class="secondary" type="button" data-action="edit">Edit</button>'
                + '<button class="ghost" type="button" data-action="default">Set Default</button>'
                + '<button class="danger" type="button" data-action="delete">Delete</button>'
                + '</div>'
                + '</article>';
        }).join("");
    }

    function renderPlan() {
        var isActive = state.plan.status === "Active";
        ui.planCard.className = "card plan-card" + (isActive ? " active-highlight" : "");
        ui.planCard.innerHTML = ''
            + '<div class="row-between">'
            + '<h3>Current Plan</h3>'
            + '<span class="badge ' + (isActive ? 'active' : 'paused') + '">' + escapeHtml(state.plan.status) + '</span>'
            + '</div>'
            + '<div class="plan-info">'
            + '<p><strong>Subscription:</strong> ' + escapeHtml(state.plan.type) + '</p>'
            + '<p><strong>Meal Type:</strong> ' + escapeHtml(state.plan.mealType) + '</p>'
            + '<p><strong>Start Date:</strong> ' + escapeHtml(formatDateDisplay(state.plan.startDate)) + '</p>'
            + '<p><strong>End Date:</strong> ' + escapeHtml(formatDateDisplay(state.plan.endDate)) + '</p>'
            + '</div>'
            + '<div class="plan-actions">'
            + '<button id="upgradePlanBtn" class="primary" type="button">Upgrade Plan</button>'
            + '<button id="pausePlanBtn" class="secondary" type="button">Pause Plan</button>'
            + '<button id="resumePlanBtn" class="ghost" type="button">Resume Plan</button>'
            + '</div>';

        var pauseBtn = document.getElementById("pausePlanBtn");
        var resumeBtn = document.getElementById("resumePlanBtn");

        if (pauseBtn) pauseBtn.disabled = !isActive;
        if (resumeBtn) resumeBtn.disabled = isActive;
    }

    function renderAll() {
        renderProfile();
        renderAddresses();
        renderPlan();
    }

    function openModal(modal) {
        if (!modal) return;
        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
    }

    function validateProfileForm() {
        if (!ui.fullName.value.trim() || ui.fullName.value.trim().length < 2) {
            return "Enter a valid full name.";
        }

        var emailValue = ui.email.value.trim();
        if (!emailValue || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
            return "Enter a valid email address.";
        }

        var phoneValue = ui.phone.value.trim();
        if (!/^\d{10}$/.test(phoneValue)) {
            return "Enter a valid 10-digit phone number.";
        }

        return "";
    }

    function saveProfile() {
        var validation = validateProfileForm();
        if (validation) {
            showMessage("error", validation);
            return;
        }

        withLoading(function () {
            state.profile.fullName = ui.fullName.value.trim();
            state.profile.email = ui.email.value.trim().toLowerCase();
            state.profile.phone = ui.phone.value.trim();
            persistState();
            syncCustomerRecord();
        }, "Profile updated successfully.");
    }

    function syncCustomerRecord() {
        // Keep central customer collection in sync with profile/default address changes.
        var customer = getCurrentCustomer();
        if (!customer || typeof updateInCollection !== "function") {
            return;
        }

        var defaultAddress = state.addresses.find(function (addr) { return addr.isDefault; });

        updateInCollection("uthCustomers", customer.id, {
            name: state.profile.fullName,
            email: state.profile.email,
            phone: state.profile.phone,
            address: defaultAddress ? {
                house: defaultAddress.house,
                area: defaultAddress.street,
                city: defaultAddress.city,
                district: defaultAddress.city,
                state: defaultAddress.state,
                pincode: defaultAddress.pincode
            } : customer.address
        });

        localStorage.setItem("currentCustomerName", state.profile.fullName);
        localStorage.setItem("currentCustomerEmail", state.profile.email);
    }

    function handlePhotoUpload(event) {
        var file = event.target.files && event.target.files[0];
        if (!file) return;

        if (!/^image\//.test(file.type)) {
            showMessage("error", "Please choose a valid image file.");
            return;
        }

        var reader = new FileReader();
        reader.onload = function (loadEvent) {
            state.profile.photo = loadEvent.target.result;
            ui.profilePreview.src = state.profile.photo;
            persistState();
            showMessage("success", "Profile photo updated.");
        };
        reader.readAsDataURL(file);
    }

    function resetAddressForm() {
        ui.addressForm.reset();
        ui.addressId.value = "";
        ui.isDefault.checked = state.addresses.length === 0;
    }

    function openAddressModalForEdit(addressId) {
        var address = state.addresses.find(function (item) { return String(item.id) === String(addressId); });
        if (!address) return;

        ui.addressId.value = address.id;
        ui.house.value = address.house;
        ui.street.value = address.street;
        ui.city.value = address.city;
        ui.stateField.value = address.state;
        ui.pincode.value = address.pincode;
        ui.isDefault.checked = !!address.isDefault;
        window.scrollTo({ top: ui.addressForm.getBoundingClientRect().top + window.scrollY - 90, behavior: "smooth" });
    }

    function saveAddress() {
        var payload = {
            id: ui.addressId.value || ("ADDR-" + Date.now()),
            house: ui.house.value.trim(),
            street: ui.street.value.trim(),
            city: ui.city.value.trim(),
            state: ui.stateField.value.trim(),
            pincode: ui.pincode.value.trim(),
            isDefault: ui.isDefault.checked
        };

        if (!payload.house || !payload.street || !payload.city || !payload.state || !/^\d{6}$/.test(payload.pincode)) {
            showMessage("error", "Please fill all address fields with valid details.");
            return;
        }

        withLoading(function () {
            var existingIndex = state.addresses.findIndex(function (item) {
                return String(item.id) === String(payload.id);
            });

            if (payload.isDefault) {
                state.addresses.forEach(function (item) {
                    item.isDefault = false;
                });
            }

            if (existingIndex >= 0) {
                state.addresses[existingIndex] = payload;
            } else {
                if (!state.addresses.length) payload.isDefault = true;
                state.addresses.push(payload);
            }

            if (!state.addresses.some(function (item) { return item.isDefault; }) && state.addresses[0]) {
                state.addresses[0].isDefault = true;
            }

            persistState();
            syncCustomerRecord();
            renderAddresses();
            renderCurrentUserSummary();
            resetAddressForm();
        }, "Address saved successfully.");
    }

    function deleteAddress(addressId) {
        var shouldDelete = confirm("Delete this address?");
        if (!shouldDelete) return;

        withLoading(function () {
            state.addresses = state.addresses.filter(function (item) {
                return String(item.id) !== String(addressId);
            });

            if (!state.addresses.some(function (item) { return item.isDefault; }) && state.addresses[0]) {
                state.addresses[0].isDefault = true;
            }

            persistState();
            syncCustomerRecord();
            renderAddresses();
            renderCurrentUserSummary();
        }, "Address deleted.");
    }

    function setDefaultAddress(addressId) {
        withLoading(function () {
            state.addresses.forEach(function (item) {
                item.isDefault = String(item.id) === String(addressId);
            });
            persistState();
            syncCustomerRecord();
            renderAddresses();
            renderCurrentUserSummary();
        }, "Default address updated.");
    }

    function savePassword() {
        // Demo-level password change flow for UI behavior.
        // Connect this to backend authentication for production use.
        var oldPass = ui.currentPassword.value;
        var newPass = ui.newPassword.value;
        var confirmPass = ui.confirmPassword.value;

        if (!oldPass || !newPass || !confirmPass) {
            showMessage("error", "Please fill all password fields.");
            return;
        }

        if (newPass.length < 6) {
            showMessage("error", "New password must be at least 6 characters.");
            return;
        }

        if (newPass !== confirmPass) {
            showMessage("error", "New password and confirm password do not match.");
            return;
        }

        withLoading(function () {
            ui.passwordForm.reset();
            closeModal(ui.passwordModal);
        }, "Password updated successfully.");
    }

    function pausePlan() {
        if (state.plan.status === "Paused") {
            showMessage("error", "Plan is already paused.");
            return;
        }

        var ok = confirm("Pause your current plan?");
        if (!ok) return;

        withLoading(function () {
            state.plan.status = "Paused";
            persistState();
            renderPlan();
        }, "Plan paused.");
    }

    function resumePlan() {
        if (state.plan.status === "Active") {
            showMessage("error", "Plan is already active.");
            return;
        }

        withLoading(function () {
            state.plan.status = "Active";
            persistState();
            renderPlan();
        }, "Plan resumed.");
    }

    function openPlanModal() {
        ui.planType.value = state.plan.type;
        ui.mealType.value = state.plan.mealType;
        ui.startDate.value = state.plan.startDate;
        ui.endDate.value = state.plan.endDate;
        openModal(ui.planModal);
    }

    function savePlan() {
        var type = ui.planType.value;
        var meal = ui.mealType.value;
        var start = ui.startDate.value;
        var end = ui.endDate.value;

        if (!type || !meal || !start || !end) {
            showMessage("error", "Please complete all plan fields.");
            return;
        }

        if (new Date(end) < new Date(start)) {
            showMessage("error", "End date cannot be before start date.");
            return;
        }

        withLoading(function () {
            state.plan.type = type;
            state.plan.mealType = meal;
            state.plan.startDate = start;
            state.plan.endDate = end;
            state.plan.status = "Active";
            persistState();
            renderPlan();
            closeModal(ui.planModal);
        }, "Plan updated successfully.");
    }

    function openAddressSectionForAdd() {
        if (ui.addressSection) {
            ui.addressSection.classList.remove("collapsed");
        }
        resetAddressForm();
        var sectionTop = ui.addressSection.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: sectionTop, behavior: "smooth" });
        ui.house.focus();
    }

    function handleAddressActions(event) {
        var card = event.target.closest(".address-card");
        var action = event.target.getAttribute("data-action");
        if (!card || !action) return;

        var id = card.getAttribute("data-id");

        if (action === "edit") {
            openAddressModalForEdit(id);
            return;
        }

        if (action === "delete") {
            deleteAddress(id);
            return;
        }

        if (action === "default") {
            setDefaultAddress(id);
        }
    }

    function setActivePanel(targetId) {
        ui.navButtons.forEach(function (button) {
            button.classList.toggle("active", button.getAttribute("data-target") === targetId);
        });

        ui.panels.forEach(function (panel) {
            panel.classList.toggle("active", panel.id === targetId);
        });
    }

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function bindEvents() {
        // Sidebar tab switching.
        ui.navButtons.forEach(function (button) {
            button.addEventListener("click", function () {
                setActivePanel(button.getAttribute("data-target"));
            });
        });

        ui.profileForm.addEventListener("submit", function (event) {
            event.preventDefault();
            saveProfile();
        });

        ui.profilePhotoInput.addEventListener("change", handlePhotoUpload);

        if (ui.openAddressSectionBtn) {
            ui.openAddressSectionBtn.addEventListener("click", openAddressSectionForAdd);
        }

        ui.addressForm.addEventListener("submit", function (event) {
            event.preventDefault();
            saveAddress();
        });

        ui.addressList.addEventListener("click", handleAddressActions);

        ui.openPasswordModalBtn.addEventListener("click", function () {
            ui.passwordForm.reset();
            openModal(ui.passwordModal);
        });

        ui.closePasswordModalBtn.addEventListener("click", function () {
            closeModal(ui.passwordModal);
        });

        ui.passwordForm.addEventListener("submit", function (event) {
            event.preventDefault();
            savePassword();
        });

        ui.closePlanModalBtn.addEventListener("click", function () {
            closeModal(ui.planModal);
        });

        ui.planForm.addEventListener("submit", function (event) {
            event.preventDefault();
            savePlan();
        });

        document.addEventListener("click", function (event) {
            if (event.target && event.target.id === "upgradePlanBtn") {
                openPlanModal();
            }
            if (event.target && event.target.id === "pausePlanBtn") {
                pausePlan();
            }
            if (event.target && event.target.id === "resumePlanBtn") {
                resumePlan();
            }
        });

        [ui.passwordModal, ui.planModal].forEach(function (modal) {
            modal.addEventListener("click", function (event) {
                if (event.target === modal) {
                    closeModal(modal);
                }
            });
        });
    }

    function init() {
        if (window.uthAuth && typeof window.uthAuth.requireAuth === "function") {
            window.uthAuth.requireAuth();
        }

        loadState();
        renderAll();
        bindEvents();
    }

    init();
})();
