const POST_LIMITS = {

    TITLE_MAX_LENGTH: 150,

    MESSAGE_MAX_LENGTH: 3000

};

const POST_CATEGORIES = [

    "General",

    "Schedule Change",

    "Urgent"

];

let isPublishingAnnouncement = false;

function getPostFormElements() {

    return {

        form: document.getElementById(
            "postAnnouncementForm"
        ),

        title: document.getElementById(
            "announcementTitle"
        ),

        message: document.getElementById(
            "announcementMessage"
        ),

        section: document.getElementById(
            "targetSection"
        ),

        sendToAll: document.getElementById(
            "sendToAll"
        ),

        titleError: document.getElementById(
            "titleError"
        ),

        messageError: document.getElementById(
            "messageError"
        ),

        categoryError: document.getElementById(
            "categoryError"
        ),

        sectionError: document.getElementById(
            "sectionError"
        ),

        postMessage: document.getElementById(
            "postMessage"
        ),

        publishButton: document.getElementById(
            "publishButton"
        ),

        cancelButton: document.getElementById(
            "cancelPostButton"
        )

    };

}

function verifyPostPermission() {

    return requirePoster();

}

function loadPostSectionOptions() {

    const elements = getPostFormElements();

    const sectionSelect = elements.section;

    if (!sectionSelect) {

        return;

    }

    sectionSelect.replaceChildren();

    const placeholderOption =
        document.createElement("option");

    placeholderOption.value = "";

    placeholderOption.textContent =
        "Select a section";

    placeholderOption.disabled = true;

    placeholderOption.selected = true;

    sectionSelect.appendChild(
        placeholderOption
    );

    getCourses().forEach(
        function(course) {

            const group =
                document.createElement("optgroup");

            group.label =
                course.id + " - " + course.courseName;

            getSectionsByCourse(course.id).forEach(
                function(section) {

                    const option =
                        document.createElement("option");

                    option.value = section.id;

                    option.textContent =
                        course.id + " " +
                        section.sectionName;

                    group.appendChild(option);

                }
            );

            sectionSelect.appendChild(group);

        }
    );

}

function getSelectedPostCategory() {

    const selectedRadio =
        document.querySelector(
            'input[name="category"]:checked'
        );

    if (!selectedRadio) {

        return "";

    }

    return selectedRadio.value;

}

function updateWholeSchoolSelection() {

    const elements = getPostFormElements();

    if (
        !elements.sendToAll ||
        !elements.section
    ) {

        return;

    }

    const sendToAll = elements.sendToAll.checked;

    if (sendToAll) {

        elements.section.value = "";

        elements.section.disabled = true;

        clearPostFieldError(
            elements.sectionError
        );

    } else {

        elements.section.disabled = false;

    }

}

function showPostFieldError(
    errorElement,
    message
) {

    if (!errorElement) {

        return;

    }

    errorElement.textContent = message;

    errorElement.classList.add(
        "field-error"
    );

}

function clearPostFieldError(errorElement) {

    if (!errorElement) {

        return;

    }

    errorElement.textContent = "";

    errorElement.classList.remove(
        "field-error"
    );

}

function clearAllPostErrors() {

    const elements = getPostFormElements();

    clearPostFieldError(
        elements.titleError
    );

    clearPostFieldError(
        elements.messageError
    );

    clearPostFieldError(
        elements.categoryError
    );

    clearPostFieldError(
        elements.sectionError
    );

    if (elements.title) {

        elements.title.removeAttribute(
            "aria-invalid"
        );

    }

    if (elements.message) {

        elements.message.removeAttribute(
            "aria-invalid"
        );

    }

    if (elements.section) {

        elements.section.removeAttribute(
            "aria-invalid"
        );

    }

}

function showPostMessage(
    message,
    type = "error"
) {

    const elements = getPostFormElements();

    if (!elements.postMessage) {

        return;

    }

    elements.postMessage.textContent =
        message;

    elements.postMessage.classList.remove(
        "success",
        "error"
    );

    elements.postMessage.classList.add(
        type
    );

}

function clearPostMessage() {

    const elements = getPostFormElements();

    if (!elements.postMessage) {

        return;

    }

    elements.postMessage.textContent = "";

    elements.postMessage.classList.remove(
        "success",
        "error"
    );

}

