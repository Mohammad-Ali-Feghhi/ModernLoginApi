/* Login screen logic. */
(function () {
    "use strict";

    const {Api, Dom} = window.Arka;
    const form = Dom.qs("#loginForm");
    const alertBox = Dom.qs("#formAlert");
    const button = Dom.qs("#loginButton");
    const userNameInput = Dom.qs("#userName");
    const passwordInput = Dom.qs("#password");

    function setAlert(message, type) {
        if (!message) {
            alertBox.hidden = true;
            alertBox.innerHTML = "";
            return;
        }
        alertBox.hidden = false;
        alertBox.className = "alert alert-" + (type || "error");
        alertBox.innerHTML =
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/>' +
            '<path d="M12 16h.01"/></svg><span>' + Dom.escape(message) + "</span>";
    }

    function markField(input, invalid) {
        const field = input.closest(".field");
        if (field) {
            field.classList.toggle("invalid", !!invalid);
        }
    }

    Dom.qs("#togglePassword").addEventListener("click", function () {
        const buttonEl = this;
        const visible = passwordInput.type === "text";
        passwordInput.type = visible ? "password" : "text";
        buttonEl.setAttribute("aria-pressed", String(!visible));
        buttonEl.setAttribute("aria-label", visible ? "نمایش گذرواژه" : "پنهان کردن گذرواژه");
        const eyeOpen = buttonEl.querySelector(".eye-open");
        const eyeClosed = buttonEl.querySelector(".eye-closed");
        eyeOpen.style.display = visible ? "" : "none";
        eyeClosed.style.display = visible ? "none" : "";
        passwordInput.focus({preventScroll: true});
    });

    [userNameInput, passwordInput].forEach(input => {
        input.addEventListener("input", () => {
            markField(input, false);
            setAlert(null);
        });
    });

    function showSuccess() {
        const layer = document.createElement("div");
        layer.className = "success-layer";
        layer.innerHTML =
            '<div class="success-card glass">' +
            '<div class="success-ring"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" ' +
            'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M20 6 9 17l-5-5"/></svg></div>' +
            "<h3 style='font-size:16px'>ورود موفق</h3>" +
            '<p style="font-size:12.5px;color:var(--muted)">فضای کاری شما آماده است…</p>' +
            "</div>";
        document.body.appendChild(layer);
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        setAlert(null);

        const userName = userNameInput.value.trim();
        const password = passwordInput.value;
        let valid = true;

        if (!userName) {
            markField(userNameInput, true);
            valid = false;
        }
        if (!password) {
            markField(passwordInput, true);
            valid = false;
        }
        if (!valid) {
            form.classList.remove("shake");
            void form.offsetWidth;
            form.classList.add("shake");
            return;
        }

        Dom.setLoading(button, true, "در حال بررسی…");
        try {
            await Api.post("/api/users/login", {
                userName: userName,
                password: password,
                rememberMe: Dom.qs("#rememberMe").checked
            });
            showSuccess();
            window.setTimeout(() => window.location.replace("/dashboard.html"), 850);
        } catch (error) {
            if (error.status === 401) {
                setAlert("نام کاربری یا گذرواژه نادرست است.", "error");
            } else if (error.status === 403) {
                setAlert("درخواست شما تأیید نشد. صفحه را دوباره بارگذاری کنید.", "error");
            } else {
                setAlert(error.message || "ورود ناموفق بود. دوباره تلاش کنید.", "error");
            }
            form.classList.remove("shake");
            void form.offsetWidth;
            form.classList.add("shake");
            Dom.setLoading(button, false);
            passwordInput.select();
        }
    });

    // Already signed in? Skip the form.
    (async function redirectIfSignedIn() {
        try {
            await Api.get("/api/users/me");
            window.location.replace("/dashboard.html");
        } catch (ignored) {
            // 401 is the expected state on the login screen.
        }
    })();
})();
