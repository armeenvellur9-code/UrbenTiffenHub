const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const weeklyTableBody = document.getElementById("weeklyTableBody");
const deliveryTimingTableBody = document.getElementById("deliveryTimingTableBody");
const festivalTableBody = document.getElementById("festivalTableBody");
const formMessage = document.getElementById("formMessage");
const savedPlanMeta = document.getElementById("savedPlanMeta");
const savedWeeklyCards = document.getElementById("savedWeeklyCards");
const savedEmptyState = document.getElementById("savedEmptyState");
const saveMealPlanBtn = document.getElementById("saveMealPlanBtn");
const updateMealPlanBtn = document.getElementById("updateMealPlanBtn");
const deleteMealPlanBtn = document.getElementById("deleteMealPlanBtn");
const addFestivalRowBtn = document.getElementById("addFestivalRowBtn");
const logoutBtn = document.getElementById("logoutBtn");
const standardFeeInput = document.getElementById("standardFee");
const chefHeroImageInput = document.getElementById("chefHeroImage");
const chefHeroPreview = document.getElementById("chefHeroPreview");
const chefImageHint = document.getElementById("chefImageHint");
const saveSpinner = document.getElementById("saveSpinner");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const navItems = document.querySelectorAll(".nav-item");
const mealSection = document.getElementById("mealSection");
const ordersSection = document.getElementById("ordersSection");
const sectionSubtitle = document.getElementById("sectionSubtitle");
const ordersTableBody = document.getElementById("ordersTableBody");
const complaintTableBody = document.getElementById("complaintTableBody");
const viewAllOrdersBtn = document.getElementById("viewAllOrdersBtn");

const INITIAL_ORDERS_VISIBLE = 5;

let hasDraftChanges = false;
let draftTimerId = null;
let festivalSyncTimerId = null;
const DEFAULT_CHEF_IMAGE = "";
let currentChefImageValue = DEFAULT_CHEF_IMAGE;
let isShowingAllOrders = false;

function normalizeStatus(status) {
	const text = String(status || "").toLowerCase();
	if (text === "pending") return "pending";
	if (text === "accepted" || text === "preparing") return "accepted";
	if (text === "delivered") return "delivered";
	if (text === "rejected") return "pending";
	return "pending";
}

function prettyStatus(status) {
	const normalized = normalizeStatus(status);
	if (normalized === "accepted") return "Accepted";
	if (normalized === "delivered") return "Delivered";
	return "Pending";
}

function getSubscriptionDate(order) {
	const source = order && (order.orderDate || order.createdAt) ? (order.orderDate || order.createdAt) : null;
	if (!source) {
		return "-";
	}
	const date = new Date(source);
	if (Number.isNaN(date.getTime())) {
		return "-";
	}
	return date.toLocaleDateString("en-IN");
}

function getExpiryDate(order) {
	const source = order && (order.orderDate || order.createdAt) ? (order.orderDate || order.createdAt) : null;
	if (!source) {
		return "-";
	}
	const startDate = new Date(source);
	if (Number.isNaN(startDate.getTime())) {
		return "-";
	}
	startDate.setDate(startDate.getDate() + 30);
	return startDate.toLocaleDateString("en-IN");
}

function showSection(targetId) {
	const isMeal = targetId === "mealSection";
	mealSection.classList.toggle("is-active", isMeal);
	ordersSection.classList.toggle("is-active", !isMeal);

	navItems.forEach(function (item) {
		item.classList.toggle("active", item.dataset.target === targetId);
	});

	sectionSubtitle.textContent = isMeal
		? "Plan breakfast, lunch, and dinner for the full week and publish festival specials."
		: "Review incoming orders, accept requests, and mark deliveries in one place.";
}

function getChefOrders(chefId) {
	const allOrders = typeof getOrders === "function" ? getOrders() : [];
	return allOrders.filter(function (order) {
		const belongsToChef = String(order.chefId || "") === String(chefId);
		const isOpenPending = normalizeStatus(order.status) === "pending" && (!order.chefId || order.chefName === "Not Assigned");
		return belongsToChef || isOpenPending;
	}).sort(function (a, b) {
		return (b.createdAt || 0) - (a.createdAt || 0);
	});
}

function formatAddressLine(parts) {
	const segments = parts.filter(function (value) {
		return String(value || "").trim();
	});
	return segments.length ? segments.join(", ") : "Not provided";
}

