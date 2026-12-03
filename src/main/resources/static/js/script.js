// ===== CSRF TOKEN HANDLING =====

let csrfToken = null;

async function getCsrfToken() {
  const response = await fetch("/api/auth/csrf", {
    credentials: "same-origin",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve security token");
  }

  const data = await response.json();
  csrfToken = data.token;

  return csrfToken;
}
// ===== LOGIN ROLE SELECTION =====

const roleButtons = document.querySelectorAll(".role-btn");
const selectedRole = document.getElementById("selectedRole");

roleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    roleButtons.forEach((btn) => btn.classList.remove("active"));

    button.classList.add("active");

    selectedRole.value = button.dataset.role;
  });
});

// ===== BACKEND LOGIN AUTHENTICATION =====

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const universityId = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const role = document.getElementById("selectedRole").value;
    const message = document.getElementById("loginMessage");
    const loginButton = loginForm.querySelector(".login-submit");

    message.style.color = "#D97706";
    message.textContent = "Verifying your credentials...";
    loginButton.disabled = true;

    try {
      const token = await getCsrfToken();

      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({
          universityId,
          password,
          role: role.toUpperCase(),
        }),
      });

      const result = await response.json();

      if (response.ok) {
        message.style.color = "#15803D";
        message.textContent = "Login successful! Redirecting...";

        const dashboards = {
          STUDENT: "student-dashboard.html",
          TEACHER: "teacher-dashboard.html",
          ADMIN: "admin-dashboard.html",
        };

        setTimeout(() => {
          window.location.href = dashboards[result.role.toUpperCase()];
        }, 1000);
      } else {
        message.style.color = "#DC2626";
        message.textContent = result.message || "Invalid login credentials.";
      }
    } catch (error) {
      console.error("Login error:", error);
      message.style.color = "#DC2626";
      message.textContent = "Unable to connect to the server.";
    } finally {
      loginButton.disabled = false;
    }
  });
}

// ===== COMPLAINT SUBMISSION - BACKEND API =====

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {
  complaintForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const category = document.getElementById("category").value;
    const department = document.getElementById("department").value;
    const title = document.getElementById("complaintTitle").value.trim();
    const description = document.getElementById("description").value.trim();
    const confirmation = document.getElementById("confirmDetails").checked;

    const message = document.getElementById("complaintMessage");
    const submitButton = complaintForm.querySelector('button[type="submit"]');

    // Validate confirmation
    if (!confirmation) {
      message.style.color = "#DC2626";
      message.textContent = "Please confirm that your information is accurate.";
      return;
    }

    // Validate required fields
    if (!category || !department || !title || !description) {
      message.style.color = "#DC2626";
      message.textContent = "Please complete all required fields.";
      return;
    }

    try {
      submitButton.disabled = true;
      message.style.color = "#D97706";
      message.textContent = "Submitting your complaint...";

      // Get CSRF security token
      const token = await getCsrfToken();

      // Send complaint to Spring Boot backend
      const response = await fetch("/api/complaints/submit", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({
          category: category,
          department: department,
          title: title,
          description: description,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        message.style.color = "#15803D";

        message.textContent =
          "Complaint submitted successfully! " +
          "Complaint ID: " +
          result.complaintId +
          " | Tracking PIN: " +
          result.trackingPin +
          ". Save these details securely.";

        complaintForm.reset();
      } else {
        message.style.color = "#DC2626";
        message.textContent = result.message || "Complaint submission failed.";
      }
    } catch (error) {
      console.error("Complaint submission error:", error);

      message.style.color = "#DC2626";
      message.textContent =
        "Unable to submit your complaint. Please try again.";
    } finally {
      submitButton.disabled = false;
    }
  });
}

// ===== TRACK COMPLAINT - BACKEND API =====

const trackingForm = document.getElementById("trackingForm");

