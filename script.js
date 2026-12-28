// إعدادات الدوام القابلة للتعديل
const SCHEDULE_CONFIG = {
  startTime: "08:00",
  endTime: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  slotDurationMinutes: 20,
  storageKey: "alAqsa_project_bookings_v1"
};

// بيانات المساقات والمحاضرين والأيام المتاحة
const COURSES = [
  {
    id: "MIS 231",
    name: "برمجة صفحات الويب",
    instructors: [
      {
        id: "inst-ahmad",
        name: "د. أحمد علي",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-11", label: "الاثنين" }
        ]
      },
      {
        id: "inst-sara-m",
        name: "د. سارة محمود",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-12", label: "الثلاثاء" }
        ]
      }
    ]
  },
  {
    id: "MIS 232",
    name: "قواعد البيانات",
    instructors: [
      {
        id: "inst-sara-mh",
        name: "د. سارة محمد",
        days: [
          { date: "2027-01-11", label: "الاثنين" },
          { date: "2027-01-13", label: "الأربعاء" }
        ]
      },
      {
        id: "inst-mohammed",
        name: "د. محمد حسن",
        days: [
          { date: "2027-01-12", label: "الثلاثاء" },
          { date: "2027-01-14", label: "الخميس" }
        ]
      }
    ]
  },
  {
    id: "MIS 331",
    name: "تحليل وتصميم النظم",
    instructors: [
      {
        id: "inst-ahmad",
        name: "د. أحمد علي",
        days: [
          { date: "2027-01-13", label: "الأربعاء" },
          { date: "2027-01-14", label: "الخميس" }
        ]
      },
      {
        id: "inst-mohammed",
        name: "د. محمد حسن",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-12", label: "الثلاثاء" }
        ]
      }
    ]
  }
];

// حالة التنقل الحالية
const state = {
  step: 1,
  course: null,
  instructor: null,
  day: null,
  slot: null
};

// عناصر DOM
const stageContent = document.getElementById("stage-content");
const bookingPanel = document.getElementById("booking-panel");
const bookingForm = document.getElementById("booking-form");
const selectedSlotInput = document.getElementById("selected-slot");
const formFeedback = document.getElementById("form-feedback");
const stepButtons = Array.from(document.querySelectorAll(".step"));

// تحويل الوقت إلى دقائق لسهولة الحساب
function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

// توليد الفترات الزمنية واستبعاد الاستراحة
function generateSlots() {
  const start = timeToMinutes(SCHEDULE_CONFIG.startTime);
  const end = timeToMinutes(SCHEDULE_CONFIG.endTime);
  const breakStart = timeToMinutes(SCHEDULE_CONFIG.breakStart);
  const breakEnd = timeToMinutes(SCHEDULE_CONFIG.breakEnd);
  const stepMin = SCHEDULE_CONFIG.slotDurationMinutes;

  const items = [];
  let breakInserted = false;

  for (let cur = start; cur + stepMin <= end; cur += stepMin) {
    const next = cur + stepMin;

    // تداخل مع فترة الاستراحة
    if (cur < breakEnd && next > breakStart) {
      if (!breakInserted) {
        items.push({
          type: "break",
          label: `استراحة من ${SCHEDULE_CONFIG.breakStart} إلى ${SCHEDULE_CONFIG.breakEnd}`
        });
        breakInserted = true;
      }
      continue;
    }

    const label = `${minutesToTime(cur)} - ${minutesToTime(next)}`;
    items.push({ type: "slot", label });
  }

  return items;
}

