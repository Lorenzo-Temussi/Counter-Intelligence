let userPageData;
let pageMode = "work" // can be "work", "delete", "visibility", "edit". Anything else is deafulted to work.

window.addEventListener("load", async function() {

    const addElemBtn = Array.from(this.document.getElementsByClassName("add-button"));
    addElemBtn.forEach(btn => btn.addEventListener("click", inputNewElement));
    const delElemBtn = Array.from(this.document.getElementsByClassName("delete-button"));
    delElemBtn.forEach(btn => btn.addEventListener("click", deleteElement));

    const addWindBtn = Array.from(this.document.getElementsByClassName("add-window-button"));

    // TODO: rework this here thing into an actual separate function, then called here
    addWindBtn.forEach(btn => btn.addEventListener("click", () => {
        const name = window.prompt("Window name")?.trim();
        if (name) postNewWindow(name).catch(console.error);
    }));
    
    const sidebar = this.document.getElementById("sidebar");
    sidebar.addEventListener("mouseover", toggleLeftSidebar);
    sidebar.addEventListener("mouseout", toggleLeftSidebar);

    const workspaceElem = Array.from(document.getElementsByClassName("workspace-element"));
    workspaceElem.forEach(el => el.addEventListener("click", selectWorkspace));

    const addWorkspace = Array.from(document.getElementsByClassName("add-workspace"))[0].getElementsByTagName("button")[0];
    addWorkspace.addEventListener("click", () => {
        const name = window.prompt("Workspace name")?.trim();
        if (name) postNewWorkspace(name).catch(console.error);
    });

    const username = this.document.querySelector("#username");
    username.textContent = window.location.pathname.match(/^\/user-space\/([^/]+)\/?$/)?.[1];

    const operationsButton = this.document.querySelector("#operations-button");
    operationsButton.addEventListener("click", clickOperations);

    const browseNewButton = this.document.querySelector("#browse-new-button");
    browseNewButton.addEventListener("click", clickBrowseNew);    

    const friendsButton = this.document.querySelector("#friends-button");
    friendsButton.addEventListener("click", clickFriends);

    const settingsButton = this.document.querySelector("#settings-button");
    settingsButton.addEventListener("click", clickSettings);

    // Update the user space

    updateUserPage();

})

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    sidebar.classList.toggle("hidden");

    const content = document.getElementById("content");
    content.style.width = sidebar.classList.contains("hidden") ? "80%" : "70%";
}



// OLD SIDEBAR.JS FILE

function toggleLeftSidebar() {
    console.log("Expands the sb");
    this.classList.toggle("sidebar-compact");
    this.classList.toggle("sidebar-expanded");
}

function selectWorkspace() {
    const selectedElems = Array.from(document.getElementsByClassName("workspace-element selected"));
    selectedElems.forEach(el => {
        el.classList.remove("selected");
        el.classList.add("background");
    });
    this.classList.add("selected");
    this.classList.remove("background");

    renderWorkspace();
}   

function getWsId() {
    const selectedWorkspace = Array.from(document.querySelectorAll(".workspace-element.selected"))[0];
    return selectedWorkspace ? selectedWorkspace.id : null;
}

function renderUserPage(fetchedJSON) {
    
    // JSON can be parsed with .titles
    const oldWorkspaces = Array.from(document.getElementsByClassName("workspace-element"));
    oldWorkspaces.forEach(el => el.remove());
    const oldWindows = Array.from(document.getElementsByClassName("window"));
    oldWindows.forEach(el => el.remove());
    

    const newWorkspaces = Array.from(fetchedJSON.workspaces);
    newWorkspaces.forEach(el => {
        const temp = createWorkspace(el.title);
        temp.id = el.id;
    });

    const firstWorkspace = document.querySelector(".workspace-element");
    if (firstWorkspace) {
        firstWorkspace.click();
    }
}

function renderWorkspace() {
    const workspaceId = getWsId();
    document.querySelectorAll("#content > .window")
        .forEach(window => window.remove());

    if (!workspaceId || !userPageData) {
        return;
    }

    userPageData.windows
        .filter(window => String(window.workspaceId) === workspaceId)
        .forEach(window => {
            const element = addWindow(window.title);
            element.id = `window-${window.id}`;

            userPageData.elements
            .filter(el => String(el.windowId) === String(window.id))
            .forEach(el => {
                const newElement = addElement(window.id, el.link, null, null);
            });
        });
}

// Button Suite

// ---- Operation Button ----- 
function clickOperations() {
    if (pageMode == "edit") {
        deleteMode();
    } else {
        editMode();
    }
}

// WORK MODE

function workMode() {
    pageMode = "work";
    
    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));
}

// DELETE MODE

function deleteMode() {
    pageMode = "delete";

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));


    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.remove("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));

}

// VISIBILITY MODE

function visibilityMode() {
    pageMode = "visibility";
    
    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));

    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.remove("hidden"));

}

// EDIT MODE

function editMode() {
    pageMode = "edit";

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.remove("hidden"));

    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));
}

// ---- Browse New Button ----- 

function clickBrowseNew() {

}

// ---- Friends Button ----

function clickFriends() {

}

// ---- Settings Button ----

function clickSettings() {

}