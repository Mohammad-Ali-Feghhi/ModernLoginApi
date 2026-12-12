/* Registration screen: client validation, strength meter, auto login. */
(function () {
    "use strict";

    const {Api, Dom} = window.Arka;
    const form = Dom.qs("#registerForm");
    const alertBox = Dom.qs("#formAlert");
    const button = Dom.qs("#registerButton");
    const passwordInput = Dom.qs("#password");
    const confirmInput = Dom.qs("#confirmPassword");
    const strengthBox = Dom.qs("#strength");
    const strengthLabel = Dom.qs("#strengthLabel");

    const messages = {
        firstName: "نام را وارد کنید.",
        lastName: "نام خانوادگی را وارد کنید.",
        userName: "نام کاربری باید بین ۳ تا ۳۰ نویسه و شامل حروف انگلیسی، رقم، نقطه یا زیرخط باشد.",
        email: "قالب ایمیل درست نیست.",
        password: "گذرواژه باید حداقل ۸ نویسه و شامل حرف و رقم باشد.",
        confirmPassword: "گذرواژه‌ها یکسان نیستند."
    };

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

    function markField(name, invalid, hint) {
        const field = Dom.qs('[data-field="' + name + '"]');
        if (!field) {
            return;
        }
        field.classList.toggle("invalid", !!invalid);
        const hintEl = field.querySelector("[data-hint]");
        if (hintEl && hint) {
            hintEl.textContent = hint;
        }
    }

    function validateField(name) {
        const input = Dom.qs("#" + name);
        const value = input.value.trim();

        switch (name) {
            case "firstName":
            case "lastName":
                return value.length > 0 && value.length <= 100;
            case "userName":
                return /^[A-Za-z0-9._]{3,30}$/.test(value);
            case "email":
                return value.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
            case "password":
                return passwordInput.value.length >= 8
                    && passwordInput.value.length <= 72
                    && /[A-Za-z]/.test(passwordInput.value)
                    && /\d/.test(passwordInput.value);
            case "confirmPassword":
                return confirmInput.value.length > 0 && confirmInput.value === passwordInput.value;
            default:
                return true;
        }
    }

    function scorePassword(value) {
        if (!value) {
            return 0;
        }
        let score = 0;
        if (value.length >= 8) score++;
        if (value.length >= 12) score++;
        if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
        if (/\d/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value)) score++;
        if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) score = Math.max(score, 2);
        return Math.min(score, 4);
    }

    const labels = ["خیلی ضعیف", "ضعیف", "متوسط", "خوب", "قوی"];

    passwordInput.addEventListener("input", function () {
        const score = scorePassword(passwordInput.value);
        strengthBox.dataset.score = String(score);
        strengthLabel.textContent = passwordInput.value ? labels[score] : "—";
        markField("password", false);
        if (confirmInput.value) {
            markField("confirmPassword", confirmInput.value !== passwordInput.value,
                "گذرواژه‌ها یکسان نیستند.");
        }
        setAlert(null);
    });

    confirmInput.addEventListener("input", function () {
        markField("confirmPassword", false);
        setAlert(null);
    });

    Dom.qsa(".toggle-pass").forEach(toggle => {
        toggle.addEventListener("click", function () {
            const target = Dom.qs("#" + toggle.dataset.toggle);
            const visible = target.type === "text";
            target.type = visible ? "password" : "text";
            toggle.setAttribute("aria-pressed", String(!visible));
            toggle.setAttribute("aria-label", visible ? "نمایش گذرواژه" : "پنهان کردن گذرواژه");
            target.focus({preventScroll: true});
        });
    });

    ["firstName", "lastName", "userName", "email"].forEach(name => {
        const input = Dom.qs("#" + name);
        input.addEventListener("input", () => {
            markField(name, false, messages[name]);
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
            "<h3 style='font-size:16px'>حساب شما ساخته شد</h3>" +
            '<p style="font-size:12.5px;color:var(--muted)">در حال ورود به فضای کاری…</p>' +
            "</div>";
        document.body.appendChild(layer);
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        setAlert(null);

        const payload = {
            firstName: Dom.qs("#firstName").value.trim(),
            lastName: Dom.qs("#lastName").value.trim(),
            userName: Dom.qs("#userName").value.trim(),
            email: Dom.qs("#email").value.trim(),
            password: passwordInput.value
        };

        let valid = true;
        Object.keys(payload).forEach(name => {
            const ok = validateField(name);
            markField(name, !ok, messages[name]);
            if (!ok) {
                valid = false;
            }
        });

        if (!validateField("confirmPassword")) {
            markField("confirmPassword", true, messages.confirmPassword);
            valid = false;
        }

        if (!valid) {
            form.classList.remove("shake");
            void form.offsetWidth;
            form.classList.add("shake");
            const firstInvalid = Dom.qs(".field.invalid input");
            if (firstInvalid) {
                firstInvalid.focus();
            }
            return;
        }

        Dom.setLoading(button, true, "در حال ساخت حساب…");
        try {
            await Api.post("/api/users/register", payload);

            try {
                await Api.post("/api/users/login", {
                    userName: payload.userName,
                    password: payload.password,
                    rememberMe: true
                });
            } catch (loginError) {
                setAlert("حساب ساخته شد. لطفاً وارد شوید.", "success");
                window.setTimeout(() => window.location.replace("/index.html"), 1400);
                return;
            }

            showSuccess();
            window.setTimeout(() => window.location.replace("/dashboard.html"), 900);
        } catch (error) {
            Dom.setLoading(button, false);
            if (error.fieldErrors) {
                Object.entries(error.fieldErrors).forEach(([field, message]) => {
                    markField(field, true, message);
                });
            }
            setAlert(error.message || "ساخت حساب ناموفق بود. دوباره تلاش کنید.", "error");
            form.classList.remove("shake");
            void form.offsetWidth;
            form.classList.add("shake");
        }
    });
})();
