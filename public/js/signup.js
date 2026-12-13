function showSignupMessage(message, type = "error") {

    const messageElement = document.getElementById(
        "signupMessage"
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

function clearSignupMessage() {

    const messageElement = document.getElementById(
        "signupMessage"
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

function loadSignupCourseOptions() {

    const courseSelect = document.getElementById(
        "course"
    );

    if (!courseSelect) {

        return;

    }

    courseSelect.replaceChildren();

    const placeholder = document.createElement(
        "option"
    );

    placeholder.value = "";

    placeholder.textContent = "Select your course";

    courseSelect.appendChild(placeholder);

    getCourses().forEach(function(course) {

        const option = document.createElement(
            "option"
        );

        option.value = course.id;

        option.textContent = (
            course.id + " - " + course.courseName
        );

        courseSelect.appendChild(option);

    });

}

function loadSignupSectionOptions() {

    const courseSelect = document.getElementById(
        "course"
    );

    const sectionSelect = document.getElementById(
        "section"
    );

    if (!courseSelect || !sectionSelect) {

        return;

    }

    const courseId = courseSelect.value;

    sectionSelect.replaceChildren();

    const placeholder = document.createElement(
        "option"
    );

    placeholder.value = "";

    placeholder.textContent = courseId === ""
        ? "Select your course first"
        : "Select your section";

    sectionSelect.appendChild(placeholder);

    sectionSelect.disabled = courseId === "";

    if (courseId === "") {

        return;

    }

    const sections = getSectionsByCourse(courseId);

    let currentYear = null;

    let group = null;

    sections.forEach(function(section) {

        if (section.yearLevel !== currentYear) {

            currentYear = section.yearLevel;

            group = document.createElement(
                "optgroup"
            );

            group.label = "Year " + currentYear;

            sectionSelect.appendChild(group);

        }

        const option = document.createElement(
            "option"
        );

        option.value = section.id;

        option.textContent = section.sectionName;

        group.appendChild(option);

    });

}

function updateSectionVisibility() {

    const roleSelect = document.getElementById(
        "role"
    );

    const courseGroup = document.getElementById(
        "courseGroup"
    );

    const sectionGroup = document.getElementById(
        "sectionGroup"
    );

    if (!roleSelect || !courseGroup || !sectionGroup) {

        return;

    }

    courseGroup.hidden = roleSelect.value !== "Student";

    sectionGroup.hidden = roleSelect.value !== "Student";

}

function toggleSignupPasswordVisibility() {

    const passwordInput = document.getElementById(
        "password"
    );

    const confirmInput = document.getElementById(
        "confirmPassword"
    );

    const toggleButton = document.getElementById(
        "togglePassword"
    );

    if (!passwordInput || !confirmInput || !toggleButton) {

        return;

    }

    const passwordIsHidden = (
        passwordInput.type === "password"
    );

    const nextType = passwordIsHidden ? "text" : "password";

    passwordInput.type = nextType;

    confirmInput.type = nextType;

    toggleButton.textContent = passwordIsHidden ? "Hide" : "Show";

    toggleButton.setAttribute(
        "aria-label",
        passwordIsHidden ? "Hide password" : "Show password"
    );

}

function validateSignupValues(values) {

    if (values.fullName.length < 2) {

        return "Please enter your full name.";

    }

    if (!/^[A-Za-z0-9_-]{3,30}$/.test(values.id)) {

        return "School ID must be 3 to 30 characters (letters, numbers, - or _).";

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {

        return "Please enter a valid email address.";

    }

    if (values.role === "Student" && values.courseId === "") {

        return "Please select your course.";

    }

    if (values.role === "Student" && values.sectionId === "") {

        return "Please select your section.";

    }

    if (values.password.length < 8) {

        return "Password must be at least 8 characters.";

    }

    if (values.password !== values.confirmPassword) {

        return "Passwords do not match.";

    }

    return "";

}

function handleSignup(event) {

    event.preventDefault();

    clearSignupMessage();

    const submitButton = document.getElementById(
        "signupButton"
    );

    const values = {
        fullName: document.getElementById("fullName").value.trim(),
        id: document.getElementById("schoolId").value.trim(),
        email: document.getElementById("email").value.trim(),
        role: document.getElementById("role").value,
        courseId: document.getElementById("course").value,
        sectionId: document.getElementById("section").value,
        password: document.getElementById("password").value,
        confirmPassword: document.getElementById("confirmPassword").value
    };

    const errorMessage = validateSignupValues(
        values
    );

    if (errorMessage !== "") {

        showSignupMessage(
            errorMessage,
            "error"
        );

        return;

    }

    submitButton.disabled = true;

    const result = registerUser({
        id: values.id,
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        role: values.role,
        courseId: values.role === "Student" ? values.courseId : null,
        sectionId: values.role === "Student" ? values.sectionId : null
    });

    if (!result.success) {

        submitButton.disabled = false;

        showSignupMessage(
            result.message,
            "error"
        );

        return;

    }

    showSignupMessage(
        "Account created. Opening login...",
        "success"
    );

    window.setTimeout(
        function() {

            window.location.assign(
                "index.html"
            );

        },
        1200
    );

}

function initializeSignupPage() {

    if (getCurrentUser()) {

        window.location.replace(
            "feed.html"
        );

        return;

    }

    loadSignupCourseOptions();

    loadSignupSectionOptions();

    updateSectionVisibility();

    const courseSelect = document.getElementById(
        "course"
    );

    if (courseSelect) {

        courseSelect.addEventListener(
            "change",
            loadSignupSectionOptions
        );

    }

    const signupForm = document.getElementById(
        "signupForm"
    );

    if (signupForm) {

        signupForm.addEventListener(
            "submit",
            handleSignup
        );

    }

    const roleSelect = document.getElementById(
        "role"
    );

    if (roleSelect) {

        roleSelect.addEventListener(
            "change",
            updateSectionVisibility
        );

    }

    const passwordToggle = document.getElementById(
        "togglePassword"
    );

    if (passwordToggle) {

        passwordToggle.addEventListener(
            "click",
            toggleSignupPasswordVisibility
        );

    }

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeSignupPage
    );

} else {

    initializeSignupPage();

}
