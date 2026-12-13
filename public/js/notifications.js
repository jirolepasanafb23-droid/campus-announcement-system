let selectedNotificationFilter = "All";

let currentlyOpenedNotificationId = null;

let currentlyOpenedAlertAnnouncementId = null;

function canCurrentUserReceiveNotifications() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return false;

    }

    return currentUser.role === "Student";

}

function getCurrentUserNotifications() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return [];

    }

    if (!canCurrentUserReceiveNotifications()) {

        return [];

    }

    return getUserNotifications(
        currentUser.id
    );

}

function filterNotificationRecords(
    notifications,
    filter
) {

    if (filter === "Unread") {

        return notifications.filter(
            function(notification) {

                return notification.status === "Unread";

            }
        );

    }

    return notifications;

}

function updateNotificationBadge() {

    const badge = document.getElementById(
        "notificationCount"
    );

    if (!badge) {

        return;

    }

    const currentUser = getCurrentUser();

    if (!currentUser) {

        badge.hidden = true;

        badge.textContent = "0";

        return;

    }

    if (!canCurrentUserReceiveNotifications()) {

        badge.hidden = true;

        badge.textContent = "0";

        return;

    }

    const unreadCount =
        getUnreadNotificationCount(
            currentUser.id
        );

    if (unreadCount === 0) {

        badge.hidden = true;

        badge.textContent = "0";

        return;

    }

    badge.textContent = unreadCount > 99
        ? "99+"
        : String(unreadCount);

    badge.hidden = false;

}

function updateUnreadNotificationSummary() {

    const summaryElement = document.getElementById(
        "unreadSummary"
    );

    if (!summaryElement) {

        return;

    }

    if (!canCurrentUserReceiveNotifications()) {

        summaryElement.textContent =
            "Student notifications are not " +
            "available for this account.";

        return;

    }

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    const unreadCount =
        getUnreadNotificationCount(
            currentUser.id
        );

    if (unreadCount === 0) {

        summaryElement.textContent =
            "You have no unread notifications.";

    } else if (unreadCount === 1) {

        summaryElement.textContent =
            "You have 1 unread notification.";

    } else {

        summaryElement.textContent =
            "You have " +
            unreadCount +
            " unread notifications.";

    }

}

function updateMarkAllReadButton() {

    const button = document.getElementById(
        "markAllReadButton"
    );

    if (!button) {

        return;

    }

    if (!canCurrentUserReceiveNotifications()) {

        button.disabled = true;

        return;

    }

    const currentUser = getCurrentUser();

    if (!currentUser) {

        button.disabled = true;

        return;

    }

    const unreadCount =
        getUnreadNotificationCount(
            currentUser.id
        );

    button.disabled = unreadCount === 0;

}

function updateAlertResultCount(count) {

    const resultElement = document.getElementById(
        "alertResultCount"
    );

    if (!resultElement) {

        return;

    }

    if (count === 1) {

        resultElement.textContent =
            "1 notification";

    } else {

        resultElement.textContent =
            count + " notifications";

    }

}

function createNotificationCard(notification) {

    const announcement = getAnnouncementById(
        notification.announcementId
    );

    if (!announcement) {

        return null;

    }

    const currentUser = getCurrentUser();

    if (
        !currentUser ||
        !canUserViewAnnouncement(
            currentUser,
            announcement
        )
    ) {

        return null;

    }

    const card = document.createElement(
        "button"
    );

    card.type = "button";

    card.className = "notification-card";

    if (notification.status === "Unread") {

        card.classList.add("unread");

    } else {

        card.classList.add("read");

    }

    if (announcement.category === "Urgent") {

        card.classList.add("urgent");

    }

    card.setAttribute(
        "aria-label",
        "Open notification: " +
        announcement.title
    );

    const header = document.createElement(
        "div"
    );

    header.className =
        "notification-card-header";

    const categoryElement = document.createElement(
        "span"
    );

    categoryElement.className =
        "notification-category";

    categoryElement.textContent =
        announcement.category;

    const statusElement = document.createElement(
        "span"
    );

    statusElement.className =
        "notification-status";

    statusElement.textContent =
        notification.status;

    header.appendChild(
        categoryElement
    );

    header.appendChild(
        statusElement
    );

    card.appendChild(
        header
    );

    const titleElement = document.createElement(
        "h3"
    );

    titleElement.className =
        "notification-title";

    titleElement.textContent =
        announcement.title;

    card.appendChild(
        titleElement
    );

    const descriptionElement =
        document.createElement("p");

    descriptionElement.className =
        "notification-description";

    descriptionElement.textContent =
        "Simulated email alert: " +
        "A new announcement is available.";

    card.appendChild(
        descriptionElement
    );

    const metaContainer = document.createElement(
        "div"
    );

    metaContainer.className =
        "notification-meta";

    const targetElement = document.createElement(
        "span"
    );

    targetElement.textContent =
        getSectionName(
            announcement.target
        );

    const dateElement = document.createElement(
        "span"
    );

    dateElement.textContent =
        formatRelativeTime(
            notification.dateSent
        );

    metaContainer.appendChild(
        targetElement
    );

    metaContainer.appendChild(
        dateElement
    );

    card.appendChild(
        metaContainer
    );

    card.addEventListener(
        "click",
        function() {

            openNotification(
                notification.id
            );

        }
    );

    return card;

}

