const USER_ROLES = {

    STUDENT: "Student",

    PROFESSOR: "Professor",

    ADMIN: "Admin",

    REGISTRAR: "Registrar"

};

const POSTING_ROLES = [

    USER_ROLES.PROFESSOR,

    USER_ROLES.ADMIN,

    USER_ROLES.REGISTRAR

];

function getCurrentPageName() {

    const pathname = window.location.pathname;

    const filename = pathname.split("/").pop();

    if (!filename) {

        return "index.html";

    }

    return filename.toLowerCase();

}

function isLoginPage() {

    return getCurrentPageName() === "index.html";

}

function isPostPage() {

    return getCurrentPageName() === "post.html";

}

function isProtectedPage() {

    const protectedPages = [

        "feed.html",

        "post.html",

        "archive.html",

        "alerts.html"

    ];

    return protectedPages.includes(
        getCurrentPageName()
    );

}

function isLoggedIn() {

    const user = getCurrentUser();

    return user !== null;

}

function getCurrentUserRole() {

    const user = getCurrentUser();

    if (!user) {

        return null;

    }

    return user.role;

}

function canUserPost(user) {

    if (!user) {

        return false;

    }

    return POSTING_ROLES.includes(
        user.role
    );

}

function canCurrentUserPost() {

    const user = getCurrentUser();

    return canUserPost(user);

}

function requireAuth() {

    const user = getCurrentUser();

    if (!user) {

        window.location.replace(
            "index.html"
        );

        return false;

    }

    return true;

}

function requirePoster() {

    const user = getCurrentUser();

    if (!user) {

        window.location.replace(
            "index.html"
        );

        return false;

    }

    if (!canUserPost(user)) {

        window.location.replace(
            "feed.html"
        );

        return false;

    }

    return true;

}