// قراءة وحفظ الحجوزات في localStorage
function getBookings() {
  try {
    const raw = localStorage.getItem(SCHEDULE_CONFIG.storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(SCHEDULE_CONFIG.storageKey, JSON.stringify(bookings));
}

function isSlotBooked(courseId, instructorId, date, slotLabel) {
  const bookings = getBookings();
  return bookings.some(
    (b) =>
      b.courseId === courseId &&
      b.instructorId === instructorId &&
      b.date === date &&
      b.slot === slotLabel
  );
}

// تحديث شريط المراحل
function updateStepper() {
  stepButtons.forEach((btn) => {
    const btnStep = Number(btn.dataset.step);
    btn.classList.toggle("active", btnStep === state.step);
    btn.disabled =
      (btnStep === 2 && !state.course) ||
      (btnStep === 3 && (!state.course || !state.instructor)) ||
      (btnStep === 4 && (!state.course || !state.instructor || !state.day));
  });
}

function goToStep(stepNumber) {
  state.step = stepNumber;
  if (stepNumber < 4) {
    state.slot = null;
    bookingPanel.hidden = true;
    selectedSlotInput.value = "";
    formFeedback.textContent = "";
    formFeedback.className = "";
  }
  updateStepper();
  renderStage();
}

// عرض المراحل
function renderStage() {
  if (state.step === 1) return renderCourses();
  if (state.step === 2) return renderInstructors();
  if (state.step === 3) return renderDays();
  if (state.step === 4) return renderSlots();
}

function renderCourses() {
  stageContent.innerHTML = `
    <h2 class="stage-title">اختر المساق</h2>
    <p class="stage-subtitle">المساقات المتاحة لمناقشة المشاريع النهائية.</p>
    <div class="cards-grid">
      ${COURSES.map(
        (c) => `
          <article class="card">
            <div>
              <span class="badge">${c.id}</span>
              <h3>${c.name}</h3>
              <p class="stage-subtitle">${c.instructors.map((i) => i.name).join("، ")}</p>
            </div>
            <button type="button" class="btn" data-course-id="${c.id}">اختيار المساق</button>
          </article>
        `
      ).join("")}
    </div>
  `;

  stageContent.querySelectorAll("[data-course-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const course = COURSES.find((c) => c.id === btn.dataset.courseId);
      state.course = course;
      state.instructor = null;
      state.day = null;
      goToStep(2);
    });
  });
}

function renderInstructors() {
  stageContent.innerHTML = `
    <h2 class="stage-title">اختر المحاضر</h2>
    <p class="stage-subtitle">المساق: ${state.course.name}</p>
    <div class="cards-grid">
      ${state.course.instructors
        .map(
          (inst) => `
            <article class="card">
              <div>
                <span class="badge">محاضر</span>
                <h3>${inst.name}</h3>
                <p class="stage-subtitle">عدد أيام المناقشة: ${inst.days.length}</p>
              </div>
              <button type="button" class="btn" data-inst-id="${inst.id}">اختيار المحاضر</button>
            </article>
          `
        )
        .join("")}
    </div>
    <button type="button" class="btn-back" id="back-to-courses">العودة إلى المساقات</button>
  `;

  stageContent.querySelectorAll("[data-inst-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.instructor = state.course.instructors.find((i) => i.id === btn.dataset.instId);
      state.day = null;
      goToStep(3);
    });
  });

  document.getElementById("back-to-courses").addEventListener("click", () => goToStep(1));
}

function renderDays() {
  const allItems = generateSlots().filter((item) => item.type === "slot");

  stageContent.innerHTML = `
    <h2 class="stage-title">اختر يوم المناقشة</h2>
    <p class="stage-subtitle">${state.course.name} — ${state.instructor.name}</p>
    <div class="cards-grid">
      ${state.instructor.days
        .map((day) => {
          const bookedCount = allItems.filter((s) =>
            isSlotBooked(state.course.id, state.instructor.id, day.date, s.label)
          ).length;
          const freeCount = allItems.length - bookedCount;

          return `
            <article class="card">
              <div>
                <strong>${day.date}</strong>
                <div>${day.label}</div>
                <p class="stage-subtitle">${freeCount} فترة متاحة</p>
              </div>
              <button type="button" class="btn" data-date="${day.date}">اختيار اليوم</button>
            </article>
          `;
        })
        .join("")}
    </div>
    <button type="button" class="btn-back" id="back-to-instructors">العودة إلى المحاضرين</button>
  `;

  stageContent.querySelectorAll("[data-date]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.day = state.instructor.days.find((d) => d.date === btn.dataset.date);
      goToStep(4);
    });
  });

  document.getElementById("back-to-instructors").addEventListener("click", () => goToStep(2));
}