function getDefaultDeliveryAddressByCustomerId(customerId) {
	if (!customerId) {
		return "Not provided";
	}

	try {
		const scopedAddressKey = "uthProfileAddresses:" + String(customerId);
		const scopedAddressValue = localStorage.getItem(scopedAddressKey);
		const storedAddresses = scopedAddressValue ? JSON.parse(scopedAddressValue) : [];

		if (Array.isArray(storedAddresses) && storedAddresses.length) {
			const defaultAddress = storedAddresses.find(function (item) {
				return !!(item && item.isDefault);
			}) || storedAddresses[0];

			if (defaultAddress) {
				return formatAddressLine([
					defaultAddress.house,
					defaultAddress.street,
					defaultAddress.city,
					defaultAddress.state,
					defaultAddress.pincode
				]);
			}
		}
	} catch (error) {
		// Continue with customer-address fallback.
	}

	const customer = typeof getCustomerById === "function" ? getCustomerById(customerId) : null;
	if (customer && customer.address) {
		return formatAddressLine([
			customer.address.house,
			customer.address.area,
			customer.address.city || customer.address.district,
			customer.address.state,
			customer.address.pincode
		]);
	}

	return "Not provided";
}

function getLatestCustomerRecord(customerId) {
	if (!customerId) {
		return null;
	}

	if (typeof getCustomerById === "function") {
		const fromCollection = getCustomerById(customerId);
		if (fromCollection) {
			return fromCollection;
		}
	}

	try {
		const customers = JSON.parse(localStorage.getItem("uthCustomers")) || [];
		return customers.find(function (item) {
			return String(item.id) === String(customerId);
		}) || null;
	} catch (error) {
		return null;
	}
}

function getCustomerDisplayName(order) {
	const customer = getLatestCustomerRecord(order && order.customerId);
	return (customer && customer.name) || (order && order.customerName) || "N/A";
}

function renderOrders(chef) {
	if (!ordersTableBody) {
		return;
	}

	const chefOrders = getChefOrders(chef.id);
	const visibleOrders = isShowingAllOrders ? chefOrders : chefOrders.slice(0, INITIAL_ORDERS_VISIBLE);
	ordersTableBody.innerHTML = "";

	if (!chefOrders.length) {
		ordersTableBody.innerHTML = '<tr><td colspan="8" class="orders-empty">No orders available.</td></tr>';
		if (viewAllOrdersBtn) {
			viewAllOrdersBtn.hidden = true;
		}
		return;
	}

	if (viewAllOrdersBtn) {
		viewAllOrdersBtn.hidden = isShowingAllOrders || chefOrders.length <= INITIAL_ORDERS_VISIBLE;
	}

	visibleOrders.forEach(function (order) {
		const statusClass = normalizeStatus(order.status);
		const deliveryAddress = getDefaultDeliveryAddressByCustomerId(order.customerId);
		const customerName = getCustomerDisplayName(order);
		const row = document.createElement("tr");
		row.innerHTML = ""
			+ "<td>" + customerName + "</td>"
			+ "<td>" + (order.foodItem || "Meal Plan") + "</td>"
			+ "<td>" + deliveryAddress + "</td>"
			+ "<td>" + (order.paymentMode || "N/A") + "</td>"
			+ "<td>" + getSubscriptionDate(order) + "</td>"
			+ "<td>" + getExpiryDate(order) + "</td>"
			+ '<td><span class="status-pill ' + statusClass + '">' + prettyStatus(order.status) + "</span></td>"
			+ '<td><div class="order-actions">'
			+ '<button type="button" class="btn btn-secondary" data-action="accept-order" data-order-id="' + order.id + '">Accept</button>'
			+ '<button type="button" class="btn btn-danger" data-action="reject-order" data-order-id="' + order.id + '">Reject</button>'
			+ "</div></td>";
		ordersTableBody.appendChild(row);
	});
}

function getChefComplaints(chefId) {
	if (typeof getComplaintsByChefId === "function") {
		return getComplaintsByChefId(chefId);
	}
	return [];
}

