/* glass-auth — client validation (Persian) + real API calls. No simulated success. */
(function () {
  "use strict";

  var MIN_PASSWORD = 8;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var MSG = {
    empty: "این فیلد الزامی است.",
    email: "ایمیل واردشده معتبر نیست.",
    short: "رمز عبور باید حداقل ۸ نویسه باشد.",
    mismatch: "تکرار رمز با رمز عبور یکسان نیست.",
    network: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.",
    loginOk: "ورود با موفقیت انجام شد.",
    signupOk: "حساب شما ساخته شد. اکنون می‌توانید وارد شوید."
  };

  var loginForm = document.getElementById("loginForm");
  var signupForm = document.getElementById("signupForm");
  var tabLogin = document.getElementById("tabLogin");
  var tabSignup = document.getElementById("tabSignup");
  var toLogin = document.getElementById("toLogin");
  var toSignup = document.getElementById("toSignup");
  var title = document.getElementById("cardTitle");
  var sub = document.getElementById("cardSub");
  var note = document.getElementById("formNote");

  function setFieldError(inputId, errorId, message) {
    var input = document.getElementById(inputId);
    var slot = document.getElementById(errorId);
    if (slot) slot.textContent = message || "";
    if (input) {
      var field = input.closest(".field");
      if (field) field.classList.toggle("has-error", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }
  }

  function checkEmail(value) {
    if (!value) return MSG.empty;
    if (!EMAIL_RE.test(value)) return MSG.email;
    return "";
  }

  function checkPassword(value) {
    if (!value) return MSG.empty;
    if (value.length < MIN_PASSWORD) return MSG.short;
    return "";
  }

  function clearForm(form) {
    var slots = form.querySelectorAll(".error");
    for (var i = 0; i < slots.length; i++) slots[i].textContent = "";
    var fields = form.querySelectorAll(".field.has-error");
    for (var j = 0; j < fields.length; j++) fields[j].classList.remove("has-error");
  }

  function showNote(text, ok) {
    if (!note) return;
    note.textContent = text || "";
    note.classList.toggle("ok", Boolean(ok));
  }

  function validateLogin() {
    var email = document.getElementById("loginEmail").value.trim();
    var password = document.getElementById("loginPassword").value;

    var emailError = checkEmail(email);
    var passwordError = checkPassword(password);

    setFieldError("loginEmail", "loginEmailError", emailError);
    setFieldError("loginPassword", "loginPasswordError", passwordError);

    return { ok: !emailError && !passwordError, email: email, password: password };
  }

  function validateSignup() {
    var email = document.getElementById("signupEmail").value.trim();
    var password = document.getElementById("signupPassword").value;
    var repeat = document.getElementById("signupRepeat").value;

    var emailError = checkEmail(email);
    var passwordError = checkPassword(password);
    var repeatError = "";
    if (!repeat) repeatError = MSG.empty;
    else if (repeat !== password) repeatError = MSG.mismatch;

    setFieldError("signupEmail", "signupEmailError", emailError);
    setFieldError("signupPassword", "signupPasswordError", passwordError);
    setFieldError("signupRepeat", "signupRepeatError", repeatError);

    return {
      ok: !emailError && !passwordError && !repeatError,
      email: email,
      password: password
    };
  }

  function postJson(url, body) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      showNote("");
      var result = validateLogin();
      if (!result.ok) return; // invalid input: nothing is sent

      postJson("/api/login", { email: result.email, password: result.password })
        .then(function (r) {
          if (r.status >= 200 && r.status < 300) {
            showNote(MSG.loginOk, true);
            return;
          }
          showNote((r.data && r.data.message) || MSG.network, false);
        })
        .catch(function () { showNote(MSG.network, false); });
    });
  }

  if (signupForm) {
    signupForm.addEventListener("submit", function (event) {
      event.preventDefault();
      showNote("");
      var result = validateSignup();
      if (!result.ok) return; // invalid input: nothing is sent

      postJson("/api/register", { email: result.email, password: result.password })
        .then(function (r) {
          if (r.status >= 200 && r.status < 300) {
            showNote(MSG.signupOk, true);
            return;
          }
          showNote((r.data && r.data.message) || MSG.network, false);
        })
        .catch(function () { showNote(MSG.network, false); });
    });
  }

  function showPanel(which) {
    var isSignup = which === "signup";
    clearForm(loginForm);
    clearForm(signupForm);
    signupForm.classList.toggle("is-hidden", !isSignup);
    loginForm.classList.toggle("is-hidden", isSignup);
    tabSignup.classList.toggle("is-active", isSignup);
    tabLogin.classList.toggle("is-active", !isSignup);
    tabSignup.setAttribute("aria-selected", isSignup ? "true" : "false");
    tabLogin.setAttribute("aria-selected", isSignup ? "false" : "true");
    title.textContent = isSignup ? "ساخت حساب تازه" : "ورود به حساب";
    sub.textContent = isSignup
      ? "ایمیل و یک رمز عبور قوی انتخاب کنید."
      : "برای ادامه، ایمیل و رمز عبور خود را وارد کنید.";
    showNote("");
  }

  if (tabLogin) tabLogin.addEventListener("click", function () { showPanel("login"); });
  if (tabSignup) tabSignup.addEventListener("click", function () { showPanel("signup"); });

  if (toSignup) {
    toSignup.addEventListener("click", function (e) { e.preventDefault(); showPanel("signup"); });
  }
  if (toLogin) {
    toLogin.addEventListener("click", function (e) { e.preventDefault(); showPanel("login"); });
  }

  if (location.hash === "#signup" || /\/signup\/?$/.test(location.pathname)) showPanel("signup");

  // Test hooks: what the automated checks read, not a user-facing feature.
  window.__glassAuth = {
    minPassword: MIN_PASSWORD,
    messages: MSG,
    validateLogin: validateLogin,
    validateSignup: validateSignup,
    panel: function () { return signupForm.classList.contains("is-hidden") ? "login" : "signup"; }
  };
})();