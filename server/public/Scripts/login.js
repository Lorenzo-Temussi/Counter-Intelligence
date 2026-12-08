window.addEventListener("load", function () {
    const form = document.querySelector(".login-form");
    form.addEventListener("submit", tryLogin);

    const guestLogin = document.querySelector(".guest-login-button");
    guestLogin.addEventListener("click", tryGuestLogin);
})

function tryGuestLogin() {
    window.open("/browse-new", "_self");
}


   