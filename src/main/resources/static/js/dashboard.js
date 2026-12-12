/* Dashboard: overview, user management, profile. */
(function () {
    "use strict";

    const {Api, Toast, Format, Dom} = window.Arka;

    const state = {
        me: null,
        isAdmin: false,
        page: 0,
        size: 8,
        query: "",
        totalPages: 0,
        totalElements: 0,
        users: new Map(),
        usersLoaded: false,
        dialogMode: "create",
        editingId: null,
        deletingId: null,
        requestSeq: 0
    };

    const roleLabel = role => (role === "ADMIN" ? "مدیر" : "کاربر");

    const icons = {
        edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
        trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
        users: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
        check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
        shield: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
        spark: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M4.2 7.2l2.1 2.1M17.7 14.7l2.1 2.1M3 12h3M18 12h3M4.2 16.8l2.1-2.1M17.7 9.3l2.1-2.1"/></svg>'
    };

    const titles = {
        overview: ["نمای کلی", "خوش آمدید"],
        users: ["کاربران", "مدیریت حساب‌های کاربری"],
        profile: ["پروفایل من", "اطلاعات حساب و ویرایش مشخصات"]
    };

    let searchTimer = null;

    function handleUnauthorized(error) {
        if (error && error.status === 401) {
            window.location.replace("/");
            return true;
        }
        return false;
    }

    function setView(name) {
        if (name === "users" && !state.isAdmin) {
            name = "overview";
        }
        Dom.qsa(".nav-item").forEach(item => {
            item.classList.toggle("active", item.dataset.view === name);
        });
        Dom.qsa(".view").forEach(view => {
            view.classList.toggle("active", view.id === "view-" + name);
        });

        const [title, sub] = titles[name] || titles.overview;
        Dom.qs("#pageTitle").textContent = title;
        Dom.qs("#pageSub").textContent = sub;
        window.location.hash = "view=" + name;

        if (name === "users") {
            loadUsers();
        }
        if (name === "overview" && state.isAdmin && state.users.size === 0) {
            loadRecent();
        }
    }

    function renderShell() {
        const me = state.me;
        const fullName = (me.firstName + " " + me.lastName).trim();
        const initials = Format.initials(me.firstName, me.lastName, me.userName);

        Dom.qs("#sideAvatar").textContent = initials;
        Dom.qs("#sideName").textContent = fullName || me.userName;
        Dom.qs("#sideRole").textContent = roleLabel(me.role);
        Dom.qs("#roleChip").innerHTML = '<span class="dot"></span>' + Dom.escape(roleLabel(me.role));
        Dom.qs("#todayDate").textContent = Format.date(new Date());
        Dom.qs("#pageSub").textContent = "خوش آمدید، " + (me.firstName || me.userName);

        Dom.qs("#profileAvatar").textContent = initials;
        Dom.qs("#profileName").textContent = fullName || me.userName;
        Dom.qs("#profileHandle").textContent = "@" + me.userName;
        Dom.qs("#profileMail").textContent = me.email;
        Dom.qs("#profileRole").textContent = roleLabel(me.role);
        Dom.qs("#profileStatus").textContent = me.enabled ? "فعال" : "غیرفعال";
        Dom.qs("#profileJoined").textContent = Format.date(me.createdAt);
        Dom.qs("#profileUpdated").textContent = Format.date(me.updatedAt);

        Dom.qs("#pFirstName").value = me.firstName;
        Dom.qs("#pLastName").value = me.lastName;
        Dom.qs("#pUserName").value = me.userName;
        Dom.qs("#pEmail").value = me.email;
        Dom.qs("#pPassword").value = "";

        if (!state.isAdmin) {
            Dom.qs("#navUsers").hidden = true;
            Dom.qs("#statsGrid").hidden = true;
            Dom.qs("#recentPanel").hidden = true;
            Dom.qs("#welcomePanel").hidden = false;
            Dom.qs("#welcomeBody").innerHTML =
                '<div class="section-note">' + icons.shield +
                "<span>شما با نقش «کاربر» وارد شده‌اید. می‌توانید مشخصات پروفایل خود را ویرایش کنید. " +
                "مدیریت سایر کاربران فقط با حساب مدیر امکان‌پذیر است.</span></div>";
        }
    }

    /* ---------- statistics ---------- */

    function statCard(label, value, icon, glow, trend) {
        return '<article class="stat-card" style="--glow:' + glow + '">' +
            '<div class="stat-top"><span class="stat-label">' + label + "</span>" +
            '<span class="stat-icon">' + icon + "</span></div>" +
            '<div class="stat-value">' + value + "</div>" +
            (trend ? '<div class="stat-trend">' + trend + "</div>" : "") +
            "</article>";
    }

    async function loadStats() {
        const grid = Dom.qs("#statsGrid");
        try {
            const stats = await Api.get("/api/users/stats");
            grid.innerHTML =
                statCard("کل کاربران", Format.number(stats.totalUsers), icons.users, "rgba(124,108,255,.4)") +
                statCard("کاربران فعال", Format.number(stats.activeUsers), icons.check, "rgba(61,220,151,.35)") +
                statCard("مدیران", Format.number(stats.adminUsers), icons.shield, "rgba(255,201,120,.35)") +
                statCard("تازه در ۷ روز", Format.number(stats.createdInLastWeek), icons.spark,
                    "rgba(56,224,200,.35)",
                    Format.number(stats.inactiveUsers) + " حساب غیرفعال");
            grid.setAttribute("aria-busy", "false");
            Dom.qs("#navUserCount").textContent = Format.number(stats.totalUsers);
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            grid.innerHTML = '<div class="section-note">آمار در دسترس نیست.</div>';
        }
    }

    /* ---------- users table ---------- */

    function userRow(user, withActions) {
        const name = (user.firstName + " " + user.lastName).trim() || user.userName;
        const initials = Format.initials(user.firstName, user.lastName, user.userName);
        return "<tr>" +
            '<td><div class="user-cell"><span class="avatar sm">' + Dom.escape(initials) + "</span>" +
            "<div><strong>" + Dom.escape(name) + "</strong><span>@" + Dom.escape(user.userName) + "</span></div></div></td>" +
            "<td>" + Dom.escape(user.email) + "</td>" +
            '<td><span class="badge ' + (user.role === "ADMIN" ? "badge-admin" : "badge-user") + '">' +
            roleLabel(user.role) + "</span></td>" +
            '<td><span class="badge ' + (user.enabled ? "badge-on" : "badge-off") + '">' +
            (user.enabled ? "فعال" : "غیرفعال") + "</span></td>" +
            "<td>" + Format.date(user.createdAt) + "</td>" +
            (withActions
                ? '<td><div class="row-actions">' +
                '<button class="btn btn-ghost btn-icon" type="button" data-edit="' + user.id +
                '" aria-label="ویرایش ' + Dom.escape(user.userName) + '" title="ویرایش">' + icons.edit + "</button>" +
                '<button class="btn btn-ghost btn-icon" type="button" data-delete="' + user.id +
                '" aria-label="حذف ' + Dom.escape(user.userName) + '" title="حذف" style="color:var(--danger)">' +
                icons.trash + "</button></div></td>"
                : "") +
            "</tr>";
    }

    function renderPager() {
        const info = Dom.qs("#pagerInfo");
        const buttons = Dom.qs("#pagerButtons");
        const total = state.totalElements;

        if (total === 0) {
            info.textContent = "کاربری یافت نشد.";
            buttons.innerHTML = "";
            return;
        }

        const from = state.page * state.size + 1;
        const to = Math.min((state.page + 1) * state.size, total);
        info.textContent = Format.number(from) + " تا " + Format.number(to) + " از " + Format.number(total) + " کاربر";

        let html = '<button class="page-btn" type="button" data-page="' + (state.page - 1) + '"' +
            (state.page <= 0 ? " disabled" : "") + ' aria-label="صفحه قبل">›</button>';

        const totalPages = state.totalPages;
        const pages = [];
        const start = Math.max(0, Math.min(state.page - 1, totalPages - 3));
        for (let i = start; i < Math.min(start + 3, totalPages); i++) {
            pages.push(i);
        }
        pages.forEach(pageIndex => {
            html += '<button class="page-btn' + (pageIndex === state.page ? " active" : "") +
                '" type="button" data-page="' + pageIndex + '">' + Format.number(pageIndex + 1) + "</button>";
        });

        html += '<button class="page-btn" type="button" data-page="' + (state.page + 1) + '"' +
            (state.page >= totalPages - 1 ? " disabled" : "") + ' aria-label="صفحه بعد">‹</button>';

        buttons.innerHTML = html;
    }

    async function loadUsers() {
        const seq = ++state.requestSeq;
        const body = Dom.qs("#usersBody");
        body.innerHTML = '<tr><td colspan="6"><div class="loading-row"><span class="spinner-lg"></span>' +
            "در حال بارگذاری…</div></td></tr>";

        try {
            const url = "/api/users?q=" + encodeURIComponent(state.query) +
                "&page=" + state.page + "&size=" + state.size;
            const data = await Api.get(url);
            if (seq !== state.requestSeq) {
                return;
            }
            state.totalPages = data.totalPages;
            state.totalElements = data.totalElements;
            state.users.clear();
            data.content.forEach(user => state.users.set(String(user.id), user));

            if (data.content.length === 0) {
                body.innerHTML = '<tr><td colspan="6"><div class="empty-state">' +
                    '<span class="emoji">🔍</span><span>کاربری با این مشخصات پیدا نشد.</span>' +
                    '<span style="font-size:12px">عبارت جستجو را تغییر دهید.</span></div></td></tr>';
            } else {
                body.innerHTML = data.content.map(user => userRow(user, true)).join("");
            }
            renderPager();
            Dom.qs("#navUserCount").textContent = Format.number(data.totalElements);

            if (state.page === 0) {
                renderRecentTable(data.content.slice(0, 5));
            }
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            body.innerHTML = '<tr><td colspan="6"><div class="empty-state">' +
                "<span>بارگذاری فهرست کاربران ممکن نشد. دوباره تلاش کنید.</span></div></td></tr>";
            Dom.qs("#pagerInfo").textContent = "—";
        }
    }

    function renderRecentTable(users) {
        const body = Dom.qs("#recentBody");
        if (!users || users.length === 0) {
            body.innerHTML = '<tr><td colspan="5"><div class="empty-state">هنوز کاربری ثبت نشده است.</div></td></tr>';
            return;
        }
        body.innerHTML = users.map(user => {
            const name = (user.firstName + " " + user.lastName).trim() || user.userName;
            const initials = Format.initials(user.firstName, user.lastName, user.userName);
            return "<tr>" +
                '<td><div class="user-cell"><span class="avatar sm">' + Dom.escape(initials) + "</span>" +
                "<div><strong>" + Dom.escape(name) + "</strong><span>@" + Dom.escape(user.userName) +
                "</span></div></div></td>" +
                "<td>" + Dom.escape(user.email) + "</td>" +
                '<td><span class="badge ' + (user.role === "ADMIN" ? "badge-admin" : "badge-user") + '">' +
                roleLabel(user.role) + "</span></td>" +
                '<td><span class="badge ' + (user.enabled ? "badge-on" : "badge-off") + '">' +
                (user.enabled ? "فعال" : "غیرفعال") + "</span></td>" +
                "<td>" + Format.date(user.createdAt) + "</td>" +
                "</tr>";
        }).join("");
    }

    async function loadRecent() {
        try {
            const data = await Api.get("/api/users?page=0&size=5");
            state.totalPages = data.totalPages;
            state.totalElements = data.totalElements;
            data.content.forEach(user => state.users.set(String(user.id), user));
            renderRecentTable(data.content);
            Dom.qs("#navUserCount").textContent = Format.number(data.totalElements);
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            Dom.qs("#recentBody").innerHTML =
                '<tr><td colspan="5"><div class="empty-state">بارگذاری ممکن نشد.</div></td></tr>';
        }
    }

    /* ---------- user dialog ---------- */

    function showAlert(container, message, type) {
        if (!message) {
            container.hidden = true;
            container.innerHTML = "";
            return;
        }
        container.hidden = false;
        container.className = "alert alert-" + (type || "error");
        container.textContent = message;
    }

    function openUserDialog(mode, user) {
        state.dialogMode = mode;
        state.editingId = user ? user.id : null;
        showAlert(Dom.qs("#userAlert"), null);

        const isEdit = mode === "edit";
        Dom.qs("#userDialogTitle").textContent = isEdit ? "ویرایش کاربر" : "کاربر جدید";
        Dom.qs("#userDialogSub").textContent = isEdit
            ? "نام، نقش و وضعیت حساب را به‌روزرسانی کنید."
            : "حساب با نقش «کاربر» ساخته می‌شود. بعداً می‌توانید نقش را تغییر دهید.";
        Dom.qs("#uPasswordLabel").innerHTML = isEdit
            ? 'گذرواژه جدید <span class="optional">(اختیاری)</span>'
            : "گذرواژه";
        Dom.qs("#uPassword").placeholder = isEdit
            ? "برای تغییر، گذرواژه جدید را وارد کنید"
            : "حداقل ۸ نویسه شامل حرف و رقم";

        Dom.qs("#uFirstName").value = user ? user.firstName : "";
        Dom.qs("#uLastName").value = user ? user.lastName : "";
        Dom.qs("#uUserName").value = user ? user.userName : "";
        Dom.qs("#uEmail").value = user ? user.email : "";
        Dom.qs("#uPassword").value = "";
        Dom.qs("#uRole").value = user ? user.role : "USER";
        Dom.qs("#uEnabled").checked = user ? user.enabled : true;
        Dom.qs("#userAdminFields").hidden = false;

        Dom.qs("#userDialog").showModal();
        window.setTimeout(() => Dom.qs("#uFirstName").focus(), 80);
    }

    function closeDialogs() {
        Dom.qsa("dialog[open]").forEach(dialog => dialog.close());
    }

    async function submitUserForm(event) {
        event.preventDefault();
        const alertBox = Dom.qs("#userAlert");
        showAlert(alertBox, null);

        const payload = {
            firstName: Dom.qs("#uFirstName").value.trim(),
            lastName: Dom.qs("#uLastName").value.trim(),
            userName: Dom.qs("#uUserName").value.trim(),
            email: Dom.qs("#uEmail").value.trim(),
            password: Dom.qs("#uPassword").value
        };

        const isEdit = state.dialogMode === "edit";
        const button = Dom.qs("#saveUserBtn");

        if (!payload.firstName || !payload.lastName || !payload.userName || !payload.email) {
            showAlert(alertBox, "همه فیلدها را کامل کنید.", "error");
            return;
        }
        if (!isEdit && payload.password.length < 8) {
            showAlert(alertBox, "گذرواژه باید حداقل ۸ نویسه باشد.", "error");
            return;
        }
        if (isEdit && payload.password && payload.password.length < 8) {
            showAlert(alertBox, "گذرواژه جدید باید حداقل ۸ نویسه باشد.", "error");
            return;
        }

        Dom.setLoading(button, true, "در حال ذخیره…");

        try {
            if (isEdit) {
                await Api.put("/api/users/" + state.editingId, {
                    firstName: payload.firstName,
                    lastName: payload.lastName,
                    userName: payload.userName,
                    email: payload.email,
                    password: payload.password,
                    enabled: Dom.qs("#uEnabled").checked,
                    role: Dom.qs("#uRole").value
                });
                Toast.success("تغییرات کاربر ذخیره شد.");
            } else {
                const created = await Api.post("/api/users/register", payload);
                Toast.success("کاربر «" + created.userName + "» ساخته شد.");
            }
            closeDialogs();
            await Promise.all([loadUsers(), loadStats()]);
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            let message = error.message || "ذخیره ناموفق بود.";
            if (error.fieldErrors) {
                message = Object.values(error.fieldErrors)[0] || message;
            }
            showAlert(alertBox, message, "error");
        } finally {
            Dom.setLoading(button, false);
        }
    }

    /* ---------- delete ---------- */

    function openDeleteDialog(user) {
        state.deletingId = user.id;
        Dom.qs("#deleteName").textContent = (user.firstName + " " + user.lastName).trim() + " (@" + user.userName + ")";
        Dom.qs("#deleteDialog").showModal();
    }

    async function confirmDelete() {
        const button = Dom.qs("#confirmDeleteBtn");
        Dom.setLoading(button, true, "در حال حذف…");
        try {
            await Api.del("/api/users/" + state.deletingId);
            closeDialogs();
            Toast.success("کاربر حذف شد.");
            const lastPageAfterDelete = Math.max(0, state.page);
            if (state.users.size === 1 && state.page > 0) {
                state.page = state.page - 1;
                void lastPageAfterDelete;
            }
            await Promise.all([loadUsers(), loadStats()]);
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            Toast.error(error.message || "حذف ناموفق بود.");
            closeDialogs();
        } finally {
            Dom.setLoading(button, false);
        }
    }

    /* ---------- profile ---------- */

    async function saveProfile(event) {
        event.preventDefault();
        const alertBox = Dom.qs("#profileAlert");
        showAlert(alertBox, null);

        const payload = {
            firstName: Dom.qs("#pFirstName").value.trim(),
            lastName: Dom.qs("#pLastName").value.trim(),
            userName: Dom.qs("#pUserName").value.trim(),
            email: Dom.qs("#pEmail").value.trim(),
            password: Dom.qs("#pPassword").value,
            enabled: state.me.enabled,
            role: state.isAdmin ? state.me.role : state.me.role
        };

        if (!payload.firstName || !payload.lastName || !payload.userName || !payload.email) {
            showAlert(alertBox, "همه فیلدها را کامل کنید.", "error");
            return;
        }

        const button = Dom.qs("#saveProfileBtn");
        Dom.setLoading(button, true, "در حال ذخیره…");
        try {
            state.me = await Api.put("/api/users/" + state.me.id, payload);
            renderShell();
            Toast.success("پروفایل به‌روزرسانی شد.");
        } catch (error) {
            if (handleUnauthorized(error)) {
                return;
            }
            let message = error.message || "ذخیره ناموفق بود.";
            if (error.fieldErrors) {
                message = Object.values(error.fieldErrors)[0] || message;
            }
            showAlert(alertBox, message, "error");
        } finally {
            Dom.setLoading(button, false);
        }
    }

    /* ---------- wiring ---------- */

    function bind() {
        Dom.qsa(".nav-item").forEach(item => {
            item.addEventListener("click", () => setView(item.dataset.view));
        });

        Dom.qs("#seeAllBtn").addEventListener("click", () => setView("users"));

        Dom.qs("#logoutBtn").addEventListener("click", async function () {
            Dom.setLoading(this, true, "خروج…");
            try {
                await Api.post("/api/users/logout");
            } catch (ignored) {
                // A dead session still sends the user to the login screen.
            }
            window.location.replace("/");
        });

        Dom.qs("#searchInput").addEventListener("input", function () {
            const value = this.value.trim();
            window.clearTimeout(searchTimer);
            searchTimer = window.setTimeout(() => {
                state.query = value;
                state.page = 0;
                loadUsers();
            }, 320);
        });

        Dom.qs("#pagerButtons").addEventListener("click", event => {
            const target = event.target.closest("[data-page]");
            if (!target || target.disabled) {
                return;
            }
            const page = Number(target.dataset.page);
            if (!Number.isFinite(page) || page < 0 || page >= state.totalPages || page === state.page) {
                return;
            }
            state.page = page;
            loadUsers();
        });

        Dom.qs("#usersBody").addEventListener("click", event => {
            const editBtn = event.target.closest("[data-edit]");
            if (editBtn) {
                const user = state.users.get(editBtn.dataset.edit);
                if (user) {
                    openUserDialog("edit", user);
                }
                return;
            }
            const deleteBtn = event.target.closest("[data-delete]");
            if (deleteBtn) {
                const user = state.users.get(deleteBtn.dataset.delete);
                if (user) {
                    openDeleteDialog(user);
                }
            }
        });

        Dom.qs("#addUserBtn").addEventListener("click", () => openUserDialog("create", null));
        Dom.qs("#userForm").addEventListener("submit", submitUserForm);
        Dom.qs("#confirmDeleteBtn").addEventListener("click", confirmDelete);
        Dom.qs("#profileForm").addEventListener("submit", saveProfile);

        Dom.qsa("[data-close-dialog]").forEach(button => {
            button.addEventListener("click", closeDialogs);
        });

        Dom.qsa("dialog.modal").forEach(dialog => {
            dialog.addEventListener("click", event => {
                if (event.target === dialog) {
                    dialog.close();
                }
            });
        });

        window.addEventListener("hashchange", () => {
            const match = /view=(overview|users|profile)/.exec(window.location.hash);
            if (match) {
                setView(match[1]);
            }
        });
    }

    async function boot() {
        bind();
        try {
            state.me = await Api.get("/api/users/me");
            state.isAdmin = state.me.role === "ADMIN";
            renderShell();
            setView(state.isAdmin ? "overview" : "profile");

            if (state.isAdmin) {
                loadStats();
                loadRecent();
            }
        } catch (error) {
            if (!handleUnauthorized(error)) {
                Toast.error("بارگذاری داشبورد ناموفق بود.");
            }
        }
    }

    boot();
})();
