const productContainer = document.getElementById("productContainer");
const noResultsMsg = document.getElementById("noResultsMsg");
const resultSummary = document.getElementById("resultSummary");
const searchInput = document.getElementById("searchInput");

const planModal = document.getElementById("planModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalTitle = document.getElementById("modalTitle");
const modalPrice = document.getElementById("modalPrice");
const modalTableBody = document.getElementById("modalTableBody");
const festivalSection = document.getElementById("festivalSection");
const festivalList = document.getElementById("festivalList");
const ratingSection = document.querySelector(".rating-section");
const ratingSummary = document.getElementById("ratingSummary");
const customerRatingInput = document.getElementById("customerRatingInput");
const customerReviewInput = document.getElementById("customerReviewInput");
const saveRatingBtn = document.getElementById("saveRatingBtn");
const ratingStatus = document.getElementById("ratingStatus");
const subscribeNowBtn = document.getElementById("subscribeNowBtn");
const deliveryAddressTrigger = document.getElementById("deliveryAddressTrigger");
const deliveryAddressModal = document.getElementById("deliveryAddressModal");
const closeDeliveryModalBtn = document.getElementById("closeDeliveryModalBtn");
const deliveryAddressForm = document.getElementById("deliveryAddressForm");
const deliveryHouseInput = document.getElementById("deliveryHouse");
const deliveryAreaInput = document.getElementById("deliveryArea");
const deliveryDistrictInput = document.getElementById("deliveryDistrict");
const deliveryStateInput = document.getElementById("deliveryState");
const deliveryFullNameInput = document.getElementById("deliveryFullName");
const deliveryMobileInput = document.getElementById("deliveryMobile");
const deliveryAlternateInput = document.getElementById("deliveryAlternate");
const addressTagHomeBtn = document.getElementById("addressTagHome");
const addressTagWorkBtn = document.getElementById("addressTagWork");
const paymentModal = document.getElementById("paymentModal");
const closePaymentModalBtn = document.getElementById("closePaymentModalBtn");
const paymentHeaderSummary = document.getElementById("paymentHeaderSummary");
const paymentMethodButtons = Array.prototype.slice.call(document.querySelectorAll("[data-payment-method]"));
const paymentMethodPanel = document.getElementById("paymentMethodPanel");
const paymentActionBtn = document.getElementById("paymentActionBtn");
const paymentMrpValue = document.getElementById("paymentMrpValue");
const paymentGstIncludedValue = document.getElementById("paymentGstIncludedValue");
const paymentHandlingValue = document.getElementById("paymentHandlingValue");
const paymentPlatformValue = document.getElementById("paymentPlatformValue");
const paymentDiscountValue = document.getElementById("paymentDiscountValue");
const paymentTotalValue = document.getElementById("paymentTotalValue");
const paymentCashbackText = document.getElementById("paymentCashbackText");
const toast = document.getElementById("toast");
const invoiceSection = document.getElementById("invoiceSection");
const invoiceContent = document.getElementById("invoiceContent");
const downloadInvoiceBtn = document.getElementById("downloadInvoiceBtn");

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const GST_RATE = 0.18;

let allChefs = [];
let selectedChef = null;
let selectedAddressTag = "home";
let selectedPaymentMethod = "netbanking";

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(function () {
        toast.classList.remove("show");
    }, 2200);
}

function formatPrice(amount) {
    const baseValue = Number(amount) || 4699;
    return "Rs. " + baseValue.toLocaleString("en-IN") + "/month";
}