if (trackingForm) {
  const urlParameters = new URLSearchParams(window.location.search);
  const complaintIdFromUrl = urlParameters.get("id");

  if (complaintIdFromUrl) {
    document.getElementById("trackingComplaintId").value = complaintIdFromUrl;
  }

  trackingForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const complaintId = document
      .getElementById("trackingComplaintId")
      .value.trim();

    const trackingPin = document.getElementById("trackingPin").value.trim();

    const message = document.getElementById("trackingMessage");
    const progress = document.getElementById("complaintProgress");

    if (!/^\d{6}$/.test(trackingPin)) {
      message.style.color = "#DC2626";
      message.textContent = "Tracking PIN must contain exactly 6 digits.";
      progress.style.display = "none";
      return;
    }

    try {
      message.style.color = "#D97706";
      message.textContent = "Verifying complaint details...";
      progress.style.display = "none";

      const token = await getCsrfToken();

      const response = await fetch("/api/complaints/track", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({
          complaintId: complaintId,
          trackingPin: trackingPin,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to track complaint.");
      }

      // Normalize the complaint status
      const status = String(result.status || "")
        .trim()
        .toUpperCase()
        .replaceAll(" ", "_");

      // Display complaint details
      document.getElementById("resultComplaintId").textContent =
        result.complaintId || complaintId;

      document.getElementById("resultComplaintTitle").textContent =
        result.title || "Not available";

      document.getElementById("resultComplaintCategory").textContent =
        result.category || "Not available";

      document.getElementById("resultComplaintStatus").textContent =
        status.replaceAll("_", " ");

      document.getElementById("resultComplaintDate").textContent =
        result.dateSubmitted
          ? new Date(result.dateSubmitted).toLocaleDateString("en-IN")
          : "Not available";

      // Determine completed timeline stages
      const statusProgress = {
        PENDING: 1,
        UNDER_REVIEW: 2,
        IN_PROGRESS: 3,
        RESOLVED: 4,
      };

      const completedSteps = statusProgress[status] || 1;

      const timelineSteps = document.querySelectorAll(
        "#complaintProgress .timeline-step",
      );

      timelineSteps.forEach((step, index) => {
        step.classList.toggle("active", index < completedSteps);
      });

      // Display resolution remarks when supplied by backend
      const remarksSection = document.getElementById(
        "resolutionRemarksSection",
      );

      const remarksText = document.getElementById("resolutionRemarksText");

      if (
        status === "RESOLVED" &&
        result.resolutionRemarks &&
        result.resolutionRemarks.trim() !== ""
      ) {
        remarksText.textContent = result.resolutionRemarks;
        remarksSection.style.display = "block";
      } else {
        remarksText.textContent = "";
        remarksSection.style.display = "none";
      }

      message.style.color = "#15803D";
      message.textContent =
        "Complaint verified successfully. Current status: " +
        status.replaceAll("_", " ");

      progress.style.display = "block";
    } catch (error) {
      console.error("Tracking error:", error);

      message.style.color = "#DC2626";
      message.textContent =
        error.message || "Unable to track complaint. Please try again.";

      progress.style.display = "none";
    }
  });
}

// ===== END TRACK COMPLAINT =====

// ===== MY COMPLAINTS PAGE - BACKEND API =====

const complaintsTableBody = document.getElementById("complaintsTableBody");

