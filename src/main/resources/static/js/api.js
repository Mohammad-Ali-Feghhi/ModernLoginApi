/* Shared client helpers: CSRF handling, fetch wrapper, toasts, formatting. */
(function () {
    "use strict";

    const Api = {
        csrfToken: null,

        async loadCsrf() {
            const response = await fetch("/api/auth/csrf", {
                credentials: "same-origin",
                headers: {Accept: "application/json"}
            });
            if (!response.ok) {
                throw new Error("CSRF_INIT_FAILED");
            }
            const data = await response.json();
            this.csrfToken = data.token;
            return data.token;
        },

        async request(path, options = {}) {
            const method = (options.method || "GET").toUpperCase();
            const headers = Object.assign({Accept: "application/json"}, options.headers || {});

            if (options.body !== undefined && typeof options.body !== "string") {
                headers["Content-Type"] = "application/json";
                options.body = JSON.stringify(options.body);
            }

            if (method !== "GET" && method !== "HEAD") {
                if (!this.csrfToken) {
                    await this.loadCsrf();
                }
                headers["X-XSRF-TOKEN"] = this.csrfToken;
            }

            let response = await fetch(path, Object.assign({}, options, {headers, credentials: "same-origin"}));

            // A stale CSRF cookie or a rotated token: refresh once and retry.
            if (response.status === 403 && method !== "GET") {
                await this.loadCsrf();
                headers["X-XSRF-TOKEN"] = this.csrfToken;
                response = await fetch(path, Object.assign({}, options, {headers, credentials: "same-origin"}));
            }

            if (response.status === 204) {
                return null;
            }

            let payload = null;
            try {
                payload = await response.json();
            } catch (ignored) {
                payload = null;
            }

            if (!response.ok) {
                const error = new Error((payload && payload.message) || "خطای غیرمنتظره رخ داد.");
                error.status = response.status;
                error.fieldErrors = (payload && payload.fieldErrors) || null;
                throw error;
            }

            return payload;
        },

        get(path) {
            return this.request(path);
        },

        post(path, body) {
            return this.request(path, {method: "POST", body: body});
        },

        put(path, body) {
            return this.request(path, {method: "PUT", body: body});
        },

        del(path) {
            return this.request(path, {method: "DELETE"});
        }
    };

    const Toast = {
        stack: null,

        ensureStack() {
            if (!this.stack) {
                this.stack = document.createElement("div");
                this.stack.className = "toast-stack";
                this.stack.setAttribute("role", "status");
                this.stack.setAttribute("aria-live", "polite");
                document.body.appendChild(this.stack);
            }
            return this.stack;
        },

        show(message, type = "info", duration = 4200) {
            const stack = this.ensureStack();
            const el = document.createElement("div");
            el.className = "toast " + type;
            el.textContent = message;
            stack.appendChild(el);

            window.setTimeout(() => {
                el.classList.add("leaving");
                window.setTimeout(() => el.remove(), 260);
            }, duration);
        },

        success(message) {
            this.show(message, "success");
        },

        error(message) {
            this.show(message, "error", 5200);
        }
    };

    const Format = {
        number(value) {
            const numeric = Number(value);
            if (!Number.isFinite(numeric)) {
                return "۰";
            }
            return new Intl.NumberFormat("fa-IR").format(numeric);
        },

        date(value) {
            if (!value) {
                return "—";
            }
            const date = new Date(value);
            if (Number.isNaN(date.getTime())) {
                return "—";
            }
            return new Intl.DateTimeFormat("fa-IR", {
                year: "numeric",
                month: "long",
                day: "numeric"
            }).format(date);
        },

        dateTime(value) {
            if (!value) {
                return "—";
            }
            const date = new Date(value);
            if (Number.isNaN(date.getTime())) {
                return "—";
            }
            return new Intl.DateTimeFormat("fa-IR", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            }).format(date);
        },

        initials(firstName, lastName, fallback) {
            const parts = [firstName, lastName].filter(Boolean).join(" ").trim();
            if (parts) {
                return parts.split(/\s+/).slice(0, 2).map(part => part[0]).join("");
            }
            return (fallback || "؟").slice(0, 2);
        }
    };

    const Dom = {
        qs(selector, root = document) {
            return root.querySelector(selector);
        },

        qsa(selector, root = document) {
            return Array.from(root.querySelectorAll(selector));
        },

        setLoading(button, loading, label) {
            if (!button) {
                return;
            }
            if (loading) {
                button.dataset.label = button.innerHTML;
                button.disabled = true;
                button.innerHTML = '<span class="spinner"></span><span>' + (label || "در حال انجام…") + "</span>";
            } else {
                button.disabled = false;
                if (button.dataset.label) {
                    button.innerHTML = button.dataset.label;
                }
            }
        },

        escape(value) {
            return String(value == null ? "" : value)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }
    };

    window.Arka = {Api, Toast, Format, Dom};
})();