function renderNotificationCards(
    notifications
) {

    const container = document.getElementById(
        "notificationList"
    );

    const emptyState = document.getElementById(
        "alertsEmptyState"
    );

    if (!container) {

        return;

    }

    container.replaceChildren();

    let renderedCount = 0;

    notifications.forEach(
        function(notification) {

            const card = createNotificationCard(
                notification
            );

            if (!card) {

                return;

            }

            container.appendChild(
                card
            );

            renderedCount++;

        }
    );

    if (emptyState) {

        emptyState.hidden =
            renderedCount !== 0;

    }

    updateAlertResultCount(
        renderedCount
    );

}

function loadAlertsPage() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    const notifications =
        getCurrentUserNotifications();

    const filteredNotifications =
        filterNotificationRecords(
            notifications,
            selectedNotificationFilter
        );

    renderNotificationCards(
        filteredNotifications
    );

    updateUnreadNotificationSummary();

    updateMarkAllReadButton();

    updateNotificationBadge();

}

function setAlertModalText(
    elementId,
    value
) {

    const element = document.getElementById(
        elementId
    );

    if (!element) {

        return;

    }

    element.textContent = String(
        value === null || value === undefined
            ? ""
            : value
    );

}

function formatAlertAnnouncementDate(dateString) {

    const date = new Date(
        dateString
    );

    if (Number.isNaN(date.getTime())) {

        return "Unknown date";

    }

    return date.toLocaleString(
        "en-PH",
        {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        }
    );

}

function populateAlertAnnouncementModal(
    announcement
) {

    const poster = getUserById(
        announcement.postedBy
    );

    const posterName = poster
        ? poster.fullName
        : "Unknown User";

    setAlertModalText(
        "alertModalCategory",
        announcement.category
    );

    setAlertModalText(
        "alertModalAnnouncementTitle",
        announcement.title
    );

    setAlertModalText(
        "alertModalPostedBy",
        "Posted by: " + posterName
    );

    setAlertModalText(
        "alertModalTarget",
        "Send to: " +
        getSectionName(
            announcement.target
        )
    );

    setAlertModalText(
        "alertModalDate",
        "Posted on: " +
        formatAlertAnnouncementDate(
            announcement.datePosted
        )
    );

    setAlertModalText(
        "alertModalMessage",
        announcement.message
    );

}

function markCurrentUserNotificationAsRead(
    notificationId
) {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return false;

    }

    if (!canCurrentUserReceiveNotifications()) {

        return false;

    }

    const notification =
        getUserNotifications(
            currentUser.id
        ).find(
            function(item) {

                return item.id === notificationId;

            }
        );

    if (!notification) {

        return false;

    }

    return markNotificationAsRead(
        notificationId
    );

}

