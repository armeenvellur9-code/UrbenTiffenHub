(function () {
    const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const GST_RATE = 0.18;

    const pageMessage = document.getElementById("pageMessage");
    const subscriptionList = document.getElementById("subscriptionList");
    const invoiceSection = document.getElementById("invoiceSection");
    const invoiceContent = document.getElementById("invoiceContent");
    const downloadInvoiceBtn = document.getElementById("downloadInvoiceBtn");
    let currentInvoiceData = null;
    let currentSubscriptionId = "";

    function isSubscriptionApproved(subscription) {
        return String(subscription && subscription.status || "").toLowerCase() === "active";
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

        const message = unread.map(function (item) {
            return "- " + String(item.message || "Notification");
        }).join("\n");

        alert("Notifications:\n" + message);

        const updated = notifications.map(function (item) {
            return Object.assign({}, item, { read: true });
        });
        localStorage.setItem(key, JSON.stringify(updated));
    }

    function setComplaintMessage(text, type) {
        const messageElement = document.getElementById("issueMessage");
        if (!messageElement) {
            return;
        }
        messageElement.textContent = text || "";
        messageElement.classList.remove("success", "error");
        if (type) {
            messageElement.classList.add(type);
        }
    }

    function submitIssue(customer, subscription, chefName) {
        const input = document.getElementById("issueInput");
        if (!input) {
            return;
        }

        const issueText = input.value.trim();
        if (!issueText) {
            setComplaintMessage("Please enter your feedback before submitting.", "error");
            return;
        }

        let result = null;
        if (typeof raiseComplaint === "function") {
            result = raiseComplaint(customer.id, customer.name, subscription.chefId, chefName, issueText);
        }

        if (!result || !result.success) {
            setComplaintMessage((result && result.message) || "Unable to submit feedback. Please try again.", "error");
            return;
        }

        input.value = "";
        setComplaintMessage("Feedback submitted successfully. Your HomeChef will see it.", "success");
        alert("Thank you for your Feedback");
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

    function formatDate(value) {
        if (!value) {
            return "N/A";
        }
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "N/A";
        }
        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function formatCurrency(amount) {
        const value = Number(amount) || 0;
        return "Rs. " + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function getDurationDays(subscription) {
        if (subscription && Number(subscription.durationDays) > 0) {
            return Number(subscription.durationDays);
        }
        return 30;
    }

    function getExpiryDateObject(subscription) {
        if (subscription && subscription.expiresAt) {
            const configuredExpiry = new Date(subscription.expiresAt);
            if (!Number.isNaN(configuredExpiry.getTime())) {
                return configuredExpiry;
            }
        }

        const start = new Date(subscription && subscription.subscribedAt);
        if (Number.isNaN(start.getTime())) {
            return null;
        }

        const expiry = new Date(start);
        expiry.setDate(expiry.getDate() + getDurationDays(subscription));
        return expiry;
    }

    function isSubscriptionStillActive(subscription) {
        if (!subscription) {
            return false;
        }
        const status = String(subscription.status || "active").toLowerCase();
        if (status !== "active") {
            return false;
        }

        const expiry = getExpiryDateObject(subscription);
        if (!expiry) {
            return false;
        }

        return new Date() < expiry;
    }

    function getExpiryDate(subscription) {
        const expiry = getExpiryDateObject(subscription);
        if (!expiry) {
            return "N/A";
        }
        return formatDate(expiry.toISOString());
    }

    function buildInvoiceData(customer, subscription, chefName, displayPrice) {
        const mrpFromSubscription = Number(subscription && subscription.mrpAmount);
        const mrpFromCatalog = Number(displayPrice);
        const mrp = Number.isFinite(mrpFromSubscription) && mrpFromSubscription > 0
            ? mrpFromSubscription
            : (Number.isFinite(mrpFromCatalog) && mrpFromCatalog > 0 ? mrpFromCatalog : 0);

        const gstIncluded = Number(subscription && subscription.gstIncludedAmount);
        const handlingFee = Number(subscription && subscription.handlingFee);
        const platformFee = Number(subscription && subscription.platformFee);
        const discount = Number(subscription && subscription.discountAmount);
        const totalFromSubscription = Number(subscription && (subscription.totalAmount || subscription.amount));
        const computedTotal = mrp + (Number.isFinite(handlingFee) ? handlingFee : 0) + (Number.isFinite(platformFee) ? platformFee : 0) - (Number.isFinite(discount) ? discount : 0);
        const totalPrice = Number.isFinite(totalFromSubscription) && totalFromSubscription > 0
            ? totalFromSubscription
            : Number(computedTotal.toFixed(2));

        const startDate = subscription && subscription.subscribedAt ? new Date(subscription.subscribedAt) : new Date();
        const expiryDate = getExpiryDateObject(subscription) || new Date(startDate);
        const invoiceId = subscription && subscription.invoiceId
            ? String(subscription.invoiceId)
            : ("INV-" + String(subscription && subscription.id ? subscription.id : Date.now()));

        return {
            invoiceId: invoiceId,
            customerName: customer && customer.name ? customer.name : "Customer",
            serviceName: "HomeChef Subscription",
            chefName: chefName || "HomeChef",
            mrp: mrp,
            gstIncluded: Number.isFinite(gstIncluded) ? gstIncluded : Number((mrp - (mrp / (1 + GST_RATE))).toFixed(2)),
            handlingFee: Number.isFinite(handlingFee) ? handlingFee : 0,
            platformFee: Number.isFinite(platformFee) ? platformFee : 0,
            discount: Number.isFinite(discount) ? discount : 250,
            gstRatePercent: 18,
            totalPrice: totalPrice,
            startDate: startDate,
            expiryDate: expiryDate,
            durationDays: getDurationDays(subscription)
        };
    }

    function buildInvoiceHtml(invoiceData) {
        return ""
            + '<div class="invoice-meta">'
            + '<p><strong>Invoice ID:</strong> ' + escapeHtml(invoiceData.invoiceId) + '</p>'
            + '<p><strong>Customer Name:</strong> ' + escapeHtml(invoiceData.customerName) + '</p>'
            + '<p><strong>Service Name:</strong> ' + escapeHtml(invoiceData.serviceName) + '</p>'
            + '<p><strong>HomeChef:</strong> ' + escapeHtml(invoiceData.chefName) + '</p>'
            + '<p><strong>Subscription Start Date:</strong> ' + escapeHtml(formatDate(invoiceData.startDate.toISOString())) + '</p>'
            + '<p><strong>Subscription Expiry Date:</strong> ' + escapeHtml(formatDate(invoiceData.expiryDate.toISOString())) + '</p>'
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
            + '</tbody></table></div>'
            + '<div class="invoice-total"><p>Total Payable: ' + escapeHtml(formatCurrency(invoiceData.totalPrice)) + '</p></div>'
            + '<p class="invoice-note">This invoice remains visible until your subscription plan expires.</p>';
    }

    function hideInvoice() {
        if (!invoiceSection || !invoiceContent) {
            return;
        }
        invoiceSection.hidden = true;
        invoiceContent.innerHTML = "";
    }

    function renderInvoice(invoiceData) {
        if (!invoiceSection || !invoiceContent) {
            return;
        }
        invoiceContent.innerHTML = buildInvoiceHtml(invoiceData);
        invoiceSection.hidden = false;
    }

    async function downloadInvoicePdf() {
        if (!invoiceContent || !invoiceContent.innerHTML.trim()) {
            return;
        }

        const key = "uthInvoicePdf_" + String(currentSubscriptionId || "latest");
        const fileName = "invoice-" + String(currentSubscriptionId || Date.now()) + ".pdf";

        if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
            // Fallback: keep data in localStorage and open print dialog if PDF libs are unavailable.
            try {
                localStorage.setItem("uthInvoiceHtml_" + String(currentSubscriptionId || "latest"), invoiceContent.innerHTML);
            } catch (error) {
                console.error("Unable to save invoice HTML in localStorage", error);
            }

            const printWindow = window.open("", "_blank", "width=900,height=700");
            if (!printWindow) {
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
            return;
        }

        try {
            const canvas = await window.html2canvas(invoiceContent, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff"
            });
            const image = canvas.toDataURL("image/png");
            const jsPDF = window.jspdf.jsPDF;
            const pdf = new jsPDF("p", "pt", "a4");
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 24;
            const maxWidth = pageWidth - margin * 2;
            const imageRatio = canvas.height / canvas.width;
            const imageHeight = maxWidth * imageRatio;

            if (imageHeight <= (pageHeight - margin * 2)) {
                pdf.addImage(image, "PNG", margin, margin, maxWidth, imageHeight);
            } else {
                const pageCanvas = document.createElement("canvas");
                const pageContext = pageCanvas.getContext("2d");
                const printableHeightPx = Math.floor(canvas.width * ((pageHeight - margin * 2) / maxWidth));
                pageCanvas.width = canvas.width;
                pageCanvas.height = printableHeightPx;

                let renderedHeight = 0;
                while (renderedHeight < canvas.height) {
                    pageContext.clearRect(0, 0, pageCanvas.width, pageCanvas.height);
                    pageContext.drawImage(
                        canvas,
                        0,
                        renderedHeight,
                        canvas.width,
                        printableHeightPx,
                        0,
                        0,
                        pageCanvas.width,
                        pageCanvas.height
                    );
                    const pageImage = pageCanvas.toDataURL("image/png");
                    const drawHeight = Math.min(pageHeight - margin * 2, (printableHeightPx / canvas.width) * maxWidth);
                    pdf.addImage(pageImage, "PNG", margin, margin, maxWidth, drawHeight);
                    renderedHeight += printableHeightPx;
                    if (renderedHeight < canvas.height) {
                        pdf.addPage();
                    }
                }
            }

            try {
                localStorage.setItem(key, pdf.output("datauristring"));
                localStorage.setItem("uthLatestInvoicePdfKey", key);
            } catch (storageError) {
                console.error("Unable to store PDF in localStorage", storageError);
            }

            pdf.save(fileName);
        } catch (error) {
            console.error("PDF generation failed", error);
        }
    }

    function getCatalogMap() {
        const catalog = typeof getHomeChefCatalog === "function" ? getHomeChefCatalog() : [];
        const map = {};
        catalog.forEach(function (item) {
            map[String(item.id)] = item;
        });
        return map;
    }

    function getChefPlanById(chefId) {
        if (typeof getChefMealPlan !== "function") {
            return null;
        }
        return getChefMealPlan(chefId);
    }

    function getChefPlanDraftById(chefId) {
        if (typeof getChefMealPlanDraft !== "function") {
            return null;
        }
        return getChefMealPlanDraft(chefId);
    }

    function pickLatestPlan(savedPlan, draftPlan) {
        if (!savedPlan && !draftPlan) {
            return null;
        }
        if (!savedPlan) {
            return draftPlan;
        }
        if (!draftPlan) {
            return savedPlan;
        }

        const savedUpdatedAt = new Date(savedPlan.updatedAt || 0).getTime();
        const draftUpdatedAt = new Date(draftPlan.updatedAt || 0).getTime();
        return draftUpdatedAt > savedUpdatedAt ? draftPlan : savedPlan;
    }

    function resolveChefSubscriptionData(subscription, catalogMap) {
        const chefId = String(subscription.chefId);
        const catalogChef = catalogMap[chefId] || {};
        const savedMealPlan = getChefPlanById(subscription.chefId) || null;
        const draftMealPlan = getChefPlanDraftById(subscription.chefId) || null;
        const latestMealPlan = pickLatestPlan(savedMealPlan, draftMealPlan) || {};
        const chefRecord = typeof getChefById === "function" ? getChefById(subscription.chefId) : null;

        const mealPlanFestivals = Array.isArray(latestMealPlan.festivalMeals) ? latestMealPlan.festivalMeals : [];
        const catalogFestivals = Array.isArray(catalogChef.festivalMeals) ? catalogChef.festivalMeals : [];

        // Always prefer the latest festival rows saved by HomeChef meal planner.
        const resolvedFestivals = mealPlanFestivals.length ? mealPlanFestivals : catalogFestivals;

        const normalizedFestivals = resolvedFestivals.map(function (item) {
            const festivalName = item && (item.festivalName || item.name) ? (item.festivalName || item.name) : "";
            const specialFood = item && (item.specialFood || item.food) ? (item.specialFood || item.food) : "";
            return {
                festivalName: String(festivalName || "").trim(),
                specialFood: String(specialFood || "").trim()
            };
        }).filter(function (item) {
            return item.festivalName || item.specialFood;
        });

        return {
            chefName: catalogChef.chefName || latestMealPlan.chefName || (chefRecord && chefRecord.name) || "HomeChef",
            subscriptionPrice: Number(catalogChef.subscriptionPrice) || Number(subscription.amount) || 0,
            weeklyPlan: latestMealPlan.weeklyPlan || catalogChef.weeklyPlan || {},
            deliveryTimings: latestMealPlan.deliveryTimings || catalogChef.deliveryTimings || {},
            festivalMeals: normalizedFestivals
        };
    }

    function formatTimeLabel(value) {
        const raw = String(value || "").trim();
        if (!raw || !raw.includes(":")) {
            return "-";
        }

        const parts = raw.split(":");
        const hour = Number(parts[0]);
        const minute = Number(parts[1]);
        if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
            return "-";
        }

        const period = hour >= 12 ? "PM" : "AM";
        const normalizedHour = hour % 12 === 0 ? 12 : hour % 12;
        const paddedMinute = String(minute).padStart(2, "0");
        return String(normalizedHour) + ":" + paddedMinute + " " + period;
    }

    function createWeeklyRows(weeklyPlan) {
        return DAYS.map(function (day) {
            const dayPlan = weeklyPlan && weeklyPlan[day]
                ? weeklyPlan[day]
                : { breakfast: "-", lunch: "-", dinner: "-" };

            return ""
                + "<tr>"
                + "<td><strong>" + escapeHtml(day) + "</strong></td>"
                + "<td>" + escapeHtml(dayPlan.breakfast || "-") + "</td>"
                + "<td>" + escapeHtml(dayPlan.lunch || "-") + "</td>"
                + "<td>" + escapeHtml(dayPlan.dinner || "-") + "</td>"
                + "</tr>";
        }).join("");
    }

    function createFestivalRows(festivalMeals) {
        if (!Array.isArray(festivalMeals) || !festivalMeals.length) {
            return "<tr><td colspan=\"2\">No festival special food added by this HomeChef.</td></tr>";
        }

        return festivalMeals.map(function (item) {
            const name = item && item.festivalName ? item.festivalName : "Festival";
            const food = item && item.specialFood ? item.specialFood : "-";
            return ""
                + "<tr>"
                + "<td>" + escapeHtml(name) + "</td>"
                + "<td>" + escapeHtml(food) + "</td>"
                + "</tr>";
        }).join("");
    }

    function createDeliveryTimingRows(deliveryTimings) {
        const hasAnyTiming = DAYS.some(function (day) {
            const dayTiming = deliveryTimings && deliveryTimings[day] ? deliveryTimings[day] : null;
            if (!dayTiming) {
                return false;
            }
            return Boolean(dayTiming.breakfast || dayTiming.lunch || dayTiming.dinner);
        });

        if (!hasAnyTiming) {
            return "<tr><td colspan=\"4\">No delivery timings added by this HomeChef.</td></tr>";
        }

        return DAYS.map(function (day) {
            const dayTiming = deliveryTimings && deliveryTimings[day]
                ? deliveryTimings[day]
                : { breakfast: "", lunch: "", dinner: "" };

            return ""
                + "<tr>"
                + "<td><strong>" + escapeHtml(day) + "</strong></td>"
                + "<td>" + escapeHtml(formatTimeLabel(dayTiming.breakfast)) + "</td>"
                + "<td>" + escapeHtml(formatTimeLabel(dayTiming.lunch)) + "</td>"
                + "<td>" + escapeHtml(formatTimeLabel(dayTiming.dinner)) + "</td>"
                + "</tr>";
        }).join("");
    }

    function renderSubscriptions() {
        if (!pageMessage || !subscriptionList) {
            return;
        }

        const customer = getCurrentCustomer();
        if (!customer) {
            pageMessage.textContent = "Please login as a customer to view your subscriptions.";
            subscriptionList.innerHTML = "<div class=\"empty-box\">No subscription data available.</div>";
            currentInvoiceData = null;
            currentSubscriptionId = "";
            hideInvoice();
            return;
        }

        const subscriptions = typeof getSubscriptionsByCustomerId === "function"
            ? getSubscriptionsByCustomerId(customer.id)
            : [];

        if (!subscriptions.length) {
            pageMessage.textContent = "No active subscriptions found for " + customer.name + ".";
            subscriptionList.innerHTML = "<div class=\"empty-box\">Subscribe to a HomeChef from the Tiffin Services page to view details here.</div>";
            currentInvoiceData = null;
            currentSubscriptionId = "";
            hideInvoice();
            return;
        }

        const catalogMap = getCatalogMap();
        const sortedSubscriptions = subscriptions.slice().sort(function (a, b) {
            const aActive = isSubscriptionStillActive(a) ? 1 : 0;
            const bActive = isSubscriptionStillActive(b) ? 1 : 0;
            if (aActive !== bActive) {
                return bActive - aActive;
            }
            return new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0);
        });

        const activeCount = sortedSubscriptions.filter(function (item) {
            return isSubscriptionStillActive(item);
        }).length;

        pageMessage.textContent = "Showing " + String(sortedSubscriptions.length) + " subscription" + (sortedSubscriptions.length > 1 ? "s" : "") + " (" + String(activeCount) + " active).";
        hideInvoice();
        currentInvoiceData = null;
        currentSubscriptionId = "";

        subscriptionList.innerHTML = sortedSubscriptions.map(function (subscription) {
            const planData = resolveChefSubscriptionData(subscription, catalogMap);
            const chefName = planData.chefName;
            const planName = subscription.planName || "Standard Monthly";
            const subscribedAt = formatDate(subscription.subscribedAt);
            const expiryDate = getExpiryDate(subscription);
            const isApproved = isSubscriptionApproved(subscription);
            const isActive = isSubscriptionStillActive(subscription);
            const rawStatus = String(subscription.status || "").toLowerCase();
            const statusLabel = rawStatus === "pending_approval"
                ? "PENDING APPROVAL"
                : (isActive ? "ACTIVE" : "INACTIVE");

            if (!isActive && String(subscription.status || "").toLowerCase() === "active" && typeof updateSubscription === "function") {
                updateSubscription(subscription.id, {
                    status: "inactive",
                    expiresAt: getExpiryDateObject(subscription) ? getExpiryDateObject(subscription).toISOString() : subscription.expiresAt
                });
            }

            return ""
                + "<article class=\"subscription-card\" data-subscription-id=\"" + escapeHtml(subscription.id) + "\">"
                + "<div class=\"card-head\">"
                + "<h2>" + escapeHtml(chefName) + "</h2>"
                + "<p class=\"status-pill\">Status: " + escapeHtml(statusLabel) + "</p>"
                + "</div>"
                + "<div class=\"details-grid\">"
                + "<p class=\"detail-item\"><strong>Subscription Plan:</strong> " + escapeHtml(planName) + "</p>"
                + "<p class=\"detail-item\"><strong>Subscription Date:</strong> " + escapeHtml(subscribedAt) + "</p>"
                + "<p class=\"detail-item\"><strong>Expiry Date:</strong> " + escapeHtml(expiryDate) + "</p>"
                + "<p class=\"detail-item\"><strong>HomeChef Name:</strong> " + escapeHtml(chefName) + "</p>"
                + "</div>"
                + (isApproved && isActive
                    ? '<div class="invoice-actions"><button type="button" class="view-invoice-btn" data-action="view-invoice" data-subscription-id="' + escapeHtml(subscription.id) + '">View Invoice</button></div>'
                    : '<div class="invoice-actions"><button type="button" class="view-invoice-btn" disabled>Invoice unlocks after HomeChef accepts</button></div>')
                + "<h3 class=\"block-title\">Weekly Meal Plan Table</h3>"
                + "<div class=\"table-wrap\">"
                + "<table class=\"planner-table\" aria-label=\"Weekly meal plan\">"
                + "<thead><tr><th>Day</th><th>Breakfast</th><th>Lunch</th><th>Dinner</th></tr></thead>"
                + "<tbody>" + createWeeklyRows(planData.weeklyPlan) + "</tbody>"
                + "</table>"
                + "</div>"
                + "<h3 class=\"block-title\">Daily Delivery Timing Table</h3>"
                + "<div class=\"table-wrap\">"
                + "<table class=\"planner-table\" aria-label=\"Daily delivery timing table\">"
                + "<thead><tr><th>Day</th><th>Breakfast Time</th><th>Lunch Time</th><th>Dinner Time</th></tr></thead>"
                + "<tbody>" + createDeliveryTimingRows(planData.deliveryTimings) + "</tbody>"
                + "</table>"
                + "</div>"
                + "<h3 class=\"block-title\">Festival Special Food Table</h3>"
                + "<div class=\"table-wrap\">"
                + "<table class=\"planner-table\" aria-label=\"Festival special food table\">"
                + "<thead><tr><th>Festival Name</th><th>Special Food</th></tr></thead>"
                + "<tbody>" + createFestivalRows(planData.festivalMeals) + "</tbody>"
                + "</table>"
                + "</div>"
                + "<h3 class=\"block-title\">Feedback</h3>"
                + "<div class=\"issue-box\">"
                + "<label class=\"issue-label\" for=\"issueInput-" + escapeHtml(subscription.id) + "\">Write your feedback for this HomeChef</label>"
                + "<textarea id=\"issueInput-" + escapeHtml(subscription.id) + "\" class=\"issue-input\" rows=\"4\" placeholder=\"Describe your issue here...\"></textarea>"
                + "<div class=\"issue-actions\">"
                + "<button type=\"button\" class=\"view-invoice-btn\" data-action=\"submit-feedback\" data-subscription-id=\"" + escapeHtml(subscription.id) + "\">Submit Feedback</button>"
                + "</div>"
                + "<p class=\"issue-message\" aria-live=\"polite\"></p>"
                + "</div>"
                + "</article>";
        }).join("");

        subscriptionList.onclick = function (event) {
            const actionButton = event.target.closest("button[data-action]");
            if (!actionButton) {
                return;
            }

            const action = actionButton.getAttribute("data-action");
            const subscriptionId = actionButton.getAttribute("data-subscription-id");
            const targetSubscription = sortedSubscriptions.find(function (item) {
                return String(item.id) === String(subscriptionId);
            });
            if (!targetSubscription) {
                return;
            }

            const targetCard = actionButton.closest(".subscription-card");
            if (!targetCard) {
                return;
            }

            const targetPlanData = resolveChefSubscriptionData(targetSubscription, catalogMap);
            const targetChefName = targetPlanData.chefName;

            if (action === "view-invoice") {
                if (!isSubscriptionApproved(targetSubscription)) {
                    alert("Invoice is locked until HomeChef accepts your subscription.");
                    return;
                }

                currentInvoiceData = buildInvoiceData(customer, targetSubscription, targetChefName, targetPlanData.subscriptionPrice);
                currentSubscriptionId = targetSubscription.id;
                renderInvoice(currentInvoiceData);
                invoiceSection.scrollIntoView({ behavior: "smooth", block: "start" });
                return;
            }

            if (action === "submit-feedback") {
                const issueInput = targetCard.querySelector(".issue-input");
                const issueMessage = targetCard.querySelector(".issue-message");
                if (!issueInput || !issueMessage) {
                    return;
                }

                const text = issueInput.value.trim();
                if (!text) {
                    issueMessage.textContent = "Please enter your feedback before submitting.";
                    issueMessage.classList.remove("success");
                    issueMessage.classList.add("error");
                    return;
                }

                let result = null;
                if (typeof raiseComplaint === "function") {
                    result = raiseComplaint(customer.id, customer.name, targetSubscription.chefId, targetChefName, text);
                }

                if (!result || !result.success) {
                    issueMessage.textContent = (result && result.message) || "Unable to submit feedback. Please try again.";
                    issueMessage.classList.remove("success");
                    issueMessage.classList.add("error");
                    return;
                }

                issueInput.value = "";
                issueMessage.textContent = "Feedback submitted successfully. Your HomeChef will see it.";
                issueMessage.classList.remove("error");
                issueMessage.classList.add("success");
            }
        };
    }

    if (downloadInvoiceBtn) {
        downloadInvoiceBtn.addEventListener("click", downloadInvoicePdf);
    }

    const currentCustomer = getCurrentCustomer();
    if (currentCustomer) {
        consumeCustomerNotifications(currentCustomer.id);
    }

    window.addEventListener("focus", function () {
        const customer = getCurrentCustomer();
        if (customer) {
            consumeCustomerNotifications(customer.id);
        }
        renderSubscriptions();
    });

    renderSubscriptions();
})();
