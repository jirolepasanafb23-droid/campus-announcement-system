let selectedFeedCategory = "All";

let selectedArchiveCategory = "All";

let currentlyOpenedAnnouncementId = null;

function sortAnnouncementsNewestFirst(announcements) {

    return [...announcements].sort(
        function(a, b) {

            const dateA = new Date(
                a.datePosted
            );

            const dateB = new Date(
                b.datePosted
            );

            return dateB - dateA;

        }
    );

}

function announcementMatchesSearch(
    announcement,
    searchTerm
) {

    if (!searchTerm || searchTerm.trim() === "") {

        return true;

    }

    const normalizedSearch = searchTerm
        .trim()
        .toLowerCase();

    const poster = getUserById(
        announcement.postedBy
    );

    const posterName = poster
        ? poster.fullName
        : "Unknown User";

    const targetName = getSectionName(
        announcement.target
    );

    const searchableText = [

        announcement.title,

        announcement.message,

        announcement.category,

        posterName,

        targetName

    ].join(" ").toLowerCase();

    return searchableText.includes(
        normalizedSearch
    );

}

function announcementMatchesCategory(
    announcement,
    category
) {

    if (category === "All") {

        return true;

    }

    return announcement.category === category;

}

function filterAnnouncements(
    announcements,
    searchTerm,
    category
) {

    return announcements.filter(
        function(announcement) {

            const matchesSearch =
                announcementMatchesSearch(
                    announcement,
                    searchTerm
                );

            const matchesCategory =
                announcementMatchesCategory(
                    announcement,
                    category
                );

            return (
                matchesSearch &&
                matchesCategory
            );

        }
    );

}

function createAnnouncementCard(
    announcement,
    pageType
) {

    const card = document.createElement(
        "button"
    );

    card.type = "button";

    card.className = "announcement-card";

    if (announcement.category === "Urgent") {

        card.classList.add("urgent");

    }

    card.setAttribute(
        "aria-label",
        "Open announcement: " + announcement.title
    );

    const categoryElement = document.createElement(
        "span"
    );

    categoryElement.className =
        "announcement-category";

    categoryElement.textContent =
        announcement.category;

    card.appendChild(
        categoryElement
    );

    const titleElement = document.createElement(
        "h3"
    );

    titleElement.className =
        "announcement-title";

    titleElement.textContent =
        announcement.title;

    card.appendChild(
        titleElement
    );

    const previewElement = document.createElement(
        "p"
    );

    previewElement.className =
        "announcement-preview";

    const fullMessage = String(
        announcement.message || ""
    );

    if (fullMessage.length > 120) {

        previewElement.textContent =
            fullMessage.substring(0, 120) + "...";

    } else {

        previewElement.textContent =
            fullMessage;

    }

    card.appendChild(
        previewElement
    );

    const poster = getUserById(
        announcement.postedBy
    );

    const posterName = poster
        ? poster.fullName
        : "Unknown User";

    const authorElement = document.createElement(
        "p"
    );

    authorElement.className =
        "announcement-author";

    authorElement.textContent =
        "Posted by " + posterName;

    card.appendChild(
        authorElement
    );

    const metaContainer = document.createElement(
        "div"
    );

    metaContainer.className =
        "announcement-meta";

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
            announcement.datePosted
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

    const currentUser = getCurrentUser();

    if (
        currentUser &&
        currentUser.id === announcement.postedBy
    ) {

        const stats = getAnnouncementReadStats(
            announcement.id
        );

        const readCountElement =
            document.createElement("p");

        readCountElement.className =
            "announcement-read-count";

        readCountElement.textContent =
            "Read by " +
            stats.read +
            " of " +
            stats.total +
            " students";

        card.appendChild(
            readCountElement
        );

    }

    card.addEventListener(
        "click",
        function() {

            if (pageType === "archive") {

                openArchivedAnnouncement(
                    announcement.id
                );

            } else {

                openFeedAnnouncement(
                    announcement.id
                );

            }

        }
    );

    return card;

}

function renderAnnouncementCards(
    announcements,
    containerId,
    emptyStateId,
    pageType
) {

    const container = document.getElementById(
        containerId
    );

    const emptyState = document.getElementById(
        emptyStateId
    );

    if (!container) {

        return;

    }

    container.replaceChildren();

    if (announcements.length === 0) {

        if (emptyState) {

            emptyState.hidden = false;

        }

        return;

    }

    if (emptyState) {

        emptyState.hidden = true;

    }

    announcements.forEach(
        function(announcement) {

            const card = createAnnouncementCard(
                announcement,
                pageType
            );

            container.appendChild(card);

        }
    );

}

