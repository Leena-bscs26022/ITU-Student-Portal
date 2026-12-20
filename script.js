
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


const firebaseConfig = {
    apiKey: "AIzaSyDf60KwD3ay4rwV_rOfeiZXb5ygwK44mbI",
    authDomain: "itu-student-portal.firebaseapp.com",
    projectId: "itu-student-portal",
    storageBucket: "itu-student-portal.firebasestorage.app",
    messagingSenderId: "728749065417",
    appId: "1:728749065417:web:e4a689cca1b72d41a1b918",
    measurementId: "G-0942LK48FY"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


let currentUser = null;
let courses = [];
let assignments = [];
let completedAssignments = [];
let currentCourseId = null;


// HTML elements

const authContainer = document.getElementById("authContainer");
const appContainer = document.getElementById("appContainer");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authMessage = document.getElementById("authMessage");
const appMessage = document.getElementById("appMessage");


// Helper function to safely display text.

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character];
    });
}


// Switch between login and registration.

document.getElementById("showRegister").addEventListener("click", function (event) {
    event.preventDefault();

    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");
    authMessage.textContent = "";
});

document.getElementById("showLogin").addEventListener("click", function (event) {
    event.preventDefault();

    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
    authMessage.textContent = "";
});


// Register a new student.

document.getElementById("register").addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        const result = await createUserWithEmailAndPassword(auth, email, password);

        await setDoc(doc(db, "users", result.user.uid), {
            name: name,
            email: email,
            createdAt: serverTimestamp()
        });

        authMessage.textContent = "Account created successfully.";
    }
    catch (error) {
        authMessage.textContent = error.message;
    }
});


// Login an existing student.

document.getElementById("login").addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        authMessage.textContent = "";
    }
    catch (error) {
        authMessage.textContent = error.message;
    }
});


// Logout.

document.getElementById("logoutBtn").addEventListener("click", async function () {
    try {
        await signOut(auth);
    }
    catch (error) {
        showMessage(error.message);
    }
});


// Monitor login status.

onAuthStateChanged(auth, async function (user) {
    if (user) {
        currentUser = user;

        authContainer.classList.add("hidden");
        appContainer.classList.remove("hidden");

        await loadUserProfile();
        await loadData();
        showSection("dashboard");
    }
    else {
        currentUser = null;

        authContainer.classList.remove("hidden");
        appContainer.classList.add("hidden");
    }
});


// Load the student's profile.

async function loadUserProfile() {
    document.getElementById("profileEmail").textContent = currentUser.email;

    try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));

        if (userDoc.exists()) {
            const name = userDoc.data().name || currentUser.email;

            document.getElementById("welcomeName").textContent = name;
            document.getElementById("profileName").textContent = name;
        }
        else {
            document.getElementById("welcomeName").textContent = currentUser.email;
            document.getElementById("profileName").textContent = "Name not available";
        }
    }
    catch (error) {
        showMessage(error.message);
    }
}


// Load courses, assignments and completion status.

async function loadData() {
    try {
        const courseSnapshot = await getDocs(collection(db, "courses"));
        const assignmentSnapshot = await getDocs(collection(db, "assignments"));

        const completedSnapshot = await getDocs(
            collection(db, "users", currentUser.uid, "completedAssignments")
        );

        courses = [];
        assignments = [];
        completedAssignments = [];

        courseSnapshot.forEach(function (item) {
            courses.push({
                id: item.id,
                ...item.data()
            });
        });

        assignmentSnapshot.forEach(function (item) {
            assignments.push({
                id: item.id,
                ...item.data()
            });
        });

        completedSnapshot.forEach(function (item) {
            completedAssignments.push(item.id);
        });

        renderCourses();
        renderAssignments();
        renderDashboard();
        updateCourseOptions();
    }
    catch (error) {
        showMessage(error.message);
    }
}


// Navigation between sections.

const navButtons = document.querySelectorAll(".nav-btn");

navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        showSection(button.dataset.section);
    });
});