function formatCurrency(amount) {
    const value = Number(amount) || 0;
    return "Rs. " + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getDeliveryAddressStorageKey() {
    const customer = getCurrentCustomer();
    return "uthDeliveryAddress:" + (customer ? customer.id : "guest");
}

function loadSavedDeliveryAddress() {
    try {
        const savedValue = localStorage.getItem(getDeliveryAddressStorageKey());
        return savedValue ? JSON.parse(savedValue) : null;
    } catch (error) {
        return null;
    }
}

function getCurrentCustomerRecord() {
    const customer = getCurrentCustomer();
    if (!customer) {
        return null;
    }

    try {
        const customers = JSON.parse(localStorage.getItem("uthCustomers")) || [];
        return customers.find(function (item) {
            return String(item.id) === String(customer.id);
        }) || null;
    } catch (error) {
        return null;
    }
}

function getAddressFromRegisteredCustomer() {
    const customerRecord = getCurrentCustomerRecord();
    if (!customerRecord || !customerRecord.address) {
        return null;
    }

    return {
        house: String(customerRecord.address.house || "").trim(),
        area: String(customerRecord.address.area || "").trim(),
        district: String(customerRecord.address.district || "").trim(),
        state: String(customerRecord.address.state || "").trim(),
        fullName: String(customerRecord.name || "").trim(),
        mobile: String(customerRecord.phone || "").trim(),
        alternate: "",
        tag: "home"
    };
}

function getPaymentPricing(chef) {
    const chefContext = chef || selectedChef;
    const baseMrp = Number(chefContext && chefContext.subscriptionPrice) || 4699;
    const gstIncluded = Number((baseMrp - (baseMrp / (1 + GST_RATE))).toFixed(2));
    const handlingFee = 29;
    const platformFee = 19;
    const discount = 250;
    const total = baseMrp + handlingFee + platformFee - discount;

    return {
        mrp: baseMrp,
        gstIncluded: gstIncluded,
        handlingFee: handlingFee,
        platformFee: platformFee,
        discount: discount,
        total: total
    };
}

function formatPaymentMethodLabel(method) {
    if (method === "netbanking") {
        return "NetBanking";
    }
    return "NetBanking";
}

function setPaymentMethod(method) {
    selectedPaymentMethod = method === "netbanking" ? method : "netbanking";

    paymentMethodButtons.forEach(function (button) {
        const buttonMethod = button.getAttribute("data-payment-method");
        const isSelected = buttonMethod === selectedPaymentMethod;
        button.classList.toggle("active", isSelected);
        button.setAttribute("aria-pressed", String(isSelected));
    });

    renderPaymentMethodPanel();
}

function buildPaymentMethodPanelHtml(method) {
    return ""
        + '<div class="payment-panel-head">'
        + '<p class="payment-kicker">Secure bank transfer</p>'
        + '<h3>NetBanking</h3>'
        + '</div>'
    + '<div class="payment-notice">'
    + 'Your payment will be processed through a secure NetBanking gateway after clicking the button below.'
    + '</div>'
    + '<ul class="payment-checklist">'
    + '<li>End-to-end encrypted bank session.</li>'
    + '<li>Automatic redirect to your bank authentication page.</li>'
    + '<li>Order confirmation updates after successful authorization.</li>'
    + '</ul>'
    + '<div class="payment-note">'
    + 'By continuing, you agree to proceed with NetBanking checkout for this subscription request.'
    + '</div>'
        + '</div>';
}

function renderPaymentSummary() {
    const pricing = getPaymentPricing();

    if (paymentMrpValue) {
        paymentMrpValue.textContent = formatCurrency(pricing.mrp);
    }
    if (paymentGstIncludedValue) {
        paymentGstIncludedValue.textContent = formatCurrency(pricing.gstIncluded);
    }
    if (paymentHandlingValue) {
        paymentHandlingValue.textContent = formatCurrency(pricing.handlingFee);
    }
    if (paymentPlatformValue) {
        paymentPlatformValue.textContent = formatCurrency(pricing.platformFee);
    }
    if (paymentDiscountValue) {
        paymentDiscountValue.textContent = "-" + formatCurrency(pricing.discount);
    }
    if (paymentTotalValue) {
        paymentTotalValue.textContent = formatCurrency(pricing.total);
    }
    if (paymentCashbackText) {
        paymentCashbackText.textContent = "Cashback offer: Get up to Rs. 50 cashback on prepaid orders.";
    }
    if (paymentHeaderSummary) {
        const chefName = selectedChef && selectedChef.chefName ? selectedChef.chefName : "Your plan";
        paymentHeaderSummary.textContent = chefName + " • " + formatCurrency(pricing.total);
    }
}

function renderPaymentMethodPanel() {
    if (!paymentMethodPanel || !paymentActionBtn) {
        return;
    }

    paymentMethodPanel.innerHTML = buildPaymentMethodPanelHtml(selectedPaymentMethod);
    paymentActionBtn.textContent = "Pay via NetBanking";
    paymentActionBtn.className = "payment-cta payment-cta-yellow";
    renderPaymentSummary();
}

function openPaymentModal() {
    if (!paymentModal) {
        return;
    }

    if (deliveryAddressModal) {
        deliveryAddressModal.classList.remove("show");
        deliveryAddressModal.setAttribute("aria-hidden", "true");
    }

    setPaymentMethod("netbanking");
    renderPaymentMethodPanel();
    paymentModal.classList.add("show");
    paymentModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    window.setTimeout(function () {
        if (paymentActionBtn) {
            paymentActionBtn.focus();
        }
    }, 0);
}

function closePaymentModal() {
    if (!paymentModal) {
        return;
    }

    paymentModal.classList.remove("show");
    paymentModal.setAttribute("aria-hidden", "true");

    if (!deliveryAddressModal || !deliveryAddressModal.classList.contains("show")) {
        document.body.classList.remove("modal-open");
    }

    if (deliveryAddressTrigger) {
        deliveryAddressTrigger.focus();
    }
}

function handlePaymentAction() {
    if (!selectedChef) {
        showToast("Please select a HomeChef first.");
        return;
    }

    showToast("NetBanking payment initiated for " + selectedChef.chefName + ".");

    var success = subscribeSelectedChef(selectedPaymentMethod);
    if (success) {
        closePaymentModal();
    }
}

function setAddressTag(tag) {
    selectedAddressTag = tag === "work" ? "work" : "home";

    [addressTagHomeBtn, addressTagWorkBtn].forEach(function (button) {
        if (!button) {
            return;
        }
        const isSelected = button.dataset.tag === selectedAddressTag;
        button.classList.toggle("active", isSelected);
        button.setAttribute("aria-pressed", String(isSelected));
    });
}

function fillDeliveryAddressForm() {
    const savedAddress = loadSavedDeliveryAddress();
    const registeredAddress = getAddressFromRegisteredCustomer();
    const sourceAddress = savedAddress || registeredAddress || {};
    const customer = getCurrentCustomer();

    if (deliveryHouseInput) {
        deliveryHouseInput.value = sourceAddress.house || "";
    }
    if (deliveryAreaInput) {
        deliveryAreaInput.value = sourceAddress.area || "";
    }
    if (deliveryDistrictInput) {
        deliveryDistrictInput.value = sourceAddress.district || "";
    }
    if (deliveryStateInput) {
        deliveryStateInput.value = sourceAddress.state || "";
    }
    if (deliveryFullNameInput) {
        deliveryFullNameInput.value = sourceAddress.fullName || (customer ? customer.name : "");
    }
    if (deliveryMobileInput) {
        deliveryMobileInput.value = sourceAddress.mobile || "";
    }
    if (deliveryAlternateInput) {
        deliveryAlternateInput.value = sourceAddress.alternate || "";
    }

    setAddressTag((sourceAddress && sourceAddress.tag) || "home");
}

function openDeliveryAddressModal() {
    if (!deliveryAddressModal) {
        return;
    }

    if (paymentModal) {
        paymentModal.classList.remove("show");
        paymentModal.setAttribute("aria-hidden", "true");
    }

    fillDeliveryAddressForm();
    deliveryAddressModal.classList.add("show");
    deliveryAddressModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    window.setTimeout(function () {
        if (deliveryHouseInput) {
            deliveryHouseInput.focus();
        }
    }, 0);
}

function closeDeliveryAddressModal() {
    if (!deliveryAddressModal) {
        return;
    }

    deliveryAddressModal.classList.remove("show");
    deliveryAddressModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");

    if (deliveryAddressTrigger) {
        deliveryAddressTrigger.focus();
    }
}

function sanitizePhoneInput(input) {
    if (!input) {
        return;
    }

    input.value = input.value.replace(/\D/g, "").slice(0, 10);
}

function saveDeliveryAddress(event) {
    event.preventDefault();

    if (!deliveryAddressForm) {
        return;
    }

    if (!deliveryHouseInput.value.trim() || !deliveryAreaInput.value.trim() || !deliveryDistrictInput.value.trim() || !deliveryStateInput.value.trim() || !deliveryFullNameInput.value.trim() || !/^\d{10}$/.test(deliveryMobileInput.value.trim())) {
        deliveryAddressForm.reportValidity();
        return;
    }

    const alternateValue = deliveryAlternateInput.value.trim();
    if (alternateValue && !/^\d{10}$/.test(alternateValue)) {
        deliveryAlternateInput.setCustomValidity("Enter a valid 10-digit alternate phone number.");
        deliveryAddressForm.reportValidity();
        deliveryAlternateInput.setCustomValidity("");
        return;
    }

    const payload = {
        house: deliveryHouseInput.value.trim(),
        area: deliveryAreaInput.value.trim(),
        district: deliveryDistrictInput.value.trim(),
        state: deliveryStateInput.value.trim(),
        fullName: deliveryFullNameInput.value.trim(),
        mobile: deliveryMobileInput.value.trim(),
        alternate: alternateValue,
        tag: selectedAddressTag,
        updatedAt: new Date().toISOString()
    };

    try {
        localStorage.setItem(getDeliveryAddressStorageKey(), JSON.stringify(payload));
    } catch (error) {
        // Ignore storage failures and still close the modal.
    }

    const customer = getCurrentCustomer();
    if (customer && typeof updateInCollection === "function") {
        updateInCollection("uthCustomers", customer.id, {
            phone: payload.mobile,
            address: {
                house: payload.house,
                area: payload.area,
                district: payload.district,
                state: payload.state
            }
        });
    }

    showToast("Delivery address updated.");
    openPaymentModal();
}

function formatDateDisplay(dateValue) {
    return new Date(dateValue).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getPlanDurationDays(chef) {
    const configured = Number(chef && (chef.planDurationDays || chef.planDuration));
    return Number.isFinite(configured) && configured > 0 ? Math.round(configured) : 30;
}

function createInvoiceData(customerName, chef) {
    const pricing = getPaymentPricing(chef);
    const startDate = new Date();
    const durationDays = getPlanDurationDays(chef);
    const expiryDate = new Date(startDate);
    expiryDate.setDate(startDate.getDate() + durationDays);

    return {
        invoiceId: "INV-" + Date.now(),
        customerName: customerName || "Customer",
        serviceName: "HomeChef Subscription",
        chefName: chef && chef.chefName ? chef.chefName : "HomeChef",
        mrp: pricing.mrp,
        gstIncluded: pricing.gstIncluded,
        handlingFee: pricing.handlingFee,
        platformFee: pricing.platformFee,
        discount: pricing.discount,
        gstRatePercent: 18,
        totalPrice: pricing.total,
        startDate: startDate,
        expiryDate: expiryDate,
        durationDays: durationDays
    };
}

function buildInvoiceHtml(invoiceData) {
    return ""
        + '<div class="invoice-meta">'
        + '<p><strong>Invoice ID:</strong> ' + escapeHtml(invoiceData.invoiceId) + '</p>'
        + '<p><strong>Customer Name:</strong> ' + escapeHtml(invoiceData.customerName) + '</p>'
        + '<p><strong>Service Name:</strong> ' + escapeHtml(invoiceData.serviceName) + '</p>'
        + '<p><strong>HomeChef:</strong> ' + escapeHtml(invoiceData.chefName) + '</p>'
        + '<p><strong>Subscription Start Date:</strong> ' + escapeHtml(formatDateDisplay(invoiceData.startDate)) + '</p>'
        + '<p><strong>Subscription Expiry Date:</strong> ' + escapeHtml(formatDateDisplay(invoiceData.expiryDate)) + '</p>'
        + '<p><strong>Plan Duration:</strong> ' + escapeHtml(String(invoiceData.durationDays)) + ' days</p>'
        + '</div>'
        + '<div class="invoice-table-wrap">'
        + '<table class="invoice-table" aria-label="Subscription invoice breakdown">'
        + '<thead><tr><th>Description</th><th class="amount">Amount</th></tr></thead>'
        + '<tbody>'
        + '<tr><td>MRP (incl. all taxes)</td><td class="amount">' + escapeHtml(formatCurrency(invoiceData.mrp)) + '</td></tr>'
        + '<tr><td>GST (included in MRP)</td><td class="amount">' + escapeHtml(formatCurrency(invoiceData.gstIncluded)) + '</td></tr>'
        + '<tr><td>Handling Fee</td><td class="amount">' + escapeHtml(formatCurrency(invoiceData.handlingFee)) + '</td></tr>'
        + '<tr><td>Platform Fee</td><td class="amount">' + escapeHtml(formatCurrency(invoiceData.platformFee)) + '</td></tr>'
        + '<tr><td>Discount</td><td class="amount">-' + escapeHtml(formatCurrency(invoiceData.discount)) + '</td></tr>'
        + '<tr><td><strong>Total Price</strong></td><td class="amount"><strong>' + escapeHtml(formatCurrency(invoiceData.totalPrice)) + '</strong></td></tr>'
        + '</tbody>'
        + '</table>'
        + '</div>'
        + '<div class="invoice-total"><p>Total Payable: ' + escapeHtml(formatCurrency(invoiceData.totalPrice)) + '</p></div>'
        + '<p class="invoice-note">This is a system-generated invoice for your subscription payment.</p>';
}

function renderInvoice(invoiceData) {
    if (!invoiceSection || !invoiceContent) {
        return;
    }
    invoiceContent.innerHTML = buildInvoiceHtml(invoiceData);
    invoiceSection.hidden = false;
    invoiceSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hideInvoice() {
    if (!invoiceSection || !invoiceContent) {
        return;
    }
    invoiceContent.innerHTML = "";
    invoiceSection.hidden = true;
}

function consumeCustomerNotifications(customerId) {
    if (!customerId) {
        return;
    }

    const key = "uthCustomerNotifications:" + String(customerId);
    let notifications = [];
    try {
        notifications = JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        notifications = [];
    }

    if (!Array.isArray(notifications) || !notifications.length) {
        return;
    }

    const unread = notifications.filter(function (item) {
        return item && !item.read;
    });

    if (!unread.length) {
        return;
    }

    unread.forEach(function (item) {
        showToast(String(item.message || "You have a new update."));
    });

    const updated = notifications.map(function (item) {
        return Object.assign({}, item, { read: true });
    });
    localStorage.setItem(key, JSON.stringify(updated));
}

function getLatestApprovedSubscriptionForChef(customerId, chefId) {
    if (!customerId || !chefId || typeof getSubscriptionsByCustomerId !== "function") {
        return null;
    }

    const subscriptions = getSubscriptionsByCustomerId(customerId) || [];
    return subscriptions
        .filter(function (item) {
            return String(item.chefId) === String(chefId)
                && String(item.status || "").toLowerCase() === "active";
        })
        .sort(function (a, b) {
            return new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0);
        })[0] || null;
}

function renderApprovedInvoiceIfAvailable() {
    const customer = getCurrentCustomer();
    if (!customer || !selectedChef) {
        hideInvoice();
        return;
    }

    const approvedSubscription = getLatestApprovedSubscriptionForChef(customer.id, selectedChef.id);
    if (!approvedSubscription) {
        hideInvoice();
        return;
    }

    const invoiceData = createInvoiceData(customer.name, selectedChef);
    invoiceData.invoiceId = approvedSubscription.invoiceId || invoiceData.invoiceId;
    if (approvedSubscription.subscribedAt) {
        invoiceData.startDate = new Date(approvedSubscription.subscribedAt);
    }
    if (approvedSubscription.expiresAt) {
        const expiry = new Date(approvedSubscription.expiresAt);
        if (!Number.isNaN(expiry.getTime())) {
            invoiceData.expiryDate = expiry;
        }
    }
    if (Number(approvedSubscription.durationDays) > 0) {
        invoiceData.durationDays = Number(approvedSubscription.durationDays);
    }

    if (Number(approvedSubscription.mrpAmount) > 0) {
        invoiceData.mrp = Number(approvedSubscription.mrpAmount);
    }
    if (Number(approvedSubscription.gstIncludedAmount) >= 0) {
        invoiceData.gstIncluded = Number(approvedSubscription.gstIncludedAmount);
    }
    if (Number(approvedSubscription.handlingFee) >= 0) {
        invoiceData.handlingFee = Number(approvedSubscription.handlingFee);
    }
    if (Number(approvedSubscription.platformFee) >= 0) {
        invoiceData.platformFee = Number(approvedSubscription.platformFee);
    }
    if (Number(approvedSubscription.discountAmount) >= 0) {
        invoiceData.discount = Number(approvedSubscription.discountAmount);
    }
    if (Number(approvedSubscription.totalAmount) > 0) {
        invoiceData.totalPrice = Number(approvedSubscription.totalAmount);
    }

    renderInvoice(invoiceData);
}

function downloadInvoicePdf() {
    if (!invoiceContent || !invoiceContent.innerHTML.trim()) {
        showToast("Generate an invoice first.");
        return;
    }

    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
        showToast("Please allow popups to download the invoice.");
        return;
    }

    printWindow.document.write("<!DOCTYPE html><html><head><title>Subscription Invoice</title><style>"
        + "body{font-family:Arial,sans-serif;padding:24px;color:#1d2e23;}"
        + ".invoice-meta{display:grid;grid-template-columns:repeat(2,minmax(180px,1fr));gap:8px;padding:12px;border:1px solid #d6e7d9;border-radius:10px;background:#f4faf6;}"
        + ".invoice-meta p{margin:0;font-size:14px;}"
        + ".invoice-table{width:100%;border-collapse:collapse;margin-top:12px;}"
        + ".invoice-table th,.invoice-table td{border:1px solid #ddeade;padding:10px 12px;text-align:left;}"
        + ".invoice-table th{background:#edf7f0;}"
        + ".amount{text-align:right;}"
        + ".invoice-total{display:flex;justify-content:flex-end;margin-top:10px;}"
        + ".invoice-total p{margin:0;padding:10px 14px;border:1px solid #c5dec9;border-radius:10px;background:#f5fcf7;font-weight:700;}"
        + ".invoice-note{margin-top:10px;font-size:12px;color:#4a6954;}"
        + "@media print{body{padding:0;}}"
        + "</style></head><body>"
        + "<h1 style='margin:0 0 12px;'>HomeChef Subscription Invoice</h1>"
        + invoiceContent.innerHTML
        + "</body></html>");

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
}

function escapeHtml(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getCurrentCustomer() {
    const isLoggedIn = sessionStorage.getItem("uthLoggedIn") === "true";
    const role = sessionStorage.getItem("role");
    const id = localStorage.getItem("currentCustomerId");
    const name = localStorage.getItem("currentCustomerName") || "Customer";

    if (!isLoggedIn || role !== "customer" || !id) {
        return null;
    }

    return { id: id, name: name };
}

function formatCardRating(chef) {
    const average = Number(chef && chef.averageRating) || 0;
    const count = Number(chef && chef.ratingsCount) || 0;
    if (!count) {
        return "No ratings yet";
    }
    return "Rating: " + average.toFixed(1) + " / 5 (" + count + (count > 1 ? " reviews" : " review") + ")";
}

function getChefWithLatestPlan(chef) {
    if (!chef) {
        return null;
    }

    if (typeof getChefMealPlan !== "function") {
        return chef;
    }

    const latestPlan = getChefMealPlan(chef.id);
    if (!latestPlan) {
        return chef;
    }

    const latestSubscriptionPrice = latestPlan.subscriptionFees && Number(latestPlan.subscriptionFees.standard)
        ? Number(latestPlan.subscriptionFees.standard)
        : chef.subscriptionPrice;

    return Object.assign({}, chef, {
        chefName: latestPlan.chefName || chef.chefName,
        image: latestPlan.image || chef.image,
        subscriptionPrice: latestSubscriptionPrice,
        weeklyPlan: latestPlan.weeklyPlan || chef.weeklyPlan,
        festivalMeals: latestPlan.festivalMeals || chef.festivalMeals,
        updatedAt: latestPlan.updatedAt || chef.updatedAt
    });
}

function setRatingStatus(message, isError) {
    if (!ratingStatus) {
        return;
    }
    ratingStatus.textContent = message || "";
    ratingStatus.style.color = isError ? "#a13333" : "#2e5c43";
}

function setRatingControlsEnabled(isEnabled) {
    if (customerRatingInput) {
        customerRatingInput.disabled = !isEnabled;
    }
    if (customerReviewInput) {
        customerReviewInput.disabled = !isEnabled;
    }
    if (saveRatingBtn) {
        saveRatingBtn.disabled = !isEnabled;
    }
}

function canCurrentCustomerRateChef(chefId) {
    const customer = getCurrentCustomer();
    if (!customer || !chefId || typeof hasCustomerSubscribedToChef !== "function") {
        return false;
    }
    return hasCustomerSubscribedToChef(customer.id, chefId);
}

function setRatingSectionVisible(isVisible) {
    if (!ratingSection) {
        return;
    }
    ratingSection.style.display = isVisible ? "" : "none";
}

function renderChefRatingPanel(chef) {
    if (!ratingSummary || !customerRatingInput || !customerReviewInput || !saveRatingBtn) {
        return;
    }

    setRatingSectionVisible(true);

    const summary = (typeof getChefRatingSummary === "function")
        ? getChefRatingSummary(chef.id)
        : { averageRating: Number(chef.averageRating) || 0, ratingsCount: Number(chef.ratingsCount) || 0 };

    const hasRatings = Number(summary.ratingsCount) > 0;
    ratingSummary.textContent = hasRatings
        ? ("Average: " + Number(summary.averageRating).toFixed(1) + " / 5 (" + summary.ratingsCount + (summary.ratingsCount > 1 ? " reviews" : " review") + ")")
        : "No ratings yet.";

    const customer = getCurrentCustomer();
    if (!customer) {
        setRatingControlsEnabled(false);
        customerRatingInput.value = "";
        customerReviewInput.value = "";
        setRatingStatus("Login as customer to add your rating.", true);
        return;
    }

    if (!canCurrentCustomerRateChef(chef.id)) {
        setRatingControlsEnabled(false);
        customerRatingInput.value = "";
        customerReviewInput.value = "";
        setRatingStatus("Rating is available only after subscribing to this HomeChef.", true);
        return;
    }

    setRatingControlsEnabled(true);
    const existing = typeof getCustomerChefRating === "function"
        ? getCustomerChefRating(chef.id, customer.id)
        : null;

    customerRatingInput.value = existing && existing.stars ? String(existing.stars) : "";
    customerReviewInput.value = existing && existing.review ? existing.review : "";
    setRatingStatus(existing ? "You can update your previous rating." : "Add your rating and optional review.", false);
}

function refreshCardsByCurrentQuery() {
    allChefs = typeof getHomeChefCatalog === "function" ? getHomeChefCatalog() : allChefs;

    if (selectedChef) {
        const latestSelectedChef = allChefs.find(function (item) {
            return String(item.id) === String(selectedChef.id);
        });
        if (latestSelectedChef) {
            selectedChef = getChefWithLatestPlan(latestSelectedChef);
        }
    }

    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
        renderCards(allChefs);
    } else {
        const filtered = allChefs.filter(function (chef) {
            return chef.chefName.toLowerCase().includes(query);
        });
        renderCards(filtered);
    }

    if (planModal && planModal.classList.contains("show") && selectedChef) {
        modalTitle.textContent = selectedChef.chefName + " - Weekly Meal Plan";
        modalPrice.textContent = "Monthly Subscription: " + formatPrice(selectedChef.subscriptionPrice);
        renderModalTable(selectedChef.weeklyPlan, selectedChef.festivalMeals);
        refreshSubscribeButtonState();
        renderApprovedInvoiceIfAvailable();
    }
}

function saveSelectedChefRating() {
    if (!selectedChef) {
        showToast("Please select a HomeChef first.");
        return;
    }

    const customer = getCurrentCustomer();
    if (!customer) {
        setRatingStatus("Login as customer to add your rating.", true);
        return;
    }

    if (!canCurrentCustomerRateChef(selectedChef.id)) {
        setRatingStatus("Rating is available only after subscribing to this HomeChef.", true);
        return;
    }

    const stars = Number(customerRatingInput && customerRatingInput.value);
    const review = customerReviewInput ? customerReviewInput.value.trim() : "";

    if (!stars || stars < 1 || stars > 5) {
        setRatingStatus("Please select a rating between 1 and 5 stars.", true);
        return;
    }

    const result = typeof upsertChefRating === "function"
        ? upsertChefRating(selectedChef.id, customer.id, customer.name, stars, review)
        : { success: false };

    if (!result.success) {
        setRatingStatus((result && result.message) || "Unable to save rating right now.", true);
        return;
    }

    setRatingStatus("Rating saved successfully.", false);
    showToast("Thank you for rating " + selectedChef.chefName + ".");
    refreshCardsByCurrentQuery();

    const latestChef = allChefs.find(function (item) {
        return String(item.id) === String(selectedChef.id);
    });
    if (latestChef) {
        selectedChef = latestChef;
    }
    renderChefRatingPanel(selectedChef);
}

function renderCards(chefs) {
    productContainer.innerHTML = "";

    if (!chefs.length) {
        noResultsMsg.hidden = false;
        resultSummary.textContent = "0 HomeChefs available.";
        return;
    }

    noResultsMsg.hidden = true;
    resultSummary.textContent = chefs.length + " HomeChef" + (chefs.length > 1 ? "s" : "") + " available.";

    chefs.forEach(function (chef, index) {
        const card = document.createElement("article");
        card.className = "chef-card";
        card.style.animationDelay = String(index * 0.05) + "s";

        // Retrieve stored hero image first, then fallback to meal plan image
        const storedImage = getChefHeroImage(chef.id);
        const finalImage = storedImage || chef.image;
        const hasImage = Boolean(finalImage);

        const imageSection = hasImage
            ? '<div class="card-media"><img src="' + escapeHtml(finalImage) + '" alt="' + escapeHtml(chef.chefName) + ' food image" loading="lazy"></div>'
            : '<div class="card-media card-media-empty"><span>No image uploaded</span></div>';

        card.innerHTML = ""
            + '<button type="button" class="card-hit" data-chef-id="' + escapeHtml(chef.id) + '" aria-label="Open weekly plan for ' + escapeHtml(chef.chefName) + '">'
            + imageSection
            + '<div class="card-content">'
            + '<h3>' + escapeHtml(chef.chefName) + '</h3>'
            + '<p class="price">' + formatPrice(chef.subscriptionPrice) + '</p>'
            + '<p class="card-rating">' + escapeHtml(formatCardRating(chef)) + '</p>'
            + '<span class="view-plan-btn">View Plan</span>'
            + '</div>'
            + '</button>';

        productContainer.appendChild(card);
    });
}

function renderModalTable(weeklyPlan, festivalMeals) {
    modalTableBody.innerHTML = "";

    WEEK_DAYS.forEach(function (day) {
        const dayPlan = weeklyPlan && weeklyPlan[day]
            ? weeklyPlan[day]
            : { breakfast: "-", lunch: "-", dinner: "-" };

        const row = document.createElement("tr");
        row.innerHTML = ""
            + "<td><strong>" + escapeHtml(day) + "</strong></td>"
            + "<td>" + escapeHtml(dayPlan.breakfast || "-") + "</td>"
            + "<td>" + escapeHtml(dayPlan.lunch || "-") + "</td>"
            + "<td>" + escapeHtml(dayPlan.dinner || "-") + "</td>";

        modalTableBody.appendChild(row);
    });

    if (!festivalSection || !festivalList) {
        return;
    }

    festivalList.innerHTML = "";
    if (!Array.isArray(festivalMeals) || !festivalMeals.length) {
        festivalSection.hidden = true;
        return;
    }

    festivalMeals.forEach(function (festival) {
        const festivalName = (festival && festival.festivalName) ? festival.festivalName : "Festival";
        const specialFood = (festival && festival.specialFood) ? festival.specialFood : "-";
        const item = document.createElement("li");
        item.innerHTML = "<strong>" + escapeHtml(festivalName) + ":</strong> " + escapeHtml(specialFood);
        festivalList.appendChild(item);
    });

    festivalSection.hidden = false;
}

function openModal(chefId) {
    allChefs = typeof getHomeChefCatalog === "function" ? getHomeChefCatalog() : allChefs;

    const chef = allChefs.find(function (item) {
        return String(item.id) === String(chefId);
    });

    if (!chef) {
        return;
    }

    selectedChef = getChefWithLatestPlan(chef);
    modalTitle.textContent = selectedChef.chefName + " - Weekly Meal Plan";
    modalPrice.textContent = "Monthly Subscription: " + formatPrice(selectedChef.subscriptionPrice);
    renderModalTable(selectedChef.weeklyPlan, selectedChef.festivalMeals);
    renderChefRatingPanel(selectedChef);
    refreshSubscribeButtonState();
    renderApprovedInvoiceIfAvailable();

    planModal.classList.add("show");
    planModal.setAttribute("aria-hidden", "false");
}

function closeModal() {
    planModal.classList.remove("show");
    planModal.setAttribute("aria-hidden", "true");
}

function hasActiveSubscriptionForChef(customerId, chefId) {
    if (!customerId || !chefId || typeof getSubscriptionsByCustomerId !== "function") {
        return false;
    }

    const subscriptions = getSubscriptionsByCustomerId(customerId) || [];
    return subscriptions.some(function (item) {
        if (String(item.chefId) !== String(chefId)) {
            return false;
        }

        const status = String(item.status || "active").toLowerCase();
        if (status !== "active") {
            return false;
        }

        const expiry = item && item.expiresAt ? new Date(item.expiresAt) : null;
        if (expiry && !Number.isNaN(expiry.getTime())) {
            return new Date() < expiry;
        }

        const start = new Date(item && item.subscribedAt);
        if (Number.isNaN(start.getTime())) {
            return false;
        }
        const fallbackExpiry = new Date(start);
        fallbackExpiry.setDate(fallbackExpiry.getDate() + 30);
        return new Date() < fallbackExpiry;
    });
}

function hasPendingSubscriptionForChef(customerId, chefId) {
    if (!customerId || !chefId || typeof getSubscriptionsByCustomerId !== "function") {
        return false;
    }

    const subscriptions = getSubscriptionsByCustomerId(customerId) || [];
    return subscriptions.some(function (item) {
        return String(item.chefId) === String(chefId)
            && String(item.status || "").toLowerCase() === "pending_approval";
    });
}

function refreshSubscribeButtonState() {
    if (!subscribeNowBtn) {
        return;
    }

    const customer = getCurrentCustomer();
    const hasActive = customer && selectedChef ? hasActiveSubscriptionForChef(customer.id, selectedChef.id) : false;
    const hasPending = customer && selectedChef ? hasPendingSubscriptionForChef(customer.id, selectedChef.id) : false;

    subscribeNowBtn.disabled = hasActive || hasPending;
    subscribeNowBtn.textContent = hasActive
        ? "Already Subscribed"
        : (hasPending ? "Pending Approval" : "Subscribe Now");
}

function subscribeSelectedChef(paymentMode) {
    if (!selectedChef) {
        showToast("Please select a HomeChef first.");
        return false;
    }

    const customer = getCurrentCustomer();
    if (!customer) {
        const shouldLogin = confirm("Please login as a customer to subscribe. Go to login page now?");
        if (shouldLogin) {
            window.location.href = "Login.html";
        }
        return false;
    }

    if (hasPendingSubscriptionForChef(customer.id, selectedChef.id)) {
        showToast("Your subscription request is pending HomeChef approval.");
        refreshSubscribeButtonState();
        return false;
    }

    if (hasActiveSubscriptionForChef(customer.id, selectedChef.id)) {
        showToast("You are already subscribed to this HomeChef.");
        refreshSubscribeButtonState();
        return false;
    }

    const invoiceData = createInvoiceData(customer.name, selectedChef);
    const amount = invoiceData.totalPrice;
    const chefId = selectedChef.id;
    const planName = "Standard Monthly";

    const shouldProceed = confirm("Subscribe to " + selectedChef.chefName + " for " + formatCurrency(amount) + "? GST is shown separately on invoice.");
    if (!shouldProceed) {
        return false;
    }

    const subscription = typeof createMonthlySubscription === "function"
        ? createMonthlySubscription(customer.id, chefId, planName, amount)
        : { success: false };

    if (!subscription.success) {
        showToast((subscription && subscription.message) || "Subscription failed. Please try again.");
        refreshSubscribeButtonState();
        return false;
    }

    if (subscription.subscription && typeof updateSubscription === "function") {
        var orderResult = null;
        if (typeof placeOrder === "function") {
            orderResult = placeOrder(customer.id, customer.name, selectedChef.chefName + " Monthly Subscription", 1, amount, chefId);

            if (orderResult && orderResult.orderId && typeof updateInCollection === "function") {
                updateInCollection("uthOrders", orderResult.orderId, {
                    paymentMode: formatPaymentMethodLabel(paymentMode)
                });
            }
        }

        updateSubscription(subscription.subscription.id, {
            expiresAt: invoiceData.expiryDate.toISOString(),
            durationDays: invoiceData.durationDays,
            invoiceId: invoiceData.invoiceId,
            status: "pending_approval",
            orderId: orderResult && orderResult.orderId ? orderResult.orderId : null,
            mrpAmount: invoiceData.mrp,
            gstIncludedAmount: invoiceData.gstIncluded,
            handlingFee: invoiceData.handlingFee,
            platformFee: invoiceData.platformFee,
            discountAmount: invoiceData.discount,
            totalAmount: invoiceData.totalPrice
        });
    }

    hideInvoice();
    showToast("Subscription request submitted. Invoice will unlock after HomeChef accepts.");
    refreshSubscribeButtonState();
    renderChefRatingPanel(selectedChef);
    return true;
}

function openSubscriptionPaymentModal() {
    if (!selectedChef) {
        showToast("Please select a HomeChef first.");
        return;
    }

    const customer = getCurrentCustomer();
    if (!customer) {
        const shouldLogin = confirm("Please login as a customer to subscribe. Go to login page now?");
        if (shouldLogin) {
            window.location.href = "Login.html";
        }
        return;
    }

    if (hasPendingSubscriptionForChef(customer.id, selectedChef.id)) {
        showToast("Your subscription request is pending HomeChef approval.");
        refreshSubscribeButtonState();
        return;
    }

    if (hasActiveSubscriptionForChef(customer.id, selectedChef.id)) {
        showToast("You are already subscribed to this HomeChef.");
        refreshSubscribeButtonState();
        return;
    }

    openPaymentModal();
}

function getInitialSearchFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return (params.get("search") || "").trim();
}