function getPostFormValues() {

    const elements = getPostFormElements();

    const title = elements.title
        ? elements.title.value.trim()
        : "";

    const message = elements.message
        ? elements.message.value.trim()
        : "";

    const category =
        getSelectedPostCategory();

    const sendToAll = elements.sendToAll
        ? elements.sendToAll.checked
        : false;

    const selectedSection = elements.section
        ? elements.section.value
        : "";

    const target = sendToAll
        ? "All"
        : selectedSection;

    return {

        title: title,

        message: message,

        category: category,

        target: target,

        sendToAll: sendToAll

    };

}

function validatePostTitle(title) {

    if (title.length === 0) {

        return {
            valid: false,
            message: "Please enter an announcement title."
        };

    }

    if (
        title.length >
        POST_LIMITS.TITLE_MAX_LENGTH
    ) {

        return {
            valid: false,
            message:
                "The title must not exceed " +
                POST_LIMITS.TITLE_MAX_LENGTH +
                " characters."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function validatePostMessage(message) {

    if (message.length === 0) {

        return {
            valid: false,
            message:
                "Please enter the announcement message."
        };

    }

    if (
        message.length >
        POST_LIMITS.MESSAGE_MAX_LENGTH
    ) {

        return {
            valid: false,
            message:
                "The message must not exceed " +
                POST_LIMITS.MESSAGE_MAX_LENGTH +
                " characters."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function validatePostCategory(category) {

    if (!category) {

        return {
            valid: false,
            message:
                "Please select an announcement category."
        };

    }

    if (!POST_CATEGORIES.includes(category)) {

        return {
            valid: false,
            message:
                "The selected category is invalid."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function validatePostTarget(target) {

    if (target === "All") {

        return {
            valid: true,
            message: ""
        };

    }

    if (!target) {

        return {
            valid: false,
            message:
                "Please select a target section " +
                "or choose Send to All."
        };

    }

    const section = getSectionById(
        target
    );

    if (!section) {

        return {
            valid: false,
            message:
                "The selected section does not exist."
        };

    }

    return {
        valid: true,
        message: ""
    };

}

function validatePostForm(values) {

    const elements = getPostFormElements();

    clearAllPostErrors();

    let formIsValid = true;

    const titleResult = validatePostTitle(
        values.title
    );

    if (!titleResult.valid) {

        formIsValid = false;

        showPostFieldError(
            elements.titleError,
            titleResult.message
        );

        if (elements.title) {

            elements.title.setAttribute(
                "aria-invalid",
                "true"
            );

        }

    }

    const messageResult = validatePostMessage(
        values.message
    );

    if (!messageResult.valid) {

        formIsValid = false;

        showPostFieldError(
            elements.messageError,
            messageResult.message
        );

        if (elements.message) {

            elements.message.setAttribute(
                "aria-invalid",
                "true"
            );

        }

    }

    const categoryResult = validatePostCategory(
        values.category
    );

    if (!categoryResult.valid) {

        formIsValid = false;

        showPostFieldError(
            elements.categoryError,
            categoryResult.message
        );

    }

    const targetResult = validatePostTarget(
        values.target
    );

    if (!targetResult.valid) {

        formIsValid = false;

        showPostFieldError(
            elements.sectionError,
            targetResult.message
        );

        if (elements.section) {

            elements.section.setAttribute(
                "aria-invalid",
                "true"
            );

        }

    }

    return formIsValid;

}

function buildAnnouncementRecord(
    values,
    currentUser
) {

    return {

        id: generateAnnouncementId(),

        title: values.title,

        message: values.message,

        category: values.category,

        postedBy: currentUser.id,

        target: values.target,

        datePosted: getCurrentDate()

    };

}

function publishAnnouncement(values) {

    const currentUser = getCurrentUser();

    if (!currentUser) {

        throw new Error(
            "You must log in before posting."
        );

    }

    if (!canUserPost(currentUser)) {

        throw new Error(
            "Your account is not allowed " +
            "to publish announcements."
        );

    }

    const announcement = buildAnnouncementRecord(
        values,
        currentUser
    );

    saveAnnouncement(
        announcement
    );

    createNotificationsForAnnouncement(
        announcement
    );

    return announcement;

}

function setPublishingState(isPublishing) {

    const elements = getPostFormElements();

    isPublishingAnnouncement = isPublishing;

    if (!elements.publishButton) {

        return;

    }

    elements.publishButton.disabled =
        isPublishing;

    elements.publishButton.textContent =
        isPublishing
            ? "Publishing..."
            : "Publish Announcement";

}

function handlePostAnnouncement(event) {

    event.preventDefault();

    if (isPublishingAnnouncement) {

        return;

    }

    clearPostMessage();

    if (!verifyPostPermission()) {

        return;

    }

    const values = getPostFormValues();

    const formIsValid = validatePostForm(
        values
    );

    if (!formIsValid) {

        showPostMessage(
            "Please correct the highlighted fields.",
            "error"
        );

        return;

    }

    setPublishingState(true);

    try {

        const announcement = publishAnnouncement(
            values
        );

        showPostMessage(
            "Announcement published successfully. " +
            "Simulated notifications were created " +
            "for targeted students.",
            "success"
        );

        console.log(
            "Published announcement:",
            announcement
        );

        window.location.assign(
            "feed.html"
        );

    } catch (error) {

        console.error(
            "Unable to publish announcement:",
            error
        );

        showPostMessage(
            "Unable to publish the announcement. " +
            "Please try again.",
            "error"
        );

    } finally {

        setPublishingState(false);

    }

}

function cancelPostAnnouncement() {

    const values = getPostFormValues();

    const hasEnteredContent = (

        values.title !== "" ||

        values.message !== ""

    );

    if (hasEnteredContent) {

        const confirmed = window.confirm(
            "Discard this announcement?\n\n" +
            "Your unsaved changes will be lost."
        );

        if (!confirmed) {

            return;

        }

    }

    window.location.assign(
        "feed.html"
    );

}

function initializePostFieldListeners() {

    const elements = getPostFormElements();

    if (elements.title) {

        elements.title.addEventListener(
            "input",
            function() {

                clearPostFieldError(
                    elements.titleError
                );

                elements.title.removeAttribute(
                    "aria-invalid"
                );

                clearPostMessage();

            }
        );

    }

    if (elements.message) {

        elements.message.addEventListener(
            "input",
            function() {

                clearPostFieldError(
                    elements.messageError
                );

                elements.message.removeAttribute(
                    "aria-invalid"
                );

                clearPostMessage();

            }
        );

    }

    if (elements.section) {

        elements.section.addEventListener(
            "change",
            function() {

                clearPostFieldError(
                    elements.sectionError
                );

                elements.section.removeAttribute(
                    "aria-invalid"
                );

                clearPostMessage();

            }
        );

    }

    const categoryRadios =
        document.querySelectorAll(
            'input[name="category"]'
        );

    categoryRadios.forEach(
        function(radio) {

            radio.addEventListener(
                "change",
                function() {

                    clearPostFieldError(
                        elements.categoryError
                    );

                    clearPostMessage();

                }
            );

        }
    );

}

function initializeSendToAllCheckbox() {

    const elements = getPostFormElements();

    if (!elements.sendToAll) {

        return;

    }

    elements.sendToAll.addEventListener(
        "change",
        function() {

            updateWholeSchoolSelection();

            clearPostMessage();

        }
    );

    updateWholeSchoolSelection();

}

function initializePostCancelButton() {

    const elements = getPostFormElements();

    if (!elements.cancelButton) {

        return;

    }

    elements.cancelButton.addEventListener(
        "click",
        cancelPostAnnouncement
    );

}

function initializePostForm() {

    const elements = getPostFormElements();

    if (!elements.form) {

        return;

    }

    elements.form.addEventListener(
        "submit",
        handlePostAnnouncement
    );

}

function initializePostPage() {

    if (getCurrentPageName() !== "post.html") {

        return;

    }

    if (!verifyPostPermission()) {

        return;

    }

    loadPostSectionOptions();

    initializePostFieldListeners();

    initializeSendToAllCheckbox();

    initializePostCancelButton();

    initializePostForm();

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializePostPage
    );

} else {

    initializePostPage();

}