function showSection(sectionName) {
    const sections = document.querySelectorAll(".section");

    sections.forEach(function (section) {
        section.classList.add("hidden");
    });

    document.getElementById(sectionName).classList.remove("hidden");

    navButtons.forEach(function (button) {
        button.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(function (button) {
        if (button.dataset.section === sectionName) {
            button.classList.add("active");
        }
    });

    appMessage.textContent = "";
}


// Add a new course.

document.getElementById("courseForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("courseName").value.trim();
    const code = document.getElementById("courseCode").value.trim();
    const instructor = document.getElementById("instructorName").value.trim();
    const description = document.getElementById("courseDescription").value.trim();

    try {
        await addDoc(collection(db, "courses"), {
            name: name,
            code: code,
            instructor: instructor,
            description: description,
            createdAt: serverTimestamp()
        });

        event.target.reset();
        showMessage("Course added successfully.");

        await loadData();
    }
    catch (error) {
        showMessage(error.message);
    }
});


// Display all courses.

function renderCourses() {
    const courseList = document.getElementById("courseList");
    const dashboardCourses = document.getElementById("dashboardCourses");

    courseList.innerHTML = "";
    dashboardCourses.innerHTML = "";

    if (courses.length === 0) {
        courseList.innerHTML = "<p>No courses have been added yet.</p>";
        dashboardCourses.innerHTML = "<p>No courses available.</p>";
        return;
    }

    courses.forEach(function (course) {
        const card = `
            <div class="course-card">
                <h3>${escapeHTML(course.name)}</h3>
                <p><strong>Code:</strong> ${escapeHTML(course.code)}</p>
                <p><strong>Instructor:</strong> ${escapeHTML(course.instructor)}</p>
                <p>${escapeHTML(course.description)}</p>
                <button class="view-course" data-id="${escapeHTML(course.id)}">
                    View Details
                </button>
            </div>
        `;

        courseList.innerHTML += card;
        dashboardCourses.innerHTML += card;
    });

    document.querySelectorAll(".view-course").forEach(function (button) {
        button.addEventListener("click", function () {
            showCourseDetails(button.dataset.id);
        });
    });
}


// Display the details of one course.

function showCourseDetails(courseId) {
    const course = courses.find(function (item) {
        return item.id === courseId;
    });

    if (!course) {
        return;
    }

    currentCourseId = courseId;

    const courseAssignments = assignments.filter(function (item) {
        return item.courseId === courseId;
    });

    let assignmentHTML = "";

    if (courseAssignments.length === 0) {
        assignmentHTML = "<p>No assignments for this course.</p>";
    }
    else {
        courseAssignments.forEach(function (assignment) {
            assignmentHTML += `
                <p>
                    <strong>${escapeHTML(assignment.title)}</strong>
                    — Deadline: ${escapeHTML(assignment.deadline)}
                </p>
            `;
        });
    }

    const details = document.getElementById("courseDetails");

    details.innerHTML = `
        <h2>${escapeHTML(course.name)}</h2>
        <p><strong>Course Code:</strong> ${escapeHTML(course.code)}</p>
        <p><strong>Instructor:</strong> ${escapeHTML(course.instructor)}</p>
        <p><strong>Description:</strong> ${escapeHTML(course.description)}</p>

        <h3>Course Assignments</h3>
        ${assignmentHTML}

        <button id="closeDetails">Close Details</button>
    `;

    details.classList.remove("hidden");

    document.getElementById("closeDetails").addEventListener("click", function () {
        details.classList.add("hidden");
        currentCourseId = null;
    });

    details.scrollIntoView({ behavior: "smooth" });
}


// Fill the course selection list for assignments.

function updateCourseOptions() {
    const select = document.getElementById("assignmentCourse");

    select.innerHTML = '<option value="">Select a course</option>';

    courses.forEach(function (course) {
        const option = document.createElement("option");

        option.value = course.id;
        option.textContent = course.name + " (" + course.code + ")";

        select.appendChild(option);
    });
}


// Create an assignment.

document.getElementById("assignmentForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const title = document.getElementById("assignmentTitle").value.trim();
    const courseId = document.getElementById("assignmentCourse").value;
    const description = document.getElementById("assignmentDescription").value.trim();
    const deadline = document.getElementById("assignmentDeadline").value;

    const course = courses.find(function (item) {
        return item.id === courseId;
    });

    if (!course) {
        showMessage("Please select a valid course.");
        return;
    }

    try {
        await addDoc(collection(db, "assignments"), {
            title: title,
            courseId: courseId,
            courseName: course.name,
            description: description,
            deadline: deadline,
            createdAt: serverTimestamp()
        });

        event.target.reset();
        showMessage("Assignment created successfully.");

        await loadData();
    }
    catch (error) {
        showMessage(error.message);
    }
});


// Check whether an assignment is completed.

function isCompleted(assignmentId) {
    return completedAssignments.includes(assignmentId);
}


// Display assignments.

function renderAssignments() {
    const assignmentList = document.getElementById("assignmentList");
    const dashboardAssignments = document.getElementById("dashboardAssignments");

    assignmentList.innerHTML = "";
    dashboardAssignments.innerHTML = "";

    if (assignments.length === 0) {
        assignmentList.innerHTML = "<p>No assignments available.</p>";
        dashboardAssignments.innerHTML = "<p>No upcoming assignments.</p>";
        return;
    }

    const sortedAssignments = [...assignments].sort(function (a, b) {
        return (a.deadline || "").localeCompare(b.deadline || "");
    });

    sortedAssignments.forEach(function (assignment) {
        const completed = isCompleted(assignment.id);

        const status = completed
            ? '<span class="completed">Completed</span>'
            : '<span class="pending">Pending</span>';

        const button = completed
            ? ""
            : `<button class="complete-btn" data-id="${escapeHTML(assignment.id)}">
                    Mark as Completed
               </button>`;

        const card = `
            <div class="assignment-card">
                <h3>${escapeHTML(assignment.title)}</h3>
                <p><strong>Course:</strong> ${escapeHTML(assignment.courseName)}</p>
                <p><strong>Description:</strong> ${escapeHTML(assignment.description)}</p>
                <p><strong>Deadline:</strong> ${escapeHTML(assignment.deadline)}</p>
                <p><strong>Status:</strong> ${status}</p>
                ${button}
            </div>
        `;

        assignmentList.innerHTML += card;

        if (!completed) {
            dashboardAssignments.innerHTML += card;
        }
    });

    if (dashboardAssignments.innerHTML === "") {
        dashboardAssignments.innerHTML = "<p>All assignments completed.</p>";
    }

    document.querySelectorAll(".complete-btn").forEach(function (button) {
        button.addEventListener("click", async function () {
            await markCompleted(button.dataset.id);
        });
    });
}


// Save completion status for the current student.

async function markCompleted(assignmentId) {
    try {
        await setDoc(
            doc(db, "users", currentUser.uid, "completedAssignments", assignmentId),
            {
                completed: true,
                completedAt: serverTimestamp()
            }
        );

        showMessage("Assignment marked as completed.");

        await loadData();
    }
    catch (error) {
        showMessage(error.message);
    }
}


// Update dashboard statistics.

function renderDashboard() {
    const completedCount = completedAssignments.length;
    const pendingCount = assignments.length - completedCount;

    document.getElementById("courseCount").textContent = courses.length;
    document.getElementById("pendingCount").textContent = pendingCount;
    document.getElementById("completedCount").textContent = completedCount;
}


// Display application messages.

function showMessage(message) {
    appMessage.textContent = message;
}