function bindEvents() {
    searchInput.addEventListener("input", function (event) {
        const query = event.target.value.trim().toLowerCase();
        const filtered = allChefs.filter(function (chef) {
            return chef.chefName.toLowerCase().includes(query);
        });
        renderCards(filtered);
    });

    productContainer.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-chef-id]");
        if (!button) {
            return;
        }
        openModal(button.dataset.chefId);
    });

    subscribeNowBtn.addEventListener("click", openSubscriptionPaymentModal);
    if (deliveryAddressTrigger) {
        deliveryAddressTrigger.addEventListener("click", openDeliveryAddressModal);
    }
    if (deliveryAddressForm) {
        deliveryAddressForm.addEventListener("submit", saveDeliveryAddress);
    }
    if (deliveryHouseInput) {
        deliveryHouseInput.addEventListener("input", function () {
            deliveryHouseInput.setCustomValidity("");
        });
    }
    if (deliveryAreaInput) {
        deliveryAreaInput.addEventListener("input", function () {
            deliveryAreaInput.setCustomValidity("");
        });
    }
    if (deliveryDistrictInput) {
        deliveryDistrictInput.addEventListener("input", function () {
            deliveryDistrictInput.setCustomValidity("");
        });
    }
    if (deliveryStateInput) {
        deliveryStateInput.addEventListener("input", function () {
            deliveryStateInput.setCustomValidity("");
        });
    }
    if (deliveryFullNameInput) {
        deliveryFullNameInput.addEventListener("input", function () {
            deliveryFullNameInput.setCustomValidity("");
        });
    }
    if (deliveryMobileInput) {
        deliveryMobileInput.addEventListener("input", function () {
            sanitizePhoneInput(deliveryMobileInput);
            deliveryMobileInput.setCustomValidity("");
        });
    }
    if (deliveryAlternateInput) {
        deliveryAlternateInput.addEventListener("input", function () {
            sanitizePhoneInput(deliveryAlternateInput);
            deliveryAlternateInput.setCustomValidity("");
        });
    }
    if (addressTagHomeBtn) {
        addressTagHomeBtn.addEventListener("click", function () {
            setAddressTag("home");
        });
    }
    if (addressTagWorkBtn) {
        addressTagWorkBtn.addEventListener("click", function () {
            setAddressTag("work");
        });
    }
    if (paymentMethodButtons.length) {
        paymentMethodButtons.forEach(function (button) {
            button.addEventListener("click", function () {
                setPaymentMethod(button.getAttribute("data-payment-method"));
            });
        });
    }
    if (paymentActionBtn) {
        paymentActionBtn.addEventListener("click", handlePaymentAction);
    }
    if (closePaymentModalBtn) {
        closePaymentModalBtn.addEventListener("click", closePaymentModal);
    }
    if (downloadInvoiceBtn) {
        downloadInvoiceBtn.addEventListener("click", downloadInvoicePdf);
    }
    if (saveRatingBtn) {
        saveRatingBtn.addEventListener("click", saveSelectedChefRating);
    }
    closeModalBtn.addEventListener("click", closeModal);

    planModal.addEventListener("click", function (event) {
        if (event.target === planModal) {
            closeModal();
        }
    });

    if (closeDeliveryModalBtn) {
        closeDeliveryModalBtn.addEventListener("click", closeDeliveryAddressModal);
    }

    if (deliveryAddressModal) {
        deliveryAddressModal.addEventListener("click", function (event) {
            if (event.target === deliveryAddressModal) {
                closeDeliveryAddressModal();
            }
        });
    }

    if (paymentModal) {
        paymentModal.addEventListener("click", function (event) {
            if (event.target === paymentModal) {
                closePaymentModal();
            }
        });
    }

    document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") {
            return;
        }

        if (paymentModal && paymentModal.classList.contains("show")) {
            closePaymentModal();
            return;
        }

        if (deliveryAddressModal && deliveryAddressModal.classList.contains("show")) {
            closeDeliveryAddressModal();
            return;
        }

        if (planModal.classList.contains("show")) {
            closeModal();
        }
    });
}