function renderSlots() {
  const items = generateSlots();

  stageContent.innerHTML = `
    <h2 class="stage-title">اختر موعد المناقشة</h2>
    <p class="stage-subtitle">${state.course.name}، ${state.instructor.name} — ${state.day.label} ${state.day.date}</p>
    <div class="slots-grid">
      ${items
        .map((item) => {
          if (item.type === "break") {
            return `<div class="break-banner">${item.label}</div>`;
          }
          const booked = isSlotBooked(
            state.course.id,
            state.instructor.id,
            state.day.date,
            item.label
          );
          const isSelected = state.slot === item.label && !booked;
          const classes = ["slot"];
          if (booked) classes.push("booked");
          if (isSelected) classes.push("selected");

          return `
            <button
              type="button"
              class="${classes.join(" ")}"
              data-slot="${item.label}"
              ${booked ? "disabled aria-disabled='true'" : ""}
            >
              ${item.label}
              <small>${booked ? "محجوز" : isSelected ? "مختار" : "متاح"}</small>
            </button>
          `;
        })
        .join("")}
    </div>
    <div class="legend">
      <span class="lg-available">متاح</span>
      <span class="lg-booked">محجوز</span>
      <span class="lg-break">استراحة</span>
    </div>
    <button type="button" class="btn-back" id="back-to-days">العودة إلى الأيام</button>
  `;

  stageContent.querySelectorAll(".slot:not(.booked)").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.slot = btn.dataset.slot;
      selectedSlotInput.value = `${state.day.date} (${state.slot})`;
      bookingPanel.hidden = false;
      formFeedback.textContent = "";
      formFeedback.className = "";
      renderSlots();
    });
  });

  document.getElementById("back-to-days").addEventListener("click", () => goToStep(3));
}

// التحقق من الحقول
function setFieldError(id, message) {
  const el = document.querySelector(`.error[data-for="${id}"]`);
  if (el) el.textContent = message || "";
}

function validateForm() {
  const name = document.getElementById("student-name").value.trim();
  const id = document.getElementById("student-id").value.trim();
  const email = document.getElementById("student-email").value.trim();
  const title = document.getElementById("project-title").value.trim();

  let valid = true;

  if (!name || name.length < 3 || name.length > 100 || !/^[\u0600-\u06FFA-Za-z\s]+$/.test(name)) {
    setFieldError("student-name", "أدخل اسماً صحيحاً (3 إلى 100 حرف بدون أرقام).");
    valid = false;
  } else {
    setFieldError("student-name", "");
  }

  if (!/^\d{8}$/.test(id)) {
    setFieldError("student-id", "الرقم الجامعي يجب أن يتكون من 8 أرقام فقط.");
    valid = false;
  } else {
    setFieldError("student-id", "");
  }

  if (!email || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError("student-email", "أدخل بريداً إلكترونياً صحيحاً (بحد أقصى 100 حرف).");
    valid = false;
  } else {
    setFieldError("student-email", "");
  }

  if (!title || title.length < 5 || title.length > 100) {
    setFieldError("project-title", "عنوان المشروع يجب أن يكون بين 5 و100 حرف.");
    valid = false;
  } else {
    setFieldError("project-title", "");
  }

  if (!state.slot) {
    formFeedback.textContent = "يرجى اختيار فترة زمنية متاحة أولاً.";
    formFeedback.className = "";
    valid = false;
  }

  return valid;
}

bookingForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  if (isSlotBooked(state.course.id, state.instructor.id, state.day.date, state.slot)) {
    formFeedback.textContent = "عذراً، هذه الفترة محجوزة مسبقاً لهذا المحاضر في اليوم ذاته.";
    formFeedback.className = "";
    renderSlots();
    return;
  }

  const bookings = getBookings();
  bookings.push({
    courseId: state.course.id,
    courseName: state.course.name,
    instructorId: state.instructor.id,
    instructorName: state.instructor.name,
    date: state.day.date,
    slot: state.slot,
    studentName: document.getElementById("student-name").value.trim(),
    studentId: document.getElementById("student-id").value.trim(),
    studentEmail: document.getElementById("student-email").value.trim(),
    projectTitle: document.getElementById("project-title").value.trim(),
    createdAt: new Date().toISOString()
  });

  saveBookings(bookings);
  bookingForm.reset();
  selectedSlotInput.value = `${state.day.date} (${state.slot})`;

  formFeedback.textContent = "تم تأكيد حجز الموعد وحفظه محلياً بنجاح.";
  formFeedback.className = "success";

  renderSlots();
});

stepButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!btn.disabled) goToStep(Number(btn.dataset.step));
  });
});

// بدء التطبيق
updateStepper();
renderStage();