function renderComplaints(chef) {
	if (!complaintTableBody) {
		return;
	}

	const complaints = getChefComplaints(chef.id).sort(function (a, b) {
		return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
	});

	complaintTableBody.innerHTML = "";

	if (!complaints.length) {
		complaintTableBody.innerHTML = '<tr><td colspan="4" class="orders-empty">No complaints yet.</td></tr>';
		return;
	}

	complaints.forEach(function (item) {
		const row = document.createElement("tr");
		const createdAt = item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN") : "-";
		row.innerHTML = ""
			+ "<td>" + (item.customerName || "Customer") + "</td>"
			+ "<td>" + (item.issue || "-") + "</td>"
			+ "<td>" + (item.status || "Open") + "</td>"
			+ "<td>" + createdAt + "</td>";
		complaintTableBody.appendChild(row);
	});
}

function saveOrders(orders) {
	localStorage.setItem("uthOrders", JSON.stringify(orders));
}

function addCustomerNotification(customerId, message) {
	if (!customerId || !message) {
		return;
	}

	const key = "uthCustomerNotifications:" + String(customerId);
	let existing = [];
	try {
		existing = JSON.parse(localStorage.getItem(key)) || [];
	} catch (error) {
		existing = [];
	}

	existing.unshift({
		id: "NOTIF-" + Date.now(),
		message: String(message),
		createdAt: new Date().toISOString(),
		read: false
	});

	localStorage.setItem(key, JSON.stringify(existing));
}

function markSubscriptionApprovedFromOrder(order) {
	if (!order || typeof getSubscriptionsByCustomerId !== "function" || typeof updateSubscription !== "function") {
		return;
	}

	const customerId = order.customerId;
	const chefId = order.chefId;
	if (!customerId || !chefId) {
		return;
	}

	const subscriptions = getSubscriptionsByCustomerId(customerId) || [];
	let target = null;

	target = subscriptions.find(function (item) {
		return String(item.orderId || "") === String(order.id)
			&& String(item.chefId) === String(chefId)
			&& String(item.status || "").toLowerCase() === "pending_approval";
	});

	if (!target) {
		target = subscriptions
			.filter(function (item) {
				return String(item.chefId) === String(chefId)
					&& String(item.status || "").toLowerCase() === "pending_approval";
			})
			.sort(function (a, b) {
				return new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0);
			})[0] || null;
	}

	if (!target) {
		return;
	}

	updateSubscription(target.id, {
		status: "active",
		approvedAt: new Date().toISOString()
	});

	addCustomerNotification(customerId, "Your subscription for " + (order.foodItem || "HomeChef plan") + " has been accepted. Invoice is now available.");
}

function handleOrderAction(orderId, action, chef) {
	const orders = typeof getOrders === "function" ? getOrders() : [];
	const order = orders.find(function (item) {
		return String(item.id) === String(orderId);
	});

	if (!order) {
		setMessage("Order not found.", "error");
		return;
	}

	if (action === "accept-order") {
		order.status = "Accepted";
		order.chefId = chef.id;
		order.chefName = chef.name || "HomeChef";
		if (String(order.foodItem || "").toLowerCase().includes("subscription")) {
			markSubscriptionApprovedFromOrder(order);
		}
		setMessage("Order accepted.", "success");
	}

	if (action === "reject-order") {
		order.status = "Pending";
		order.chefId = null;
		order.chefName = "Not Assigned";
		setMessage("Order rejected and moved back to pending.", "success");
	}

	saveOrders(orders);
	renderOrders(chef);
}

function bindSidebarNavigation(chef) {
	navItems.forEach(function (item) {
		item.addEventListener("click", function () {
			showSection(item.dataset.target);
			if (item.dataset.target === "ordersSection") {
				renderOrders(chef);
				renderComplaints(chef);
			}
			if (window.innerWidth <= 760) {
				sidebar.classList.remove("open");
			}
		});
	});

	if (menuToggle) {
		menuToggle.addEventListener("click", function () {
			sidebar.classList.toggle("open");
		});
	}

	document.addEventListener("click", function (event) {
		if (window.innerWidth > 760) {
			return;
		}
		if (!sidebar.classList.contains("open")) {
			return;
		}
		if (sidebar.contains(event.target) || (menuToggle && menuToggle.contains(event.target))) {
			return;
		}
		sidebar.classList.remove("open");
	});

	if (ordersTableBody) {
		ordersTableBody.addEventListener("click", function (event) {
			const actionButton = event.target.closest("button[data-action]");
			if (!actionButton) {
				return;
			}
			const orderId = actionButton.dataset.orderId;
			const action = actionButton.dataset.action;
			handleOrderAction(orderId, action, chef);
		});
	}
}