function validateLoginIdentifier(identifier) {

    if (!identifier) {

        return {
            valid: false,
            message: "Please enter your School ID or email."
        };

    }

    if (identifier.trim() === "") {

        return {
            valid: false,
            message: "Please enter your School ID or email."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function validateLoginPassword(password) {

    if (!password) {

        return {
            valid: false,
            message: "Please enter your password."
        };

    }

    if (password.trim() === "") {

        return {
            valid: false,
            message: "Please enter your password."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function showLoginMessage(message, type = "error") {

    const messageElement = document.getElementById(
        "loginMessage"
    );

    if (!messageElement) {

        return;

    }

    messageElement.textContent = message;

    messageElement.classList.remove(
        "success",
        "error"
    );

    messageElement.classList.add(type);

}

function clearLoginMessage() {

    const messageElement = document.getElementById(
        "loginMessage"
    );

    if (!messageElement) {

        return;

    }

    messageElement.textContent = "";

    messageElement.classList.remove(
        "success",
        "error"
    );

}

function authenticateUser(identifier, password) {

    if (!identifier || identifier.trim() === "") {

        return {
            success: false,
            message: "Please enter your Email or School ID.",
            user: null
        };

    }

    if (!password || password.trim() === "") {

        return {
            success: false,
            message: "Please enter your password.",
            user: null
        };

    }

    return loginUser(
        identifier,
        password
    );

}

function handleLogin(event) {

    event.preventDefault();

    clearLoginMessage();

    const schoolIdInput = document.getElementById(
        "schoolId"
    );

    const passwordInput = document.getElementById(
        "password"
    );

    if (!schoolIdInput || !passwordInput) {

        showLoginMessage(
            "The login form is unavailable.",
            "error"
        );

        return;

    }

    const identifier = schoolIdInput.value.trim();

    const password = passwordInput.value;

    const result = authenticateUser(
        identifier,
        password
    );

    if (!result.success) {

        showLoginMessage(
            result.message,
            "error"
        );

        return;

    }

    try {

        saveCurrentUser(
            result.user.id
        );

    } catch (error) {

        console.error(
            "Unable to save login session:",
            error
        );

        showLoginMessage(
            "Unable to save your login session. " +
            "Please check browser storage settings.",
            "error"
        );

        return;

    }

    showLoginMessage(
        "Login successful. Opening announcements...",
        "success"
    );

    window.location.assign(
        "feed.html"
    );

}

function togglePasswordVisibility() {

    const passwordInput = document.getElementById(
        "password"
    );

    const toggleButton = document.getElementById(
        "togglePassword"
    );

    if (!passwordInput || !toggleButton) {

        return;

    }

    const passwordIsHidden = (
        passwordInput.type === "password"
    );

    if (passwordIsHidden) {

        passwordInput.type = "text";

        toggleButton.textContent = "Hide";

        toggleButton.setAttribute(
            "aria-label",
            "Hide password"
        );

        toggleButton.setAttribute(
            "aria-pressed",
            "true"
        );

    } else {

        passwordInput.type = "password";

        toggleButton.textContent = "Show";

        toggleButton.setAttribute(
            "aria-label",
            "Show password"
        );

        toggleButton.setAttribute(
            "aria-pressed",
            "false"
        );

    }

}

function handleForgotPassword(event) {

    event.preventDefault();

    showLoginMessage(
        
    );

}

function logoutUser() {

    clearCurrentUser();

    window.location.replace(
        "index.html"
    );

}

function displayUserInformation() {

    const user = getCurrentUser();

    if (!user) {

        return;

    }

    const welcomeMessage = document.getElementById(
        "welcomeMessage"
    );

    if (welcomeMessage) {

        welcomeMessage.textContent =
            "Welcome, " + user.fullName + "!";

    }

    const userRole = document.getElementById(
        "userRole"
    );

    if (userRole) {

        userRole.textContent =
            user.role;

    }

    const accountName = document.getElementById(
        "accountName"
    );

    if (accountName) {

        accountName.textContent =
            user.fullName;

    }

    const accountRole = document.getElementById(
        "accountRole"
    );

    if (accountRole) {

        accountRole.textContent =
            user.role;

    }

    const accountSection = document.getElementById(
        "accountSection"
    );

    if (accountSection) {

        if (user.role === USER_ROLES.STUDENT) {

            accountSection.textContent =
                getSectionName(user.sectionId);

        } else {

            accountSection.textContent =
                "Not applicable";

        }

    }

}

function updatePostingButtonVisibility() {

    const postActionSection = document.getElementById(
        "postActionSection"
    );

    if (!postActionSection) {

        return;

    }

    if (canCurrentUserPost()) {

        postActionSection.hidden = false;

    } else {

        postActionSection.hidden = true;

    }

}

function toggleAccountPanel() {

    const accountPanel = document.getElementById(
        "accountPanel"
    );

    const accountButton = document.getElementById(
        "accountButton"
    );

    if (!accountPanel) {

        return;

    }

    accountPanel.hidden = !accountPanel.hidden;

    if (accountButton) {

        accountButton.setAttribute(
            "aria-expanded",
            String(!accountPanel.hidden)
        );

    }

}

function initializeLoginPage() {

    if (isLoggedIn()) {

        window.location.replace(
            "feed.html"
        );

        return;

    }

    const loginForm = document.getElementById(
        "loginForm"
    );

    if (loginForm) {

        loginForm.addEventListener(
            "submit",
            handleLogin
        );

    }

    const passwordToggle = document.getElementById(
        "togglePassword"
    );

    if (passwordToggle) {

        passwordToggle.addEventListener(
            "click",
            togglePasswordVisibility
        );

    }

    const forgotPasswordLink = document.getElementById(
        "forgotPassword"
    );

    if (forgotPasswordLink) {

        forgotPasswordLink.addEventListener(
            "click",
            handleForgotPassword
        );

    }

}

function initializeFeedAccountControls() {

    displayUserInformation();

    updatePostingButtonVisibility();

    const accountButton = document.getElementById(
        "accountButton"
    );

    if (accountButton) {

        accountButton.setAttribute(
            "aria-expanded",
            "false"
        );

        accountButton.addEventListener(
            "click",
            toggleAccountPanel
        );

    }

    const logoutButton = document.getElementById(
        "logoutButton"
    );

    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            logoutUser
        );

    }

}

function initializeProtectedPage() {

    if (!requireAuth()) {

        return false;

    }

    if (isPostPage()) {

        if (!requirePoster()) {

            return false;

        }

    }

    if (getCurrentPageName() === "feed.html") {

        initializeFeedAccountControls();

    }

    return true;

}

function initializeAuthentication() {

    const currentPage = getCurrentPageName();

    if (currentPage === "index.html") {

        initializeLoginPage();

        return;

    }

    if (isProtectedPage()) {

        initializeProtectedPage();

        return;

    }

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAuthentication
    );

} else {

    initializeAuthentication();

}
