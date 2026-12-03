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

// ===== LOGIN FORM PREVIEW =====

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = selectedRole.value;

    const message = document.getElementById("loginMessage");

    message.style.color = "#D97706";

    message.textContent =
      role +
      " login interface is ready. Backend authentication is not connected yet.";
  });
}

// ===== COMPLAINT SUBMISSION =====

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {
  complaintForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const category = document.getElementById("category").value;
    const department = document.getElementById("department").value;
    const title = document.getElementById("complaintTitle").value.trim();
    const description = document.getElementById("description").value.trim();
    const confirmation = document.getElementById("confirmDetails").checked;

    const message = document.getElementById("complaintMessage");

    if (!confirmation) {
      message.style.color = "#DC2626";
      message.textContent = "Please confirm that your information is accurate.";
      return;
    }

    // Generate a unique complaint ID
    const randomValues = new Uint32Array(2);
    crypto.getRandomValues(randomValues);

    const complaintId =
      "SNPU-" +
      new Date().getFullYear() +
      "-" +
      randomValues[0].toString(16).toUpperCase().padStart(8, "0");

    // Generate a six-digit private tracking PIN
    const pinValues = new Uint32Array(1);
    crypto.getRandomValues(pinValues);

    const trackingPin = String(pinValues[0] % 1000000).padStart(6, "0");

    const complaint = {
      complaintId: complaintId,
      trackingPin: trackingPin,
      category: category,
      department: department,
      title: title,
      description: description,
      dateSubmitted: new Date().toISOString(),
      status: "Pending",
    };

    // Save complaint in browser storage for frontend testing
    const complaints = JSON.parse(
      localStorage.getItem("snpuComplaints") || "[]",
    );

    complaints.push(complaint);

    localStorage.setItem("snpuComplaints", JSON.stringify(complaints));

    // Display confirmation
    message.style.color = "#15803D";
    message.textContent =
      "Complaint submitted successfully! Complaint ID: " +
      complaintId +
      " | Tracking PIN: " +
      trackingPin +
      ". Save these details securely.";

    complaintForm.reset();
  });
}

// ===== TRACK COMPLAINT =====

const trackingForm = document.getElementById("trackingForm");

if (trackingForm) {
  // Automatically fill Complaint ID from the URL
  const urlParameters = new URLSearchParams(window.location.search);
  const complaintIdFromUrl = urlParameters.get("id");

  if (complaintIdFromUrl) {
    document.getElementById("trackingComplaintId").value = complaintIdFromUrl;
  }

  trackingForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const complaintId = document
      .getElementById("trackingComplaintId")
      .value.trim();

    const trackingPin = document.getElementById("trackingPin").value.trim();

    const message = document.getElementById("trackingMessage");

    const complaints = JSON.parse(
      localStorage.getItem("snpuComplaints") || "[]",
    );

    const complaint = complaints.find((item) => {
      return (
        item.complaintId === complaintId && item.trackingPin === trackingPin
      );
    });

    if (!complaint) {
      message.style.color = "#DC2626";
      message.textContent =
        "Invalid Complaint ID or Tracking PIN. Please check your details.";
      return;
    }

    const submittedDate = new Date(complaint.dateSubmitted).toLocaleDateString(
      "en-IN",
    );

    message.style.color = "#15803D";
    message.textContent =
      "Complaint Found! " +
      "Title: " +
      complaint.title +
      " | Category: " +
      complaint.category +
      " | Status: " +
      complaint.status +
      " | Submitted: " +
      submittedDate;
    // Update complaint progress timeline
    const timelineSteps = document.querySelectorAll(
      "#complaintProgress .timeline-step",
    );

    const statusProgress = {
      Pending: 1,
      "Under Review": 2,
      "In Progress": 3,
      Resolved: 4,
    };

    const completedSteps = statusProgress[complaint.status] || 1;

    timelineSteps.forEach((step, index) => {
      step.classList.toggle("active", index < completedSteps);
    });
  });
}

// ===== MY COMPLAINTS PAGE =====

const complaintsTableBody = document.getElementById("complaintsTableBody");