function getCurrentChef() {
	try {
		const currentChef = JSON.parse(localStorage.getItem("currentChef")) || null;
		if (currentChef && currentChef.id) {
			return currentChef;
		}

		const legacyChefId = localStorage.getItem("currentChefId");
		if (!legacyChefId) {
			return null;
		}

		const chefs = typeof getChefs === "function" ? getChefs() : [];
		const chef = chefs.find(function (item) {
			return String(item.id) === String(legacyChefId);
		});

		if (!chef) {
			return null;
		}

		const normalizedChef = {
			id: chef.id,
			name: chef.name || localStorage.getItem("currentChefName") || "HomeChef",
			email: chef.email || "",
			phone: chef.phone || "",
			location: chef.location || "",
			role: "chef"
		};

		localStorage.setItem("currentChef", JSON.stringify(normalizedChef));
		return normalizedChef;
	} catch (error) {
		return null;
	}
}

function enforceChefAuth() {
	const chef = getCurrentChef();
	const isLoggedIn = sessionStorage.getItem("uthLoggedIn") === "true";
	const role = sessionStorage.getItem("role");
	if (!chef || !chef.id || !isLoggedIn || role !== "homechef") {
		window.location.replace("HomeChefLogin.html");
		return null;
	}
	return chef;
}

function decorateHeaderIcons() {
	const mealHeaderCells = document.querySelectorAll(".planner-table thead tr:first-child th");
	if (mealHeaderCells.length >= 4) {
		mealHeaderCells[1].textContent = "Breakfast 🍳";
		mealHeaderCells[2].textContent = "Lunch 🍛";
		mealHeaderCells[3].textContent = "Dinner 🍽️";
	}
}

function buildWeeklyRows() {
	weeklyTableBody.innerHTML = "";
	WEEK_DAYS.forEach(function (day) {
		const row = document.createElement("tr");
		row.innerHTML = ""
			+ '<td class="day-label">' + day + "</td>"
			+ '<td><input type="text" data-day="' + day + '" data-meal="breakfast" placeholder="Eg. Poha + Tea"></td>'
			+ '<td><input type="text" data-day="' + day + '" data-meal="lunch" placeholder="Eg. Roti, Dal, Sabzi"></td>'
			+ '<td><input type="text" data-day="' + day + '" data-meal="dinner" placeholder="Eg. Khichdi + Curd"></td>';
		weeklyTableBody.appendChild(row);
	});
}

function buildDeliveryTimingRows() {
	deliveryTimingTableBody.innerHTML = "";
	WEEK_DAYS.forEach(function (day) {
		const row = document.createElement("tr");
		row.innerHTML = ""
			+ '<td class="day-label">' + day + "</td>"
			+ '<td><input type="time" data-time-day="' + day + '" data-time-meal="breakfast"></td>'
			+ '<td><input type="time" data-time-day="' + day + '" data-time-meal="lunch"></td>'
			+ '<td><input type="time" data-time-day="' + day + '" data-time-meal="dinner"></td>';
		deliveryTimingTableBody.appendChild(row);
	});
}