function openNotification(notificationId) {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    if (!canCurrentUserReceiveNotifications()) {

        return;

    }

    const notification =
        getUserNotifications(
            currentUser.id
        ).find(
            function(item) {

                return item.id === notificationId;

            }
        );

    if (!notification) {

        window.alert(
            "This notification is unavailable."
        );

        return;

    }

    const announcement = getAnnouncementById(
        notification.announcementId
    );

    if (!announcement) {

        window.alert(
            "The related announcement " +
            "could not be found."
        );

        return;

    }

    if (
        !canUserViewAnnouncement(
            currentUser,
            announcement
        )
    ) {

        window.alert(
            "You do not have access " +
            "to this announcement."
        );

        return;

    }

    const modal = document.getElementById(
        "alertAnnouncementModal"
    );

    if (!modal) {

        return;

    }

    currentlyOpenedNotificationId =
        notification.id;

    currentlyOpenedAlertAnnouncementId =
        announcement.id;

    populateAlertAnnouncementModal(
        announcement
    );

    markCurrentUserNotificationAsRead(
        notification.id
    );

    markAnnouncementAsRead(
        announcement.id,
        currentUser.id
    );

    if (!modal.open) {

        modal.showModal();

    }

    loadAlertsPage();

}

function closeAlertAnnouncementModal() {

    const modal = document.getElementById(
        "alertAnnouncementModal"
    );

    if (!modal) {

        return;

    }

    if (modal.open) {

        modal.close();

    }

    currentlyOpenedNotificationId = null;

    currentlyOpenedAlertAnnouncementId = null;

}

function handleMarkAllNotificationsAsRead() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    if (!canCurrentUserReceiveNotifications()) {

        return;

    }

    const unreadCount =
        getUnreadNotificationCount(
            currentUser.id
        );

    if (unreadCount === 0) {

        return;

    }

    markAllNotificationsAsRead(
        currentUser.id
    );

    loadAlertsPage();

}

function initializeAlertFilters() {

    const filterButtons =
        document.querySelectorAll(
            ".alert-filter-btn"
        );

    filterButtons.forEach(
        function(button) {

            button.addEventListener(
                "click",
                function() {

                    const requestedFilter =
                        button.dataset.filter;

                    if (
                        requestedFilter !== "All" &&
                        requestedFilter !== "Unread"
                    ) {

                        return;

                    }

                    selectedNotificationFilter =
                        requestedFilter;

                    filterButtons.forEach(
                        function(filterButton) {

                            const isActive = (
                                filterButton === button
                            );

                            filterButton.classList.toggle(
                                "active",
                                isActive
                            );

                            filterButton.setAttribute(
                                "aria-pressed",
                                String(isActive)
                            );

                        }
                    );

                    loadAlertsPage();

                }
            );

        }
    );

}

function initializeMarkAllReadButton() {

    const button = document.getElementById(
        "markAllReadButton"
    );

    if (!button) {

        return;

    }

    button.addEventListener(
        "click",
        handleMarkAllNotificationsAsRead
    );

}

function initializeAlertModalControls() {

    const closeButton = document.getElementById(
        "closeAlertModalButton"
    );

    const doneButton = document.getElementById(
        "alertModalDoneButton"
    );

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            closeAlertAnnouncementModal
        );

    }

    if (doneButton) {

        doneButton.addEventListener(
            "click",
            closeAlertAnnouncementModal
        );

    }

    const modal = document.getElementById(
        "alertAnnouncementModal"
    );

    if (modal) {

        modal.addEventListener(
            "close",
            function() {

                currentlyOpenedNotificationId = null;

                currentlyOpenedAlertAnnouncementId =
                    null;

            }
        );

    }

}

function initializeAlertsPage() {

    if (
        getCurrentPageName() !== "alerts.html"
    ) {

        return;

    }

    if (!getCurrentUser()) {

        return;

    }

    initializeAlertFilters();

    initializeMarkAllReadButton();

    initializeAlertModalControls();

    loadAlertsPage();

}

function refreshNotificationModule() {

    const currentPage = getCurrentPageName();

    if (currentPage === "alerts.html") {

        loadAlertsPage();

        return;

    }

    updateNotificationBadge();

}

function initializeNotificationModule() {

    const currentPage = getCurrentPageName();

    if (!getCurrentUser()) {

        return;

    }

    if (currentPage === "alerts.html") {

        initializeAlertsPage();

        return;

    }

    if (
        currentPage === "feed.html" ||
        currentPage === "archive.html"
    ) {

        updateNotificationBadge();

    }

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeNotificationModule
    );

} else {

    initializeNotificationModule();

}
