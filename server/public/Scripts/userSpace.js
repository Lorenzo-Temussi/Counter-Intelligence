window.addEventListener("load", async function() {

    

    const addElemBtn = Array.from(this.document.getElementsByClassName("add-button"));
    addElemBtn.forEach(btn => btn.addEventListener("click", addElement));
    const delElemBtn = Array.from(this.document.getElementsByClassName("delete-button"));
    delElemBtn.forEach(btn => btn.addEventListener("click", deleteElement));

    const addWindBtn = Array.from(this.document.getElementsByClassName("add-window-button"));
    addWindBtn.forEach(btn => btn.addEventListener("click", addWindow));
    
    const sidebar = this.document.getElementById("sidebar");
    sidebar.addEventListener("mouseover", toggleLeftSidebar);
    sidebar.addEventListener("mouseout", toggleLeftSidebar);

    const workspaceElem = Array.from(document.getElementsByClassName("workspace-element"));
    workspaceElem.forEach(el => el.addEventListener("click", selectWorkspace));

    const addWorkspace = Array.from(document.getElementsByClassName("add-workspace"))[0].getElementsByTagName("button")[0];
    addWorkspace.addEventListener("click", createWorkspace);

    // Update the user space

    updateUserPage();

})

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    sidebar.classList.toggle("hidden");

    const content = document.getElementById("content");
    content.style.width = sidebar.classList.contains("hidden") ? "80%" : "70%";
}

async function updateUserPage() {

    const username = "demo_noah";

    const params = new URLSearchParams ({
        username: username
    });
    const dbQueryCurrentPage = await fetch(`/get-user-space/?${params}`);

    if (!dbQueryCurrentPage.ok) {
        throw new Error("Whoops query went crazy there ahahah...");
    }
    
    const fetchedJSON = await dbQueryCurrentPage.json();
    console.log("UUP procced and produced a json: \n", fetchedJSON);
    renderUserPage(fetchedJSON);
}

function renderUserPage(fetchedJSON) {
    
    // JSON can be parsed with .titles
    const oldWorkspaces = Array.from(document.getElementsByClassName("workspace-element"));
    oldWorkspaces.forEach(el => el.remove());
    const oldWindows = Array.from(document.getElementsByClassName("window"));
    oldWindows.forEach(el => el.remove());
    

    const newWorkspaces = Array.from(fetchedJSON.workspaces);
    const newWindows = Array.from(fetchedJSON.windows);
    const newElements = Array.from(fetchedJSON.elements);

    
    newWorkspaces.forEach(el => {
        const temp = createWorkspace(el.title);
        temp.id = el.id;
    });
    Array.from(document.getElementsByClassName("workspace-element"))[0].selectWorkspace();

    const workspaceID = getWsId();
    console.log(workspaceID);

    newWindows.forEach(wd => {
        if (wd.workspaceId == workspaceID) {
            let temp = createWindow(wd.title);
            temp.id = wd.id;
        }
    });
}