function addFestivalRow(data) {
	const row = document.createElement("tr");
	row.className = "festival-row-enter";
	row.innerHTML = ""
		+ '<td><input type="text" class="festival-name" placeholder="Eg. Diwali" value="' + (((data && data.festivalName) || "").replace(/"/g, "&quot;")) + '"></td>'
		+ '<td><input type="text" class="festival-food" placeholder="Eg. Kaju Katli, Puri, Aloo Dum" value="' + (((data && data.specialFood) || "").replace(/"/g, "&quot;")) + '"></td>'
		+ '<td><button type="button" class="btn btn-danger btn-row-delete" data-action="delete-festival">Delete</button></td>';
	festivalTableBody.appendChild(row);
}

function setMessage(text, type) {
	formMessage.textContent = text;
	formMessage.classList.remove("success", "error");
	if (type) {
		formMessage.classList.add(type);
	}
}

function setSavingState(isSaving) {
	if (saveMealPlanBtn) {
		saveMealPlanBtn.disabled = isSaving;
	}
	if (updateMealPlanBtn) {
		updateMealPlanBtn.disabled = isSaving;
	}
	if (addFestivalRowBtn) {
		addFestivalRowBtn.disabled = isSaving;
	}
	if (deleteMealPlanBtn) {
		deleteMealPlanBtn.disabled = isSaving;
	}
	if (saveSpinner) {
		saveSpinner.classList.toggle("hidden", !isSaving);
	}
}

function collectWeeklyPlan() {
	const weeklyPlan = {};
	weeklyTableBody.querySelectorAll("input[data-day]").forEach(function (input) {
		const day = input.dataset.day;
		const meal = input.dataset.meal;
		if (!weeklyPlan[day]) {
			weeklyPlan[day] = { breakfast: "", lunch: "", dinner: "" };
		}
		weeklyPlan[day][meal] = input.value.trim();
	});
	return weeklyPlan;
}

function collectFestivalMeals() {
	const festivals = [];
	festivalTableBody.querySelectorAll("tr").forEach(function (row) {
		const nameInput = row.querySelector(".festival-name");
		const foodInput = row.querySelector(".festival-food");
		const festivalName = nameInput ? nameInput.value.trim() : "";
		const specialFood = foodInput ? foodInput.value.trim() : "";

		if (festivalName || specialFood) {
			festivals.push({ festivalName: festivalName, specialFood: specialFood });
		}
	});
	return festivals;
}

function collectDeliveryTimings() {
	const deliveryTimings = {};
	deliveryTimingTableBody.querySelectorAll("input[data-time-day]").forEach(function (input) {
		const day = input.dataset.timeDay;
		const meal = input.dataset.timeMeal;
		if (!deliveryTimings[day]) {
			deliveryTimings[day] = { breakfast: "", lunch: "", dinner: "" };
		}
		deliveryTimings[day][meal] = input.value || "";
	});
	return deliveryTimings;
}

function collectSubscriptionFees() {
	return {
		standard: standardFeeInput.value.trim()
	};
}

function isWeeklyPlanComplete(weeklyPlan) {
	return WEEK_DAYS.every(function (day) {
		return !!(weeklyPlan[day] && weeklyPlan[day].breakfast && weeklyPlan[day].lunch && weeklyPlan[day].dinner);
	});
}

function isDeliveryTimingsComplete(deliveryTimings) {
	return WEEK_DAYS.every(function (day) {
		return !!(deliveryTimings[day] && deliveryTimings[day].breakfast && deliveryTimings[day].lunch && deliveryTimings[day].dinner);
	});
}

function validatePlan(weeklyPlan, festivalMeals, subscriptionFees) {
	const hasEmptyMeal = WEEK_DAYS.some(function (day) {
		return !weeklyPlan[day] || !weeklyPlan[day].breakfast || !weeklyPlan[day].lunch || !weeklyPlan[day].dinner;
	});
	if (hasEmptyMeal) {
		return "Enter Full Weakly meal chart";
	}

	const hasInvalidFestival = festivalMeals.some(function (festival) {
		return !festival.festivalName || !festival.specialFood;
	});
	if (hasInvalidFestival) {
		return "Each festival row must contain both festival name and special food.";
	}

	if (!subscriptionFees.standard || Number(subscriptionFees.standard) <= 0) {
		return "Please enter a valid Standard monthly subscription fee greater than 0.";
	}

	return "";
}

function clearPlannerInputs() {
	weeklyTableBody.querySelectorAll("input[data-day]").forEach(function (input) {
		input.value = "";
	});
	deliveryTimingTableBody.querySelectorAll("input[data-time-day]").forEach(function (input) {
		input.value = "";
	});
	festivalTableBody.innerHTML = "";
	addFestivalRow();
	standardFeeInput.value = "";
	if (chefHeroImageInput) {
		chefHeroImageInput.value = "";
	}
	currentChefImageValue = DEFAULT_CHEF_IMAGE;
	setChefImagePreview(DEFAULT_CHEF_IMAGE, true);
}

function fillExistingData(plan) {
	if (!plan || !plan.weeklyPlan) {
		clearPlannerInputs();
		renderSavedWeeklyTable(null);
		return;
	}

	WEEK_DAYS.forEach(function (day) {
		["breakfast", "lunch", "dinner"].forEach(function (meal) {
			const selector = 'input[data-day="' + day + '"][data-meal="' + meal + '"]';
			const input = weeklyTableBody.querySelector(selector);
			if (input && plan.weeklyPlan[day]) {
				input.value = plan.weeklyPlan[day][meal] || "";
			}
		});

		["breakfast", "lunch", "dinner"].forEach(function (meal) {
			const selector = 'input[data-time-day="' + day + '"][data-time-meal="' + meal + '"]';
			const input = deliveryTimingTableBody.querySelector(selector);
			if (input && plan.deliveryTimings && plan.deliveryTimings[day]) {
				input.value = plan.deliveryTimings[day][meal] || "";
			}
		});
	});

	festivalTableBody.innerHTML = "";
	if (plan.festivalMeals && plan.festivalMeals.length) {
		plan.festivalMeals.forEach(function (item) {
			addFestivalRow(item);
		});
	} else {
		addFestivalRow();
	}

	if (plan.subscriptionFees) {
		standardFeeInput.value = plan.subscriptionFees.standard || "";
	}

	if (chefHeroImageInput) {
		chefHeroImageInput.value = "";
		currentChefImageValue = plan.image || DEFAULT_CHEF_IMAGE;
		setChefImagePreview(currentChefImageValue, false);
		setChefImageHint("Upload from your device. Image will be stored locally in your browser.", false);
	}

	renderSavedWeeklyTable(plan);
}

function renderSavedWeeklyTable(plan) {
	savedWeeklyCards.innerHTML = "";

	if (!plan || !plan.weeklyPlan) {
		savedPlanMeta.textContent = "No saved data yet.";
		savedEmptyState.classList.remove("hidden");
		return;
	}

	savedEmptyState.classList.add("hidden");
	WEEK_DAYS.forEach(function (day, index) {
		const dayPlan = plan.weeklyPlan[day] || { breakfast: "-", lunch: "-", dinner: "-" };
		const dayCard = document.createElement("article");
		dayCard.className = "meal-day-card";
		dayCard.style.animationDelay = String(index * 0.04) + "s";
		dayCard.innerHTML = ""
			+ "<h3>" + day + "</h3>"
			+ '<p class="meal-line"><strong>🍳 Breakfast:</strong> ' + (dayPlan.breakfast || "-") + "</p>"
			+ '<p class="meal-line"><strong>🍛 Lunch:</strong> ' + (dayPlan.lunch || "-") + "</p>"
			+ '<p class="meal-line"><strong>🍽️ Dinner:</strong> ' + (dayPlan.dinner || "-") + "</p>";
		savedWeeklyCards.appendChild(dayCard);
	});

	savedPlanMeta.textContent = plan.updatedAt
		? "Last saved: " + new Date(plan.updatedAt).toLocaleString()
		: "Saved data loaded.";
}

function persistDraft(chefId) {
	const chefProfile = collectChefProfile(chefId);
	saveChefMealPlanDraft(chefId, collectWeeklyPlan(), collectFestivalMeals(), collectSubscriptionFees(), chefProfile, collectDeliveryTimings());
}

function collectChefProfile(chefId) {
	const chefs = typeof getChefs === "function" ? getChefs() : [];
	const chef = chefs.find(function (item) {
		return String(item.id) === String(chefId);
	}) || {};

	const safeImage = currentChefImageValue || chef.image || DEFAULT_CHEF_IMAGE;
	return {
		chefName: chef.name || "HomeChef",
		image: safeImage
	};
}

function syncFestivalMealsToPublicViews(chefId) {
	if (typeof getCollection !== "function" || typeof saveCollection !== "function" || typeof updateChefCatalogEntry !== "function") {
		return;
	}

	const chefKey = String(chefId);
	const festivalMeals = collectFestivalMeals();
	const chefProfile = collectChefProfile(chefId);
	const plans = getCollection("uthChefMealPlans") || {};
	const catalog = getCollection("uthChefCatalog") || {};
	const existingPlan = plans[chefKey] || null;
	const existingCatalog = catalog[chefKey] || {};

	if (existingPlan) {
		existingPlan.festivalMeals = festivalMeals;
		existingPlan.updatedAt = new Date().toISOString();
		plans[chefKey] = existingPlan;
		saveCollection("uthChefMealPlans", plans);
	}

	updateChefCatalogEntry(chefId, {
		chefName: (existingPlan && existingPlan.chefName) || existingCatalog.chefName || chefProfile.chefName || "HomeChef",
		image: (existingPlan && existingPlan.image) || existingCatalog.image || chefProfile.image || "",
		subscriptionPrice: (existingPlan && existingPlan.subscriptionFees && Number(existingPlan.subscriptionFees.standard))
			|| Number(existingCatalog.subscriptionPrice)
			|| 4699,
		weeklyPlan: (existingPlan && existingPlan.weeklyPlan) || existingCatalog.weeklyPlan || {},
		festivalMeals: festivalMeals
	});
}

function scheduleFestivalSync(chefId) {
	if (festivalSyncTimerId) {
		clearTimeout(festivalSyncTimerId);
	}
	festivalSyncTimerId = setTimeout(function () {
		syncFestivalMealsToPublicViews(chefId);
	}, 250);
}

function setChefImageHint(message, isError) {
	if (!chefImageHint) {
		return;
	}
	chefImageHint.textContent = message;
	chefImageHint.style.color = isError ? "#aa2e2e" : "";
}

function setChefImagePreview(src, isDefault) {
	if (!chefHeroPreview) {
		return;
	}
	if (src) {
		chefHeroPreview.src = src;
	} else {
		chefHeroPreview.removeAttribute("src");
	}
	if (isDefault) {
		setChefImageHint("Upload from your device. Image will be stored locally in your browser.", false);
	}
}

function handleChefImageUpload(file, chefId) {
	if (!file) {
		setChefImageHint("No new image selected. Keeping previous image.", false);
		return;
	}

	// Use the fileToDataURL function from imageStorage.js
	fileToDataURL(file, function (dataUrl, error) {
		if (error) {
			setChefImageHint(error, true);
			setMessage(error, "error");
			if (chefHeroImageInput) {
				chefHeroImageInput.value = "";
			}
			return;
		}

		// Compress the image
		compressImageData(dataUrl, function (compressedUrl, compressionError) {
			// Save the compressed image immediately to storage
			const saveResult = saveChefHeroImage(chefId, compressedUrl);

			if (!saveResult.success) {
				setChefImageHint(saveResult.message, true);
				setMessage(saveResult.message, "error");
				if (chefHeroImageInput) {
					chefHeroImageInput.value = "";
				}
				return;
			}

			// Update local state for meal plan integration
			currentChefImageValue = compressedUrl;
			setChefImagePreview(currentChefImageValue, false);
			setChefImageHint("Image uploaded and saved successfully! ✓", false);
			setMessage("Hero image saved. It will appear on TiffenServices page.", "success");

			// Mark as changed for draft persistence
			hasDraftChanges = true;
			scheduleDraftSave(chefId);
		});
	});
}

function scheduleDraftSave(chefId) {
	hasDraftChanges = true;
	if (draftTimerId) {
		clearTimeout(draftTimerId);
	}
	draftTimerId = setTimeout(function () {
		persistDraft(chefId);
		setMessage("Draft autosaved.", "success");
	}, 450);
}

function saveOrUpdate(actionType, chefId) {
	const weeklyPlan = collectWeeklyPlan();
	const festivalMeals = collectFestivalMeals();
	const subscriptionFees = collectSubscriptionFees();
	const deliveryTimings = collectDeliveryTimings();
	const chefProfile = collectChefProfile(chefId);

	if (actionType === "save" && (!isWeeklyPlanComplete(weeklyPlan) || !isDeliveryTimingsComplete(deliveryTimings))) {
		alert("Please Fill the Weakly Meal chart and Daily Delivery timing charts Fully");
		setMessage("Please Fill the Weakly Meal chart and Daily Delivery timing charts Fully", "error");
		return;
	}

	const validationMessage = validatePlan(weeklyPlan, festivalMeals, subscriptionFees);

	if (validationMessage) {
		setMessage(validationMessage, "error");
		return;
	}

	setSavingState(true);
	const result = saveChefMealPlan(chefId, weeklyPlan, festivalMeals, subscriptionFees, chefProfile, deliveryTimings);
	setSavingState(false);

	if (!result.success) {
		setMessage(result.message || "Unable to save meal plan.", "error");
		return;
	}

	const updatedPlan = getChefMealPlan(chefId) || {
		chefName: chefProfile.chefName,
		image: chefProfile.image,
		weeklyPlan: weeklyPlan,
		deliveryTimings: deliveryTimings,
		festivalMeals: festivalMeals,
		subscriptionFees: subscriptionFees,
		updatedAt: new Date().toISOString()
	};
	renderSavedWeeklyTable(updatedPlan);
	hasDraftChanges = false;
	if (actionType === "save") {
		alert("Chart Saved");
	}
	setMessage("Meal plan " + (actionType === "save" ? "saved" : "updated") + " successfully.", "success");
}

function handleUpdateClick(chefId) {
	const savedPlan = getChefMealPlan(chefId);
	if (!savedPlan) {
		setMessage("No saved meal plan found. Use Save first.", "error");
		return;
	}

	saveOrUpdate("update", chefId);
}

function handleDeleteSavedPlan(chefId) {
	if (!confirm("Delete your saved meal plan? This action cannot be undone.")) {
		return;
	}

	const result = deleteChefMealPlan(chefId);
	if (!result.success) {
		setMessage(result.message || "Unable to delete saved meal plan.", "error");
		return;
	}

	clearPlannerInputs();
	renderSavedWeeklyTable(null);
	hasDraftChanges = false;
	setMessage("Saved meal plan deleted.", "success");
}

function bindFestivalTableActions(chefId) {
	festivalTableBody.addEventListener("click", function (event) {
		const button = event.target.closest('button[data-action="delete-festival"]');
		if (!button) {
			return;
		}

		const row = button.closest("tr");
		if (row) {
			row.remove();
			hasDraftChanges = true;
			scheduleDraftSave(chefId);
			scheduleFestivalSync(chefId);
		}

		if (!festivalTableBody.children.length) {
			addFestivalRow();
		}
	});
}

function bindDraftTracking(chefId) {
	document.addEventListener("input", function (event) {
		if (!event.target.closest("#weeklyTableBody, #deliveryTimingTableBody, #festivalTableBody, #standardFee, #chefHeroImage")) {
			return;
		}
		scheduleDraftSave(chefId);
		if (event.target.closest("#festivalTableBody")) {
			scheduleFestivalSync(chefId);
		}
	});
}

function init() {
	const chef = enforceChefAuth();
	if (!chef) {
		return;
	}

	decorateHeaderIcons();
	buildWeeklyRows();
	buildDeliveryTimingRows();

	const savedPlan = getChefMealPlan(chef.id);
	const draftPlan = getChefMealPlanDraft(chef.id);
	const useDraft = draftPlan && (!savedPlan || new Date(draftPlan.updatedAt) > new Date(savedPlan.updatedAt));
	fillExistingData(useDraft ? draftPlan : savedPlan);

	if (useDraft) {
		hasDraftChanges = true;
		setMessage("Loaded your latest draft. Click Save or Update to publish it.", "success");
	}

	if (chefHeroImageInput) {
		chefHeroImageInput.addEventListener("change", function () {
			const selectedFile = chefHeroImageInput.files && chefHeroImageInput.files[0];
			handleChefImageUpload(selectedFile, chef.id);
		});
	}

	showSection("mealSection");
	bindSidebarNavigation(chef);
	renderOrders(chef);
	renderComplaints(chef);

	if (viewAllOrdersBtn) {
		viewAllOrdersBtn.addEventListener("click", function () {
			isShowingAllOrders = true;
			renderOrders(chef);
		});
	}

	window.addEventListener("focus", function () {
		renderOrders(chef);
		renderComplaints(chef);
	});

	window.addEventListener("storage", function (event) {
		const changedKey = event && event.key ? String(event.key) : "";
		if (changedKey === "uthCustomers" || changedKey.indexOf("uthProfileAddresses:") === 0 || changedKey === "uthOrders") {
			renderOrders(chef);
			renderComplaints(chef);
		}
	});

	saveMealPlanBtn.addEventListener("click", function () {
		saveOrUpdate("save", chef.id);
	});

	updateMealPlanBtn.addEventListener("click", function () {
		handleUpdateClick(chef.id);
	});

	deleteMealPlanBtn.addEventListener("click", function () {
		handleDeleteSavedPlan(chef.id);
	});

	addFestivalRowBtn.addEventListener("click", function () {
		addFestivalRow();
		hasDraftChanges = true;
		scheduleDraftSave(chef.id);
		scheduleFestivalSync(chef.id);
	});

	bindFestivalTableActions(chef.id);
	bindDraftTracking(chef.id);

	logoutBtn.addEventListener("click", function () {
		sessionStorage.removeItem("uthLoggedIn");
		sessionStorage.removeItem("uthCurrentUser");
		sessionStorage.removeItem("role");
		localStorage.removeItem("currentChef");
		window.location.replace("welcome.html");
	});
}

init();