if (complaintsTableBody) {
  const complaintSearch = document.getElementById("complaintSearch");
  const statusFilter = document.getElementById("statusFilter");
  const categoryFilter = document.getElementById("categoryFilter");

  let studentComplaints = [];

  function displayComplaints() {
    const searchText = complaintSearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedCategory = categoryFilter.value;

    const filteredComplaints = studentComplaints.filter((complaint) => {
      const matchesSearch =
        complaint.complaintId.toLowerCase().includes(searchText) ||
        complaint.title.toLowerCase().includes(searchText);

      const matchesStatus =
        !selectedStatus ||
        complaint.status.toUpperCase().replaceAll("_", " ") ===
          selectedStatus.toUpperCase();

      const matchesCategory =
        !selectedCategory || complaint.category === selectedCategory;

      return matchesSearch && matchesStatus && matchesCategory;
    });

    complaintsTableBody.innerHTML = "";

    if (filteredComplaints.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.className = "empty-table";
      cell.textContent =
        studentComplaints.length === 0
          ? "No complaints submitted yet."
          : "No complaints match your search or filters.";

      row.appendChild(cell);
      complaintsTableBody.appendChild(row);
      return;
    }

    filteredComplaints.forEach((complaint) => {
      const row = document.createElement("tr");

      const values = [
        complaint.complaintId,
        complaint.title,
        complaint.category,
        new Date(complaint.dateSubmitted).toLocaleDateString("en-IN"),
        complaint.status.replaceAll("_", " "),
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");
      const trackLink = document.createElement("a");

      trackLink.href =
        "track-complaint.html?id=" + encodeURIComponent(complaint.complaintId);

      trackLink.textContent = "Track";
      trackLink.className = "dashboard-primary-btn";
      trackLink.style.textDecoration = "none";

      actionCell.appendChild(trackLink);
      row.appendChild(actionCell);

      complaintsTableBody.appendChild(row);
    });
  }

  async function loadMyComplaints() {
    try {
      complaintsTableBody.innerHTML =
        '<tr><td colspan="6" class="empty-table">Loading complaints...</td></tr>';

      const response = await fetch("/api/complaints/my", {
        method: "GET",
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load complaints.");
      }

      studentComplaints = result;
      displayComplaints();
    } catch (error) {
      console.error("My Complaints error:", error);

      complaintsTableBody.innerHTML = "";

      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.className = "empty-table";
      cell.textContent = error.message;

      row.appendChild(cell);
      complaintsTableBody.appendChild(row);
    }
  }

  complaintSearch.addEventListener("input", displayComplaints);
  statusFilter.addEventListener("change", displayComplaints);
  categoryFilter.addEventListener("change", displayComplaints);

  loadMyComplaints();
}

// ===== ADMIN COMPLAINT MANAGEMENT - MYSQL BACKEND =====

const adminTableBody = document.getElementById("adminComplaintsTableBody");

if (adminTableBody) {
  const adminSearch = document.getElementById("adminComplaintSearch");
  const adminStatus = document.getElementById("adminStatusFilter");
  const adminCategory = document.getElementById("adminCategoryFilter");

  let adminComplaints = [];

  function getStatusLabel(status) {
    const labels = {
      PENDING: "Pending",
      UNDER_REVIEW: "Under Review",
      IN_PROGRESS: "In Progress",
      RESOLVED: "Resolved",
    };

    return labels[status] || status.replaceAll("_", " ");
  }

  function displayAdminComplaints() {
    document.getElementById("adminTotalComplaints").textContent =
      adminComplaints.length;

    document.getElementById("adminPendingComplaints").textContent =
      adminComplaints.filter((c) => c.status === "PENDING").length;

    document.getElementById("adminInProgressComplaints").textContent =
      adminComplaints.filter((c) => c.status === "IN_PROGRESS").length;

    document.getElementById("adminResolvedComplaints").textContent =
      adminComplaints.filter((c) => c.status === "RESOLVED").length;

    const search = adminSearch.value.trim().toLowerCase();

    const filtered = adminComplaints.filter((c) => {
      const matchesSearch =
        c.complaintId.toLowerCase().includes(search) ||
        c.title.toLowerCase().includes(search);

      const matchesStatus =
        !adminStatus.value || getStatusLabel(c.status) === adminStatus.value;

      const matchesCategory =
        !adminCategory.value || c.category === adminCategory.value;

      return matchesSearch && matchesStatus && matchesCategory;
    });

    adminTableBody.innerHTML = "";

    if (filtered.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "empty-table";
      cell.textContent = "No complaints found.";

      row.appendChild(cell);
      adminTableBody.appendChild(row);
      return;
    }

    filtered.forEach((c) => {
      const row = document.createElement("tr");

      const date = c.dateSubmitted
        ? new Date(c.dateSubmitted).toLocaleDateString("en-IN")
        : "N/A";

      const values = [
        c.complaintId,
        c.title,
        c.category,
        c.department,
        date,
        getStatusLabel(c.status),
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value ?? "N/A";
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");
      actionCell.textContent = "Assignment coming next";

      row.appendChild(actionCell);
      adminTableBody.appendChild(row);
    });
  }

  async function loadAdminComplaints() {
    try {
      adminTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-table">
                        Loading complaints from database...
                    </td>
                </tr>
            `;

      const response = await fetch("/api/complaints/admin/all", {
        method: "GET",
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load complaints");
      }

      adminComplaints = result;
      displayAdminComplaints();
    } catch (error) {
      adminTableBody.innerHTML = "";

      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "empty-table";
      cell.textContent = error.message;

      row.appendChild(cell);
      adminTableBody.appendChild(row);
    }
  }

  adminSearch.addEventListener("input", displayAdminComplaints);
  adminStatus.addEventListener("change", displayAdminComplaints);
  adminCategory.addEventListener("change", displayAdminComplaints);

  loadAdminComplaints();
}

// ===== ADMIN COMPLAINT ASSIGNMENTS - MYSQL BACKEND =====

const assignmentButton = document.getElementById("assignComplaintButton");

if (assignmentButton) {
  const complaintSelect = document.getElementById("assignmentComplaint");
  const teacherSelect = document.getElementById("assignmentTeacher");
  const assignmentMessage = document.getElementById("assignmentMessage");
  const assignmentTable = document.getElementById("assignmentTableBody");

  let availableComplaints = [];
  let availableTeachers = [];

  // Load unassigned complaints from MySQL
  async function loadUnassignedComplaints() {
    const response = await fetch("/api/complaints/admin/unassigned", {
      method: "GET",
      credentials: "same-origin",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to load complaints.");
    }

    availableComplaints = result;

    complaintSelect.innerHTML = '<option value="">Select a complaint</option>';

    availableComplaints.forEach((complaint) => {
      const option = document.createElement("option");
      option.value = complaint.complaintId;
      option.textContent = complaint.complaintId + " - " + complaint.title;

      complaintSelect.appendChild(option);
    });
  }

  // Load active teachers from MySQL
  async function loadAssignmentTeachers() {
    const response = await fetch("/api/complaints/admin/teachers", {
      method: "GET",
      credentials: "same-origin",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to load teachers.");
    }

    availableTeachers = result;

    teacherSelect.innerHTML = '<option value="">Select a teacher</option>';

    availableTeachers.forEach((teacher) => {
      const option = document.createElement("option");
      option.value = teacher.id;
      option.textContent = teacher.fullName + " (" + teacher.universityId + ")";

      teacherSelect.appendChild(option);
    });
  }

  // Assign complaint through Spring Boot
  assignmentButton.addEventListener("click", async function () {
    const complaintId = complaintSelect.value;
    const teacherId = teacherSelect.value;

    if (!complaintId || !teacherId) {
      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent =
        "Please select both a complaint and a teacher.";
      return;
    }

    try {
      assignmentButton.disabled = true;
      assignmentMessage.style.color = "#D97706";
      assignmentMessage.textContent = "Assigning complaint...";

      const token = await getCsrfToken();

      const response = await fetch("/api/complaints/admin/assign", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({
          complaintId: complaintId,
          teacherId: teacherId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Assignment failed.");
      }

      assignmentMessage.style.color = "#15803D";
      assignmentMessage.textContent =
        "Successfully assigned to " + result.teacherName + ".";

      complaintSelect.value = "";
      teacherSelect.value = "";

      await loadUnassignedComplaints();
    } catch (error) {
      console.error("Assignment error:", error);
      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent = error.message;
    } finally {
      assignmentButton.disabled = false;
    }
  });

  // Initial page loading
  async function initializeAssignments() {
    try {
      assignmentMessage.textContent = "Loading assignment data...";

      await Promise.all([loadUnassignedComplaints(), loadAssignmentTeachers()]);

      assignmentMessage.textContent = "";

      assignmentTable.innerHTML =
        '<tr><td colspan="6" class="empty-table">' +
        "Assignment records will be connected next." +
        "</td></tr>";
    } catch (error) {
      console.error("Assignment loading error:", error);

      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent = error.message;
    }
  }

  initializeAssignments();
}

// ===== TEACHER ASSIGNED COMPLAINTS - MYSQL BACKEND =====

const teacherTableBody = document.getElementById("teacherComplaintsTableBody");

if (teacherTableBody) {
  const teacherSearch = document.getElementById("teacherComplaintSearch");
  const teacherStatusFilter = document.getElementById("teacherStatusFilter");

  let teacherComplaints = [];

  function updateTeacherStatistics() {
    document.getElementById("teacherTotalAssigned").textContent =
      teacherComplaints.length;

    document.getElementById("teacherPending").textContent =
      teacherComplaints.filter((c) => c.status === "PENDING").length;

    document.getElementById("teacherInProgress").textContent =
      teacherComplaints.filter((c) => c.status === "IN_PROGRESS").length;

    document.getElementById("teacherResolved").textContent =
      teacherComplaints.filter((c) => c.status === "RESOLVED").length;
  }

  function displayTeacherComplaints() {
    const searchText = teacherSearch.value.trim().toLowerCase();
    const selectedStatus = teacherStatusFilter.value;

    updateTeacherStatistics();

    const filtered = teacherComplaints.filter((complaint) => {
      const matchesSearch =
        (complaint.complaintId || "").toLowerCase().includes(searchText) ||
        (complaint.title || "").toLowerCase().includes(searchText);

      const matchesStatus =
        !selectedStatus || complaint.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });

    teacherTableBody.innerHTML = "";

    if (filtered.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "empty-table";
      cell.textContent = "No matching assigned complaints found.";

      row.appendChild(cell);
      teacherTableBody.appendChild(row);
      return;
    }

    filtered.forEach((complaint) => {
      const row = document.createElement("tr");

      const values = [
        complaint.complaintId,
        complaint.title,
        complaint.category,
        complaint.department,
        complaint.dateSubmitted
          ? new Date(complaint.dateSubmitted).toLocaleDateString("en-IN")
          : "N/A",
        complaint.status.replaceAll("_", " "),
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value ?? "";
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");
      const button = document.createElement("button");

      button.type = "button";
      button.className = "dashboard-primary-btn";

      button.textContent =
        complaint.status === "RESOLVED" ? "Resolved" : "Update Status";

      button.disabled = complaint.status === "RESOLVED";

      if (complaint.status !== "RESOLVED") {
        button.addEventListener("click", () => {
          openTeacherUpdateForm(complaint);
        });
      }

      actionCell.appendChild(button);
      row.appendChild(actionCell);

      teacherTableBody.appendChild(row);
    });
  }

  async function loadTeacherComplaints() {
    try {
      teacherTableBody.innerHTML =
        '<tr><td colspan="7" class="empty-table">Loading complaints...</td></tr>';

      const response = await fetch("/api/complaints/assigned", {
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load assigned complaints.",
        );
      }

      teacherComplaints = result.map((c) => ({
        ...c,
        status: (c.status || "PENDING").toUpperCase(),
      }));

      displayTeacherComplaints();
    } catch (error) {
      console.error("Teacher complaints error:", error);

      teacherTableBody.innerHTML = "";

      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "empty-table";
      cell.textContent = error.message;

      row.appendChild(cell);
      teacherTableBody.appendChild(row);
    }
  }

  function openTeacherUpdateForm(complaint) {
    const oldPanel = document.getElementById("teacherUpdatePanel");
    if (oldPanel) oldPanel.remove();

    const panel = document.createElement("section");
    panel.id = "teacherUpdatePanel";
    panel.className = "dashboard-section";

    const heading = document.createElement("h2");
    heading.textContent = "Update Complaint";

    const info = document.createElement("p");
    info.textContent = complaint.complaintId + " — " + complaint.title;

    const statusLabel = document.createElement("label");
    statusLabel.textContent = "Complaint Status";

    const statusSelect = document.createElement("select");

    [
      { value: "IN_PROGRESS", text: "In Progress" },
      { value: "RESOLVED", text: "Resolved" },
    ].forEach((item) => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.text;
      statusSelect.appendChild(option);
    });

    const remarksLabel = document.createElement("label");
    remarksLabel.textContent = "Resolution Remarks";

    const remarks = document.createElement("textarea");
    remarks.rows = 4;
    remarks.maxLength = 2000;
    remarks.placeholder = "Enter the action taken or resolution details...";

    const message = document.createElement("p");

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "dashboard-primary-btn";
    saveButton.textContent = "Save Update";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.style.marginLeft = "10px";

    cancelButton.addEventListener("click", () => panel.remove());

    saveButton.addEventListener("click", async () => {
      const newStatus = statusSelect.value;
      const resolutionRemarks = remarks.value.trim();

      if (newStatus === "RESOLVED" && !resolutionRemarks) {
        message.textContent =
          "Resolution remarks are required to resolve a complaint.";
        message.style.color = "#DC2626";
        return;
      }

      try {
        saveButton.disabled = true;
        message.textContent = "Saving update...";
        message.style.color = "#2563EB";

        const token = await getCsrfToken();

        const response = await fetch("/api/complaints/teacher/update-status", {
          method: "PUT",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": token,
          },
          body: JSON.stringify({
            complaintId: complaint.complaintId,
            status: newStatus,
            resolutionRemarks: resolutionRemarks,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to update complaint.");
        }

        message.textContent = "Complaint updated successfully!";
        message.style.color = "#15803D";

        await loadTeacherComplaints();

        panel.remove();
      } catch (error) {
        console.error("Complaint update error:", error);

        message.textContent = error.message;
        message.style.color = "#DC2626";

        saveButton.disabled = false;
      }
    });

    panel.appendChild(heading);
    panel.appendChild(info);
    panel.appendChild(statusLabel);
    panel.appendChild(statusSelect);
    panel.appendChild(remarksLabel);
    panel.appendChild(remarks);
    panel.appendChild(message);
    panel.appendChild(saveButton);
    panel.appendChild(cancelButton);

    document.querySelector(".dashboard-main").appendChild(panel);

    panel.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  teacherSearch.addEventListener("input", displayTeacherComplaints);
  teacherStatusFilter.addEventListener("change", displayTeacherComplaints);

  loadTeacherComplaints();
}
// ===== STUDENT REGISTRATION =====

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const universityId = document.getElementById("universityId").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("registerMessage");

    // Check password confirmation
    if (password !== confirmPassword) {
      message.style.color = "#DC2626";
      message.textContent = "Passwords do not match.";
      return;
    }

    // Check required fields
    if (!fullName || !universityId || !password) {
      message.style.color = "#DC2626";
      message.textContent = "Please fill in all required fields.";
      return;
    }

    try {
      message.style.color = "#D97706";
      message.textContent = "Registering your account...";

      const token = await getCsrfToken();

      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify({
          fullName: fullName,
          universityId: universityId,
          password: password,
          role: "STUDENT",
        }),
      });

      const result = await response.json();

      if (response.ok) {
        message.style.color = "#15803D";
        message.textContent =
          "Registration successful! Redirecting to login...";

        registerForm.reset();

        setTimeout(() => {
          window.location.href = "login.html";
        }, 1500);
      } else {
        message.style.color = "#DC2626";
        message.textContent = result.message || "Registration failed.";
      }
    } catch (error) {
      console.error("Registration error:", error);

      message.style.color = "#DC2626";
      message.textContent =
        "Unable to connect to the server. Please try again.";
    }
  });
}

// ===== ADMIN CREATE TEACHER ACCOUNT =====

const createTeacherForm = document.getElementById("createTeacherForm");

if (createTeacherForm) {
  createTeacherForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("teacherCreateMessage");
    const submitButton = createTeacherForm.querySelector(
      'button[type="submit"]',
    );

    const teacherData = {
      fullName: document.getElementById("teacherFullName").value.trim(),
      universityId: document.getElementById("teacherUniversityId").value.trim(),
      password: document.getElementById("teacherPassword").value,
    };

    try {
      submitButton.disabled = true;
      message.textContent = "Creating teacher account...";

      const token = await getCsrfToken();

      const response = await fetch("/api/auth/admin/create-teacher", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-XSRF-TOKEN": token,
        },
        body: JSON.stringify(teacherData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create teacher account");
      }

      message.textContent = result.message;
      message.style.color = "green";

      createTeacherForm.reset();
    } catch (error) {
      message.textContent = error.message;
      message.style.color = "red";
    } finally {
      submitButton.disabled = false;
    }
  });
}

// ===== ADMIN REGISTERED TEACHERS TABLE =====

const teachersTableBody = document.getElementById("teachersTableBody");

if (teachersTableBody) {
  const teacherSearch = document.getElementById("teacherSearch");
  const teacherAccountFilter = document.getElementById("teacherAccountFilter");

  let registeredTeachers = [];

  function displayTeachers() {
    const searchText = teacherSearch.value.trim().toLowerCase();
    const selectedFilter = teacherAccountFilter.value;

    document.getElementById("totalTeachers").textContent =
      registeredTeachers.length;

    document.getElementById("activeTeachers").textContent =
      registeredTeachers.filter((t) => t.active).length;

    document.getElementById("inactiveTeachers").textContent =
      registeredTeachers.filter((t) => !t.active).length;

    const filteredTeachers = registeredTeachers.filter((teacher) => {
      const matchesSearch =
        teacher.fullName.toLowerCase().includes(searchText) ||
        teacher.universityId.toLowerCase().includes(searchText);

      const status = teacher.active ? "Active" : "Inactive";
      const matchesStatus = !selectedFilter || status === selectedFilter;

      return matchesSearch && matchesStatus;
    });

    teachersTableBody.innerHTML = "";

    if (filteredTeachers.length === 0) {
      teachersTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-table">
                        No teacher records found.
                    </td>
                </tr>
            `;
      return;
    }

    filteredTeachers.forEach((teacher) => {
      const row = document.createElement("tr");

      const idCell = document.createElement("td");
      idCell.textContent = teacher.universityId;

      const nameCell = document.createElement("td");
      nameCell.textContent = teacher.fullName;

      const statusCell = document.createElement("td");
      statusCell.textContent = teacher.active ? "Active" : "Inactive";

      const actionCell = document.createElement("td");
      actionCell.textContent = "—";

      row.append(idCell, nameCell, statusCell, actionCell);
      teachersTableBody.appendChild(row);
    });
  }

  async function loadRegisteredTeachers() {
    try {
      teachersTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-table">
                        Loading teacher records...
                    </td>
                </tr>
            `;

      const response = await fetch("/api/auth/admin/teachers", {
        method: "GET",
        credentials: "same-origin",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load teachers");
      }

      registeredTeachers = result;
      displayTeachers();
    } catch (error) {
      teachersTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-table">
                        ${error.message}
                    </td>
                </tr>
            `;
    }
  }

  teacherSearch.addEventListener("input", displayTeachers);
  teacherAccountFilter.addEventListener("change", displayTeachers);

  loadRegisteredTeachers();
}

// ===== STUDENT DASHBOARD STATISTICS - BACKEND API =====

const studentTotalElement = document.getElementById("studentTotalComplaints");

const studentPendingElement = document.getElementById(
  "studentPendingComplaints",
);

const studentInProgressElement = document.getElementById(
  "studentInProgressComplaints",
);

const studentResolvedElement = document.getElementById(
  "studentResolvedComplaints",
);

if (
  studentTotalElement &&
  studentPendingElement &&
  studentInProgressElement &&
  studentResolvedElement
) {
  async function loadStudentDashboardStats() {
    try {
      const response = await fetch("/api/complaints/my", {
        method: "GET",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      const complaints = await response.json();

      if (!response.ok) {
        throw new Error(
          complaints.message || "Unable to load complaint statistics.",
        );
      }

      if (!Array.isArray(complaints)) {
        throw new Error("Invalid complaint data received from server.");
      }

      const total = complaints.length;

      const pending = complaints.filter(
        (complaint) => complaint.status?.toUpperCase() === "PENDING",
      ).length;

      const inProgress = complaints.filter(
        (complaint) => complaint.status?.toUpperCase() === "IN_PROGRESS",
      ).length;

      const resolved = complaints.filter(
        (complaint) => complaint.status?.toUpperCase() === "RESOLVED",
      ).length;

      studentTotalElement.textContent = total;
      studentPendingElement.textContent = pending;
      studentInProgressElement.textContent = inProgress;
      studentResolvedElement.textContent = resolved;
    } catch (error) {
      console.error("Student dashboard statistics error:", error);

      studentTotalElement.textContent = "—";
      studentPendingElement.textContent = "—";
      studentInProgressElement.textContent = "—";
      studentResolvedElement.textContent = "—";
    }
  }

  loadStudentDashboardStats();
}

// ===== END STUDENT DASHBOARD STATISTICS =====

// ===== ADMIN MANAGE STUDENTS - BACKEND API =====

const studentsTableBody = document.getElementById("studentsTableBody");

if (studentsTableBody) {
  const totalStudents = document.getElementById("totalStudents");
  const activeStudents = document.getElementById("activeStudents");
  const inactiveStudents = document.getElementById("inactiveStudents");
  const studentSearch = document.getElementById("studentSearch");
  const studentStatusFilter = document.getElementById("studentStatusFilter");

  let registeredStudents = [];

  function displayStudents() {
    const searchText = studentSearch.value.trim().toLowerCase();
    const selectedStatus = studentStatusFilter.value;

    const filteredStudents = registeredStudents.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(searchText) ||
        student.universityId.toLowerCase().includes(searchText);

      const status = student.active ? "Active" : "Inactive";
      const matchesStatus = selectedStatus === "" || selectedStatus === status;

      return matchesSearch && matchesStatus;
    });

    studentsTableBody.replaceChildren();

    if (filteredStudents.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.className = "empty-table";
      cell.textContent = "No student records found.";

      row.appendChild(cell);
      studentsTableBody.appendChild(row);
      return;
    }

    filteredStudents.forEach((student) => {
      const row = document.createElement("tr");

      const values = [
        student.universityId,
        student.fullName,
        "—",
        "—",
        student.active ? "Active" : "Inactive",
        "Registered",
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      studentsTableBody.appendChild(row);
    });
  }

  async function loadRegisteredStudents() {
    try {
      const response = await fetch("/api/auth/admin/students", {
        method: "GET",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load student records.");
      }

      if (!Array.isArray(result)) {
        throw new Error("Invalid student data received.");
      }

      registeredStudents = result;

      const total = registeredStudents.length;
      const active = registeredStudents.filter((s) => s.active).length;
      const inactive = total - active;

      totalStudents.textContent = String(total).padStart(2, "0");
      activeStudents.textContent = String(active).padStart(2, "0");
      inactiveStudents.textContent = String(inactive).padStart(2, "0");

      displayStudents();
    } catch (error) {
      console.error("Manage Students error:", error);

      studentsTableBody.replaceChildren();

      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.className = "empty-table";
      cell.textContent = error.message;

      row.appendChild(cell);
      studentsTableBody.appendChild(row);
    }
  }

  studentSearch.addEventListener("input", displayStudents);
  studentStatusFilter.addEventListener("change", displayStudents);

  loadRegisteredStudents();
}

// ===== END ADMIN MANAGE STUDENTS =====

// ===== ADMIN REPORTS & ANALYTICS =====

const reportTotal = document.getElementById("reportTotal");

if (reportTotal) {
  async function loadAdminReports() {
    const pendingElement = document.getElementById("reportPending");
    const progressElement = document.getElementById("reportInProgress");
    const resolvedElement = document.getElementById("reportResolved");
    const rateElement = document.getElementById("reportResolutionRate");

    const categoryBody = document.getElementById("categoryReportBody");
    const departmentBody = document.getElementById("departmentReportBody");

    try {
      const response = await fetch("/api/complaints/admin/all", {
        method: "GET",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      const complaints = await response.json();

      if (!response.ok) {
        throw new Error(complaints.message || "Unable to load report data.");
      }

      if (!Array.isArray(complaints)) {
        throw new Error("Invalid report data received.");
      }

      const normalize = (value) =>
        String(value || "")
          .trim()
          .toUpperCase()
          .replaceAll(" ", "_");

      const total = complaints.length;

      const pending = complaints.filter(
        (c) => normalize(c.status) === "PENDING",
      ).length;

      const inProgress = complaints.filter(
        (c) => normalize(c.status) === "IN_PROGRESS",
      ).length;

      const resolved = complaints.filter(
        (c) => normalize(c.status) === "RESOLVED",
      ).length;

      reportTotal.textContent = total;
      pendingElement.textContent = pending;
      progressElement.textContent = inProgress;
      resolvedElement.textContent = resolved;

      rateElement.textContent =
        total === 0 ? "0%" : Math.round((resolved / total) * 100) + "%";

      function buildReport(items, key, includeProgress) {
        const groups = {};

        items.forEach((complaint) => {
          const name = String(complaint[key] || "Uncategorized").trim();

          if (!groups[name]) {
            groups[name] = {
              total: 0,
              pending: 0,
              progress: 0,
              resolved: 0,
            };
          }

          groups[name].total++;

          const status = normalize(complaint.status);

          if (status === "PENDING") groups[name].pending++;
          if (status === "IN_PROGRESS") groups[name].progress++;
          if (status === "RESOLVED") groups[name].resolved++;
        });

        const entries = Object.entries(groups);

        if (entries.length === 0) {
          const row = document.createElement("tr");
          const cell = document.createElement("td");
          cell.colSpan = includeProgress ? 5 : 4;
          cell.className = "empty-table";
          cell.textContent = "No report data available.";
          row.appendChild(cell);
          return [row];
        }

        return entries.map(([name, data]) => {
          const row = document.createElement("tr");

          const values = includeProgress
            ? [name, data.total, data.pending, data.progress, data.resolved]
            : [name, data.total, data.resolved, data.pending];

          values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
          });

          return row;
        });
      }

      categoryBody.replaceChildren(
        ...buildReport(complaints, "category", true),
      );

      departmentBody.replaceChildren(
        ...buildReport(complaints, "department", false),
      );
    } catch (error) {
      console.error("Admin reports error:", error);

      reportTotal.textContent = "—";
      pendingElement.textContent = "—";
      progressElement.textContent = "—";
      resolvedElement.textContent = "—";
      rateElement.textContent = "—";

      categoryBody.innerHTML =
        '<tr><td colspan="5" class="empty-table">Unable to load category report.</td></tr>';

      departmentBody.innerHTML =
        '<tr><td colspan="4" class="empty-table">Unable to load department report.</td></tr>';
    }
  }

  loadAdminReports();
}

// ===== END ADMIN REPORTS & ANALYTICS =====
