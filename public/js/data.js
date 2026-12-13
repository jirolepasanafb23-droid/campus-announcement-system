const STORAGE_KEYS = {
    TOKEN: "cis_token"
};

const appData = {
    currentUser: null,
    users: [],
    courses: [],
    sections: [],
    announcements: [],
    notifications: [],
    readRecords: []
};

let pendingToken = null;

function getStoredToken() {

    try {

        return localStorage.getItem(
            STORAGE_KEYS.TOKEN
        );

    } catch (error) {

        return null;

    }

}

function sendRequest(method, path, body) {

    const request = new XMLHttpRequest();

    try {

        request.open(
            method,
            "/api" + path,
            false
        );

        request.setRequestHeader(
            "Content-Type",
            "application/json"
        );

        const token = getStoredToken();

        if (token) {

            request.setRequestHeader(
                "Authorization",
                "Bearer " + token
            );

        }

        request.send(
            body === undefined
                ? null
                : JSON.stringify(body)
        );

    } catch (error) {

        return {
            ok: false,
            status: 0,
            data: {
                message: "Unable to connect to the server."
            }
        };

    }

    let data = {};

    try {

        data = JSON.parse(
            request.responseText
        ) || {};

    } catch (error) {

        data = {};

    }

    return {
        ok: request.status >= 200 && request.status < 300,
        status: request.status,
        data: data
    };

}

function loadAppData() {

    if (getStoredToken()) {

        const result = sendRequest(
            "GET",
            "/data"
        );

        if (result.ok) {

            appData.currentUser = result.data.currentUser;
            appData.users = result.data.users;
            appData.courses = result.data.courses;
            appData.sections = result.data.sections;
            appData.announcements = result.data.announcements;
            appData.notifications = result.data.notifications;
            appData.readRecords = result.data.readRecords;

            return;

        }

        if (result.status === 401) {

            try {

                localStorage.removeItem(
                    STORAGE_KEYS.TOKEN
                );

            } catch (error) {

                console.error(
                    "Unable to clear login session:",
                    error
                );

            }

        }

    }

    const sectionResult = sendRequest(
        "GET",
        "/sections"
    );

    if (sectionResult.ok) {

        appData.courses = sectionResult.data.courses;
        appData.sections = sectionResult.data.sections;

    }

}

function loginUser(identifier, password) {

    const result = sendRequest(
        "POST",
        "/login",
        {
            identifier: identifier,
            password: password
        }
    );

    if (!result.ok) {

        return {
            success: false,
            message: result.data.message || "Wrong Email/ID or Password",
            user: null
        };

    }

    pendingToken = result.data.token;

    return {
        success: true,
        message: "Login successful.",
        user: result.data.user
    };

}

function registerUser(details) {

    const result = sendRequest(
        "POST",
        "/signup",
        details
    );

    if (!result.ok) {

        return {
            success: false,
            message: result.data.message || "Unable to create your account."
        };

    }

    return {
        success: true,
        message: result.data.message || "Account created."
    };

}

function getCurrentDate() {

    return new Date().toISOString();

}

function formatRelativeTime(dateString) {

    const postedDate = new Date(dateString);

    const currentDate = new Date();

    const difference = Math.max(
        0,
        currentDate - postedDate
    );

    const seconds = Math.floor(
        difference / 1000
    );

    const minutes = Math.floor(
        seconds / 60
    );

    const hours = Math.floor(
        minutes / 60
    );

    const days = Math.floor(
        hours / 24
    );

    if (seconds < 60) {

        return "Just now";

    }

    if (minutes < 60) {

        return minutes + " min ago";

    }

    if (hours < 24) {

        return hours + " hrs ago";

    }

    if (days === 1) {

        return "Yesterday";

    }

    if (days < 7) {

        return days + " days ago";

    }

    return postedDate.toLocaleDateString(
        "en-PH",
        {
            year: "numeric",
            month: "short",
            day: "numeric"
        }
    );

}

function getUsers() {

    return appData.users;

}

function getUserById(userId) {

    const users = getUsers();

    return users.find(function(user) {

        return user.id === userId;

    }) || null;

}

function getStudents() {

    return getUsers().filter(function(user) {

        return user.role === "Student";

    });

}

function getCourses() {

    return appData.courses;

}

function getSectionsByCourse(courseId) {

    return getSections().filter(function(section) {

        return section.courseId === courseId;

    });

}

function getSections() {

    return appData.sections;

}

function getSectionById(sectionId) {

    const sections = getSections();

    return sections.find(function(section) {

        return section.id === sectionId;

    }) || null;

}

function getSectionName(sectionId) {

    if (sectionId === "All") {

        return "All Sections";

    }

    const section = getSectionById(sectionId);

    if (!section) {

        return "Unknown Section";

    }

    return section.courseId + " " + section.sectionName;

}

function getAnnouncements() {

    return appData.announcements;

}

function getAnnouncementById(announcementId) {

    const announcements = getAnnouncements();

    return announcements.find(function(announcement) {

        return announcement.id === announcementId;

    }) || null;

}

function saveAnnouncement(announcement) {

    const result = sendRequest(
        "POST",
        "/announcements",
        announcement
    );

    if (!result.ok) {

        throw new Error(
            result.data.message ||
            "Unable to save the announcement."
        );

    }

    appData.announcements.unshift(
        result.data.announcement
    );

}