if (complaintsTableBody) {
  const complaintSearch = document.getElementById("complaintSearch");
  const statusFilter = document.getElementById("statusFilter");
  const categoryFilter = document.getElementById("categoryFilter");

  function displayComplaints() {
    const complaints = JSON.parse(
      localStorage.getItem("snpuComplaints") || "[]",
    );

    const searchText = complaintSearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedCategory = categoryFilter.value;

    const filteredComplaints = complaints.filter((complaint) => {
      const matchesSearch =
        complaint.complaintId.toLowerCase().includes(searchText) ||
        complaint.title.toLowerCase().includes(searchText);

      const matchesStatus =
        !selectedStatus || complaint.status === selectedStatus;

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
        complaints.length === 0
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
        complaint.status,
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

  complaintSearch.addEventListener("input", displayComplaints);
  statusFilter.addEventListener("change", displayComplaints);
  categoryFilter.addEventListener("change", displayComplaints);

  displayComplaints();
}

// ===== ADMIN COMPLAINT MANAGEMENT =====

const adminTableBody = document.getElementById("adminComplaintsTableBody");

if (adminTableBody) {
  const adminSearch = document.getElementById("adminComplaintSearch");
  const adminStatus = document.getElementById("adminStatusFilter");
  const adminCategory = document.getElementById("adminCategoryFilter");

  function displayAdminComplaints() {
    const complaints = JSON.parse(
      localStorage.getItem("snpuComplaints") || "[]",
    );

    document.getElementById("adminTotalComplaints").textContent =
      complaints.length;

    document.getElementById("adminPendingComplaints").textContent =
      complaints.filter((c) => c.status === "Pending").length;

    document.getElementById("adminInProgressComplaints").textContent =
      complaints.filter((c) => c.status === "In Progress").length;

    document.getElementById("adminResolvedComplaints").textContent =
      complaints.filter((c) => c.status === "Resolved").length;

    const search = adminSearch.value.trim().toLowerCase();

    const filtered = complaints.filter((c) => {
      const matchesSearch =
        c.complaintId.toLowerCase().includes(search) ||
        c.title.toLowerCase().includes(search);

      const matchesStatus =
        !adminStatus.value || c.status === adminStatus.value;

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

      const values = [
        c.complaintId,
        c.title,
        c.category,
        c.department,
        new Date(c.dateSubmitted).toLocaleDateString("en-IN"),
        c.status,
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");

      const statusSelect = document.createElement("select");
      statusSelect.className = "admin-status-select";

      ["Pending", "Under Review", "In Progress", "Resolved"].forEach(
        (status) => {
          const option = document.createElement("option");
          option.value = status;
          option.textContent = status;
          statusSelect.appendChild(option);
        },
      );

      statusSelect.value = c.status;

      const updateButton = document.createElement("button");
      updateButton.type = "button";
      updateButton.textContent = "Update";
      updateButton.className = "dashboard-primary-btn";

      updateButton.addEventListener("click", () => {
        const newStatus = statusSelect.value;

        let resolutionRemarks = "";

        if (newStatus === "Resolved") {
          resolutionRemarks = prompt("Enter the resolution remarks:");

          if (resolutionRemarks === null) {
            return;
          }

          if (!resolutionRemarks.trim()) {
            alert("Please enter resolution remarks.");
            return;
          }
        }

        const allComplaints = JSON.parse(
          localStorage.getItem("snpuComplaints") || "[]",
        );

        const complaintIndex = allComplaints.findIndex(
          (item) => item.complaintId === c.complaintId,
        );

        if (complaintIndex === -1) {
          alert("Complaint record not found.");
          return;
        }

        allComplaints[complaintIndex].status = newStatus;
        if (newStatus === "Resolved") {
          allComplaints[complaintIndex].resolutionRemarks =
            resolutionRemarks.trim();
        }
        localStorage.setItem("snpuComplaints", JSON.stringify(allComplaints));

        alert("Complaint status updated to " + newStatus);

        displayAdminComplaints();
      });

      actionCell.appendChild(statusSelect);
      actionCell.appendChild(updateButton);
      row.appendChild(actionCell);

      adminTableBody.appendChild(row);
    });
  }

  adminSearch.addEventListener("input", displayAdminComplaints);
  adminStatus.addEventListener("change", displayAdminComplaints);
  adminCategory.addEventListener("change", displayAdminComplaints);

  displayAdminComplaints();
}

// ===== ADMIN COMPLAINT ASSIGNMENTS =====

const assignmentButton = document.getElementById("assignComplaintButton");

if (assignmentButton) {
  const complaintSelect = document.getElementById("assignmentComplaint");
  const teacherSelect = document.getElementById("assignmentTeacher");
  const remarksInput = document.getElementById("assignmentRemarks");
  const assignmentMessage = document.getElementById("assignmentMessage");
  const assignmentTable = document.getElementById("assignmentTableBody");

  // Load unassigned complaints from MySQL
  async function loadUnassignedComplaints() {
    try {
      const response = await fetch("/api/complaints/admin/unassigned", {
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Could not load complaints.");
      }

      const complaints = await response.json();

      complaintSelect.innerHTML =
        '<option value="">Select a complaint</option>';

      complaints.forEach((complaint) => {
        const option = document.createElement("option");
        option.value = complaint.complaintId;
        option.textContent = complaint.complaintId + " - " + complaint.title;
        complaintSelect.appendChild(option);
      });

      if (complaints.length === 0) {
        complaintSelect.innerHTML =
          '<option value="">No unassigned complaints available</option>';
      }
    } catch (error) {
      console.error(error);
      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent =
        "Unable to load complaints. Check your Admin login.";
    }
  }

  // Load actual teachers from MySQL
  async function loadTeachers() {
    try {
      const response = await fetch("/api/complaints/admin/teachers", {
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Could not load teachers.");
      }

      const teachers = await response.json();

      teacherSelect.innerHTML = '<option value="">Select a teacher</option>';

      teachers.forEach((teacher) => {
        const option = document.createElement("option");
        option.value = teacher.id;
        option.textContent =
          teacher.fullName + " (" + teacher.universityId + ")";
        teacherSelect.appendChild(option);
      });

      if (teachers.length === 0) {
        teacherSelect.innerHTML =
          '<option value="">No active teachers found</option>';
      }
    } catch (error) {
      console.error(error);
      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent =
        "Unable to load teachers. Check the browser console.";
    }
  }

  // Submit assignment to the backend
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
      assignmentMessage.textContent = "Complaint assigned successfully.";

      complaintSelect.value = "";
      teacherSelect.value = "";
      remarksInput.value = "";

      await loadUnassignedComplaints();
    } catch (error) {
      console.error(error);
      assignmentMessage.style.color = "#DC2626";
      assignmentMessage.textContent = error.message;
    }
  });

  // Initial loading
  loadUnassignedComplaints();
  loadTeachers();

  assignmentTable.innerHTML =
    '<tr><td colspan="6" class="empty-table">Assignment records will be connected next.</td></tr>';
}

// ===== TEACHER ASSIGNED COMPLAINTS =====

const teacherTableBody = document.getElementById("teacherComplaintsTableBody");

if (teacherTableBody) {
  // Demo login: currently using Demo Teacher 1
  const currentTeacherId = "demo-teacher-1";

  const teacherSearch = document.getElementById("teacherComplaintSearch");

  const teacherStatusFilter = document.getElementById("teacherStatusFilter");

  function displayTeacherComplaints() {
    const complaints = JSON.parse(
      localStorage.getItem("snpuComplaints") || "[]",
    );

    const assignments = JSON.parse(
      localStorage.getItem("snpuAssignments") || "[]",
    );

    const myAssignments = assignments.filter(
      (assignment) => assignment.teacherId === currentTeacherId,
    );

    const myComplaints = myAssignments
      .map((assignment) => {
        return complaints.find(
          (complaint) => complaint.complaintId === assignment.complaintId,
        );
      })
      .filter(Boolean);

    // Update teacher statistics
    document.getElementById("teacherTotalAssigned").textContent =
      myComplaints.length;

    document.getElementById("teacherPending").textContent = myComplaints.filter(
      (c) => c.status === "Pending",
    ).length;

    document.getElementById("teacherInProgress").textContent =
      myComplaints.filter((c) => c.status === "In Progress").length;

    document.getElementById("teacherResolved").textContent =
      myComplaints.filter((c) => c.status === "Resolved").length;

    // Apply search and status filters
    const searchText = teacherSearch.value.trim().toLowerCase();

    const selectedStatus = teacherStatusFilter.value;

    const filteredComplaints = myComplaints.filter((complaint) => {
      const matchesSearch =
        complaint.complaintId.toLowerCase().includes(searchText) ||
        complaint.title.toLowerCase().includes(searchText);

      const matchesStatus =
        !selectedStatus || complaint.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });

    teacherTableBody.innerHTML = "";

    if (filteredComplaints.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "empty-table";
      cell.textContent = "No assigned complaints found.";

      row.appendChild(cell);
      teacherTableBody.appendChild(row);
      return;
    }

    filteredComplaints.forEach((complaint) => {
      const row = document.createElement("tr");

      const values = [
        complaint.complaintId,
        complaint.title,
        complaint.category,
        complaint.department,
        new Date(complaint.dateSubmitted).toLocaleDateString("en-IN"),
        complaint.status,
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      // Status update controls
      const actionCell = document.createElement("td");

      const statusSelect = document.createElement("select");
      statusSelect.className = "admin-status-select";

      ["Under Review", "In Progress", "Resolved"].forEach((status) => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status;
        statusSelect.appendChild(option);
      });

      statusSelect.value =
        complaint.status === "Pending" ? "Under Review" : complaint.status;

      const updateButton = document.createElement("button");
      updateButton.type = "button";
      updateButton.textContent = "Update";
      updateButton.className = "dashboard-primary-btn";

      updateButton.addEventListener("click", () => {
        const newStatus = statusSelect.value;

        let remarks = "";

        if (newStatus === "Resolved") {
          remarks = prompt("Enter resolution remarks:");

          if (remarks === null) return;

          if (!remarks.trim()) {
            alert("Please enter resolution remarks.");
            return;
          }
        }

        const allComplaints = JSON.parse(
          localStorage.getItem("snpuComplaints") || "[]",
        );

        const index = allComplaints.findIndex(
          (item) => item.complaintId === complaint.complaintId,
        );

        if (index === -1) {
          alert("Complaint not found.");
          return;
        }

        allComplaints[index].status = newStatus;

        if (newStatus === "Resolved") {
          allComplaints[index].resolutionRemarks = remarks.trim();
        }

        localStorage.setItem("snpuComplaints", JSON.stringify(allComplaints));

        alert("Complaint status updated to " + newStatus);

        displayTeacherComplaints();
      });

      actionCell.appendChild(statusSelect);
      actionCell.appendChild(updateButton);
      row.appendChild(actionCell);

      teacherTableBody.appendChild(row);
    });
  }

  teacherSearch.addEventListener("input", displayTeacherComplaints);

  teacherStatusFilter.addEventListener("change", displayTeacherComplaints);

  displayTeacherComplaints();
}