function updateArchiveResultCount(count) {

    const countElement = document.getElementById(
        "archiveResultCount"
    );

    if (!countElement) {

        return;

    }

    if (count === 1) {

        countElement.textContent =
            "1 announcement";

    } else {

        countElement.textContent =
            count + " announcements";

    }

}

function loadFeedAnnouncements() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    const announcements = getFeedAnnouncements(
        currentUser
    );

    const searchInput = document.getElementById(
        "searchInput"
    );

    const searchTerm = searchInput
        ? searchInput.value
        : "";

    const filteredAnnouncements =
        filterAnnouncements(
            announcements,
            searchTerm,
            selectedFeedCategory
        );

    const sortedAnnouncements =
        sortAnnouncementsNewestFirst(
            filteredAnnouncements
        );

    renderAnnouncementCards(
        sortedAnnouncements,
        "announcementList",
        "emptyState",
        "feed"
    );

}

function loadArchivedAnnouncements() {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    const announcements =
        getArchivedAnnouncements(
            currentUser
        );

    const searchInput = document.getElementById(
        "archiveSearchInput"
    );

    const searchTerm = searchInput
        ? searchInput.value
        : "";

    const filteredAnnouncements =
        filterAnnouncements(
            announcements,
            searchTerm,
            selectedArchiveCategory
        );

    const sortedAnnouncements =
        sortAnnouncementsNewestFirst(
            filteredAnnouncements
        );

    renderAnnouncementCards(
        sortedAnnouncements,
        "archiveAnnouncementList",
        "archiveEmptyState",
        "archive"
    );

    updateArchiveResultCount(
        sortedAnnouncements.length
    );

}

function setModalText(elementId, value) {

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

function formatAnnouncementDate(dateString) {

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

function populateAnnouncementModal(
    announcement,
    prefix
) {

    const poster = getUserById(
        announcement.postedBy
    );

    const posterName = poster
        ? poster.fullName
        : "Unknown User";

    setModalText(
        prefix + "Category",
        announcement.category
    );

    setModalText(
        prefix + "AnnouncementTitle",
        announcement.title
    );

    setModalText(
        prefix + "PostedBy",
        "Posted by: " + posterName
    );

    setModalText(
        prefix + "Target",
        "Send to: " +
        getSectionName(
            announcement.target
        )
    );

    setModalText(
        prefix + "Date",
        "Posted on: " +
        formatAnnouncementDate(
            announcement.datePosted
        )
    );

    setModalText(
        prefix + "Message",
        announcement.message
    );

}

function recordCurrentStudentRead(
    announcementId
) {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return;

    }

    if (currentUser.role !== "Student") {

        return;

    }

    markAnnouncementAsRead(
        announcementId,
        currentUser.id
    );

}

function updateModalReadTracking(
    announcement,
    trackingElementId,
    countElementId
) {

    const trackingElement = document.getElementById(
        trackingElementId
    );

    const countElement = document.getElementById(
        countElementId
    );

    if (!trackingElement) {

        return;

    }

    const currentUser = getCurrentUser();

    trackingElement.hidden = true;

    if (!currentUser) {

        return;

    }

    if (
        currentUser.id !== announcement.postedBy
    ) {

        return;

    }

    const stats = getAnnouncementReadStats(
        announcement.id
    );

    if (countElement) {

        countElement.textContent =
            "Read by " +
            stats.read +
            " of " +
            stats.total +
            " students";

    }

    trackingElement.hidden = false;

}

function getAuthorizedAnnouncement(
    announcementId
) {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        return null;

    }

    const announcement = getAnnouncementById(
        announcementId
    );

    if (!announcement) {

        return null;

    }

    if (
        !canUserViewAnnouncement(
            currentUser,
            announcement
        )
    ) {

        return null;

    }

    return announcement;

}

function openFeedAnnouncement(
    announcementId
) {

    const announcement = getAuthorizedAnnouncement(
        announcementId
    );

    if (!announcement) {

        window.alert(
            "This announcement is unavailable."
        );

        return;

    }

    const modal = document.getElementById(
        "announcementModal"
    );

    if (!modal) {

        return;

    }

    currentlyOpenedAnnouncementId =
        announcement.id;

    populateAnnouncementModal(
        announcement,
        "modal"
    );

    recordCurrentStudentRead(
        announcement.id
    );

    updateModalReadTracking(
        announcement,
        "modalReadTracking",
        "modalReadCount"
    );

    if (!modal.open) {

        modal.showModal();

    }

    loadFeedAnnouncements();

}