function generateAnnouncementId() {

    return "ANN" + Date.now() + "_" +
        Math.random().toString(36).slice(2, 8);

}

function canUserViewAnnouncement(user, announcement) {

    if (!user || !announcement) {

        return false;

    }

    if (user.role === "Professor") {

        return announcement.postedBy === user.id;

    }

    if (user.role === "Registrar") {

        const poster = getUserById(
            announcement.postedBy
        );

        return Boolean(poster) && poster.role === "Registrar";

    }

    if (user.role !== "Student") {

        return true;

    }

    return (
        announcement.target === "All" ||
        announcement.target === user.sectionId
    );

}

function getVisibleAnnouncements(user) {

    const announcements = getAnnouncements();

    return announcements.filter(function(announcement) {

        return canUserViewAnnouncement(
            user,
            announcement
        );

    });

}

function isArchived(announcement) {

    const archiveDays = 7;

    const postedDate = new Date(
        announcement.datePosted
    );

    const currentDate = new Date();

    const difference = (
        currentDate - postedDate
    );

    const daysOld = (
        difference / (1000 * 60 * 60 * 24)
    );

    return daysOld >= archiveDays;

}

function getFeedAnnouncements(user) {

    return getVisibleAnnouncements(user).filter(
        function(announcement) {

            return !isArchived(announcement);

        }
    );

}

function getArchivedAnnouncements(user) {

    return getVisibleAnnouncements(user).filter(
        function(announcement) {

            return isArchived(announcement);

        }
    );

}

function getNotifications() {

    return appData.notifications;

}

function getUserNotifications(userId) {

    const notifications = getNotifications();

    return notifications
        .filter(function(notification) {

            return notification.userId === userId;

        })
        .sort(function(a, b) {

            return new Date(b.dateSent) -
                   new Date(a.dateSent);

        });

}

function getUnreadNotificationCount(userId) {

    return getUserNotifications(userId).filter(
        function(notification) {

            return notification.status === "Unread";

        }
    ).length;

}

function markNotificationAsRead(notificationId) {

    const notification = appData.notifications.find(
        function(item) {

            return item.id === notificationId;

        }
    );

    if (!notification) {

        return false;

    }

    const result = sendRequest(
        "POST",
        "/notifications/" +
        encodeURIComponent(notificationId) +
        "/read"
    );

    if (!result.ok) {

        return false;

    }

    notification.status = "Read";

    return true;

}

function markAllNotificationsAsRead(userId) {

    const result = sendRequest(
        "POST",
        "/notifications/read-all"
    );

    if (!result.ok) {

        return;

    }

    appData.notifications.forEach(function(notification) {

        if (notification.userId === userId) {

            notification.status = "Read";

        }

    });

}

function createNotificationsForAnnouncement(announcement) {

    const result = sendRequest(
        "POST",
        "/announcements/" +
        encodeURIComponent(announcement.id) +
        "/notifications"
    );

    if (!result.ok) {

        throw new Error(
            result.data.message ||
            "Unable to create notifications."
        );

    }

}

function getReadRecords() {

    return appData.readRecords;

}

function hasStudentReadAnnouncement(
    announcementId,
    userId
) {

    const records = getReadRecords();

    return records.some(function(record) {

        return (
            record.announcementId === announcementId &&
            record.userId === userId
        );

    });

}

function markAnnouncementAsRead(
    announcementId,
    userId
) {

    const user = getUserById(userId);

    const announcement = getAnnouncementById(
        announcementId
    );

    if (!user || !announcement) {

        return false;

    }

    if (user.role !== "Student") {

        return false;

    }

    if (!canUserViewAnnouncement(user, announcement)) {

        return false;

    }

    const alreadyRead = hasStudentReadAnnouncement(
        announcementId,
        userId
    );

    if (alreadyRead) {

        return false;

    }

    const result = sendRequest(
        "POST",
        "/read-records",
        {
            announcementId: announcementId
        }
    );

    if (!result.ok || !result.data.created) {

        return false;

    }

    appData.readRecords.push(
        result.data.record
    );

    return true;

}

function getAnnouncementReadStats(announcementId) {

    const announcement = getAnnouncementById(
        announcementId
    );

    if (!announcement) {

        return {
            read: 0,
            total: 0
        };

    }

    const targetedStudents = getStudents().filter(
        function(student) {

            return canUserViewAnnouncement(
                student,
                announcement
            );

        }
    );

    const records = getReadRecords();

    const readStudents = targetedStudents.filter(
        function(student) {

            return records.some(function(record) {

                return (
                    record.announcementId === announcementId &&
                    record.userId === student.id
                );

            });

        }
    );

    return {

        read: readStudents.length,

        total: targetedStudents.length

    };

}

function saveCurrentUser(userId) {

    localStorage.setItem(
        STORAGE_KEYS.TOKEN,
        pendingToken
    );

    pendingToken = null;

}

function getCurrentUserId() {

    if (!appData.currentUser) {

        return null;

    }

    return appData.currentUser.id;

}

function getCurrentUser() {

    return appData.currentUser;

}

function clearCurrentUser() {

    sendRequest(
        "POST",
        "/logout"
    );

    try {

        localStorage.removeItem(
            STORAGE_KEYS.TOKEN
        );

    } catch (error) {

        console.error(
            "Unable to clear login session:",
            error
        );

    }

    appData.currentUser = null;

}

function escapeHTML(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

}

loadAppData();
