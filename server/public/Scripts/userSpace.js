let userPageData;
let isYourPage;
let pageMode = "work" // can be "work", "delete", "visibility", "edit". Anything else is defaulted to work.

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
    username.textContent = getUsernameFromUrl();
    username.addEventListener("click", tryOpenProfile);

    // Init button suite

    const operationsButton = this.document.querySelector("#operations-button");
    operationsButton.addEventListener("click", clickOperations);

    const browseNewButton = this.document.querySelector("#browse-new-button");
    browseNewButton.addEventListener("click", clickBrowseNew);    

    const friendsButton = this.document.querySelector("#friends-button");
    friendsButton.addEventListener("click", clickFriends);

    const settingsButton = this.document.querySelector("#settings-button");
    settingsButton.addEventListener("click", clickSettings);

    // Init operations suite

    const editModeButton = this.document.querySelector("#edit-button");
    editModeButton.addEventListener("click", clickEditMode);

    const deleteModeButton = this.document.querySelector("#delete-button");
    deleteModeButton.addEventListener("click", clickDeleteMode);    

    const visibilityModeButton = this.document.querySelector("#visibility-button");
    visibilityModeButton.addEventListener("click", clickVisibilityMode);

    // Button-suite-visibility init

    const operationsButtonSuite = this.document.querySelector(".operations-suite-container");
    operationsButtonSuite.classList.add("hidden");

    const visibilityButtons = document.querySelectorAll(".visibility-box");
    visibilityButtons.forEach(but => but.addEventListener("click", switchVisibility));

    // Update the user space

    await (updateUserPage());

    workMode();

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
    switch(pageMode) {
        case "edit":
            editMode();
            break;
        case "delete": 
            deleteMode();
            break;
        case "visibility":
            visibilityMode();
            break;
        default:
            workMode();
    }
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
        temp.classList.add(el.ws_status == 'public' ? "public-ws" : "private-ws");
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

    const authFeatures = document.querySelectorAll(".require-auth");
    if (userPageData.authorization.isAuthorized == false) {
        authFeatures.forEach(el => el.classList.add("hidden"));
    }
}

// Button Suite

// ---- Operation Button ----- 
function clickOperations() {
    const operationButtonsSuite = document.querySelector(".operations-suite-container");
    operationButtonsSuite.classList.toggle("hidden");

    const operationsIcon = document.getElementById("operations-button").getElementsByTagName("i")[0];

    if (operationsIcon.classList.contains("fa-chevron-left")) {
        operationsIcon.classList.toggle("fa-chevron-left");
        operationsIcon.classList.toggle("fa-chevron-right");
        operationsIcon.classList.add("operation-menu-open");
        operationsIcon.classList.remove("operation-menu-closed");
    } else if (operationsIcon.classList.contains("fa-chevron-right")) {
        operationsIcon.classList.toggle("fa-chevron-left");
        operationsIcon.classList.toggle("fa-chevron-right");
        operationsIcon.classList.remove("operation-menu-open");
        operationsIcon.classList.add("operation-menu-closed");
    } else {
        operationsIcon.classList = ("fa fa-3x fa-chevron-right");
        operationsIcon.classList.add("operation-menu-open");
        operationsIcon.classList.remove("operation-menu-closed");
        workMode();
    }
}

// WORK MODE

function workMode() {
    pageMode = "work";
    console.log("Called workMode()");
    
    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));
}

// DELETE MODE

function clickDeleteMode() {
    deleteMode();
    collapseButtons();
}

function deleteMode() {
    
    pageMode = "delete";
    console.log("Called deleteMode()");

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));


    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.remove("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));
}

// VISIBILITY MODE

function clickVisibilityMode() {
    visibilityMode();
    collapseButtons();
}

function visibilityMode() {
    
    pageMode = "visibility";
    console.log("Called visibilityMode()");

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.add("hidden"));

    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.remove("hidden"));

    const workspaces = document.querySelectorAll(".workspace-element");
    workspaces.forEach(ws => {
        if (ws.classList.contains("public-ws")) {
            ws.querySelector(".is-public").classList.remove("hidden");
            ws.querySelector(".is-private").classList.add("hidden");
        } else {
            ws.querySelector(".is-public").classList.add("hidden");
            ws.querySelector(".is-private").classList.remove("hidden");
        }
    })

    
}

// EDIT MODE

function clickEditMode() {
    editMode();
    collapseButtons();
}

function editMode() {
    
    pageMode = "edit";
    console.log("Called editMode()");

    const editDivs = document.querySelectorAll(".edit-mode");
    editDivs.forEach(elem => elem.classList.remove("hidden"));

    const deleteDivs = document.querySelectorAll(".delete-mode");
    deleteDivs.forEach(elem => elem.classList.add("hidden"));

    const visibilityDivs = document.querySelectorAll(".visibility-mode");
    visibilityDivs.forEach(elem => elem.classList.add("hidden"));
}

function collapseButtons() {
    const operationButtonsSuite = document.querySelector(".operations-suite-container");
    operationButtonsSuite.classList.toggle("hidden");

    const operationsIcon = document.getElementById("operations-button").getElementsByTagName("i")[0];
    let temp;

    switch(pageMode) {
        case "delete":
            temp = "fa fa-3x fa-trash"
            break;
        case "edit":
            temp = "fa fa-3x fa-pencil"
            break;
        case "visibility":
            temp = "fa fa-3x fa-eye";
            break;
        default:
            temp = "fa fa-3x fa-chevron-left"
            break;
    }

    operationsIcon.classList = temp;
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