function initPage() {
    allChefs = typeof getHomeChefCatalog === "function" ? getHomeChefCatalog() : [];

    const customer = getCurrentCustomer();
    if (customer) {
        consumeCustomerNotifications(customer.id);
    }

    const initialSearch = getInitialSearchFromUrl();
    if (initialSearch) {
        searchInput.value = initialSearch;
        const filtered = allChefs.filter(function (chef) {
            return chef.chefName.toLowerCase().includes(initialSearch.toLowerCase());
        });
        renderCards(filtered);
    } else {
        renderCards(allChefs);
    }

    bindEvents();

    // Keep cards in sync when returning from HomeChef update flow.
    window.addEventListener("focus", function () {
        refreshCardsByCurrentQuery();
        const currentCustomer = getCurrentCustomer();
        if (currentCustomer) {
            consumeCustomerNotifications(currentCustomer.id);
        }
        if (planModal && planModal.classList.contains("show")) {
            refreshSubscribeButtonState();
            renderApprovedInvoiceIfAvailable();
        }
    });

    // Live-refresh cards when HomeChef saves meal plans in another tab/window.
    window.addEventListener("storage", function (event) {
        const changedKey = event && event.key ? String(event.key) : "";
        if (changedKey === "uthChefMealPlans" || changedKey === "uthChefCatalog" || changedKey === "uthChefs" || changedKey === "uthChefRatings") {
            refreshCardsByCurrentQuery();
        }
    });
}

initPage();
