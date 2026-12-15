let page_info; 

window.addEventListener("load", async () => {
    page_info = await updateProfilePage();

    const logOutButton = document.querySelector(".log-out");
    logOutButton.addEventListener("click", tryLogOut);

    renderProfilePage();
})

function renderProfilePage() {
    const slug = document.querySelector(".user-slug");
    slug.textContent = page_info.slug;

    const username = document.querySelector(".username");
    username.textContent = page_info.username;

    const email = document.querySelector(".email");
    email.textContent = page_info.email;

    const privileges = document.querySelector(".privileges");
    privileges.textContent = page_info.privileges;
}