function openArchivedAnnouncement(
    announcementId
) {

    const announcement = getAuthorizedAnnouncement(
        announcementId
    );

    if (!announcement) {

        window.alert(
            "This archived announcement is unavailable."
        );

        return;

    }

    const modal = document.getElementById(
        "archiveAnnouncementModal"
    );

    if (!modal) {

        return;

    }

    currentlyOpenedAnnouncementId =
        announcement.id;

    populateAnnouncementModal(
        announcement,
        "archiveModal"
    );

    recordCurrentStudentRead(
        announcement.id
    );

    updateModalReadTracking(
        announcement,
        "archiveModalReadTracking",
        "archiveModalReadCount"
    );

    if (!modal.open) {

        modal.showModal();

    }

    loadArchivedAnnouncements();

}

function closeAnnouncementModal(modalId) {

    const modal = document.getElementById(
        modalId
    );

    if (!modal) {

        return;

    }

    if (modal.open) {

        modal.close();

    }

    currentlyOpenedAnnouncementId = null;

}

function initializeFeedSearch() {

    const searchInput = document.getElementById(
        "searchInput"
    );

    if (!searchInput) {

        return;

    }

    searchInput.addEventListener(
        "input",
        function() {

            loadFeedAnnouncements();

        }
    );

}

function initializeFeedFilters() {

    const filterButtons = document.querySelectorAll(
        ".filter-btn"
    );

    filterButtons.forEach(
        function(button) {

            button.addEventListener(
                "click",
                function() {

                    selectedFeedCategory =
                        button.dataset.category;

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

                    loadFeedAnnouncements();

                }
            );

        }
    );

}

function initializeArchiveSearch() {

    const searchInput = document.getElementById(
        "archiveSearchInput"
    );

    if (!searchInput) {

        return;

    }

    searchInput.addEventListener(
        "input",
        function() {

            loadArchivedAnnouncements();

        }
    );

}

function initializeArchiveFilters() {

    const filterButtons = document.querySelectorAll(
        ".archive-filter-btn"
    );

    filterButtons.forEach(
        function(button) {

            button.addEventListener(
                "click",
                function() {

                    selectedArchiveCategory =
                        button.dataset.category;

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

                    loadArchivedAnnouncements();

                }
            );

        }
    );

}

function initializeFeedModalControls() {

    const closeButton = document.getElementById(
        "closeModalButton"
    );

    const doneButton = document.getElementById(
        "modalDoneButton"
    );

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            function() {

                closeAnnouncementModal(
                    "announcementModal"
                );

            }
        );

    }

    if (doneButton) {

        doneButton.addEventListener(
            "click",
            function() {

                closeAnnouncementModal(
                    "announcementModal"
                );

            }
        );

    }

}

function initializeArchiveModalControls() {

    const closeButton = document.getElementById(
        "closeArchiveModalButton"
    );

    const doneButton = document.getElementById(
        "archiveModalDoneButton"
    );

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            function() {

                closeAnnouncementModal(
                    "archiveAnnouncementModal"
                );

            }
        );

    }

    if (doneButton) {

        doneButton.addEventListener(
            "click",
            function() {

                closeAnnouncementModal(
                    "archiveAnnouncementModal"
                );

            }
        );

    }

}

function initializeFeedPage() {

    if (!getCurrentUser()) {

        return;

    }

    initializeFeedSearch();

    initializeFeedFilters();

    initializeFeedModalControls();

    loadFeedAnnouncements();

}

function initializeArchivePage() {

    if (!getCurrentUser()) {

        return;

    }

    initializeArchiveSearch();

    initializeArchiveFilters();

    initializeArchiveModalControls();

    loadArchivedAnnouncements();

}

function refreshAnnouncementDisplay() {

    const currentPage = getCurrentPageName();

    if (currentPage === "feed.html") {

        loadFeedAnnouncements();

    }

    if (currentPage === "archive.html") {

        loadArchivedAnnouncements();

    }

}

function initializeAnnouncementModule() {

    const currentPage = getCurrentPageName();

    if (currentPage === "feed.html") {

        initializeFeedPage();

        return;

    }

    if (currentPage === "archive.html") {

        initializeArchivePage();

        return;

    }

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAnnouncementModule
    );

} else {

    initializeAnnouncementModule();

}
