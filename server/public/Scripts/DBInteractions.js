
// GET CALLS


async function updateBrowsePage(currentPage, numOfElementsPerPage) {
    const browseElements = Array.from(document.getElementsByClassName("browse-entry"));
    const params = new URLSearchParams({
        currentPage: String(currentPage),
        numOfElementsPerPage: String(numOfElementsPerPage)
    });
    const dbQueryCurrentPage = await fetch(`/get-new-browse/?${params}`);
    if (!dbQueryCurrentPage.ok) {
        throw new Error(`Failed to load browse entries (${dbQueryCurrentPage.status})`);
    }
    const fetchedJSON = await dbQueryCurrentPage.json();
    if (fetchedJSON.titles.length === 0) {
        return false;
    }

    browseElements.forEach((el, ctr) => {
        const browseTitle = el.getElementsByClassName("browse-title")[0]; 
        const browseName = el.getElementsByClassName("browse-name")[0];
        const title = fetchedJSON.titles[ctr];
        const slug = fetchedJSON.slugs[ctr];

        if (title === undefined || slug === undefined) {
            el.hidden = true;
            return;
        }

        el.hidden = false;

        browseTitle.textContent = title;
        browseName.textContent = slug;
        browseName.addEventListener("click", visitPage);
    })

    return true;
}


async function updateUserPage() {

    const username = getUsernameFromUrl();

    const params = new URLSearchParams ({
        username: username
    });
    const dbQueryCurrentPage = await fetch(`/get-user-space/?${params}`);

    if (!dbQueryCurrentPage.ok) {
        throw new Error("Whoops query went crazy there ahahah...");
    }
    
    const fetchedJSON = await dbQueryCurrentPage.json();
    userPageData = fetchedJSON;
    console.log("UUP procced and produced a json: \n", fetchedJSON);
    renderUserPage(fetchedJSON);
}




// POST CALLS

async function postNewElement(windowId, elementLink) {
    
    
    const username = getUsernameFromUrl();


    const response = await fetch("/authorized/add-element/", {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({
            workspaceId: getWsId(),
            windowId: windowId,
            elementLink: elementLink ,
            username: username            
        })
    });

    if (!response.ok) {
        throw new Error("Element POST method failed.");
    }

    const result = await response.json();
    console.log("I'm sending an element object: \n", result);

    // Check that the window is still on page brofre trying to render it

    if (userPageData && Array.isArray(userPageData.elements)) {
        userPageData.elements.push({ link: elementLink, windowId });
    }

    if (!document.getElementById(`window-${windowId}`)?.isConnected) {
        return null;
    }

    return addElement(windowId, elementLink);
}

async function postNewWindow(windowName) {
    
    const workspaceId = getWsId();
    const username = getUsernameFromUrl();


    const response = await fetch("/authorized/add-window/", {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({
            windowName: windowName,
            workspaceId: workspaceId,
            username: username
            
        })
    });

    if (!response.ok) {
        throw new Error("Window POST method failed.");
    }

    const result = await response.json();
    console.log("I'm sending a window object: \n", result);
    
    const newWindow = addWindow(windowName);
    newWindow.id = `window-${result.id}`;
    return newWindow;
}



async function postNewWorkspace(workspaceName) {
    workspaceName = workspaceName.trim();
    const username = getUsernameFromUrl();

    if (!workspaceName) {
        throw new Error("Workspace name cannot be empty.");
    }

    const response = await fetch("/authorized/add-workspace/", {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({
            workspaceName: workspaceName,
            username: username           
        })
    });
    console.log("POST request sent for new workspace:", { workspaceName, username });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Workspace POST method failed. Details: ${details}`);
    }

    const result = await response.json();
    console.log("I'm sending an workspace object: \n", result);

    const newWorkspace = createWorkspace(workspaceName);
    newWorkspace.id = String(result.id);
    newWorkspace.click();
    return newWorkspace;
}

// DELETE CALLS
    // All of them are managed through this one method.

async function HTTPDeleteCall(typeOfElement, JSONElement) {
   let response, result;
   const username = getUsernameFromUrl();

   let body;

   if (typeOfElement == "window") {
    const {windowName, workspaceId} = JSON.parse(JSONElement);
    console.log(windowName, workspaceId);
    console.log(JSONElement);
    body = JSON.stringify({
        windowName: windowName, 
        workspaceId: workspaceId, 
        username: username
   });
   } else if (typeOfElement == "element"){
    const {elementLink, windowName, workspaceId} = JSON.parse(JSONElement);
    body = JSON.stringify({
        elementLink: elementLink,
        windowName: windowName, 
        workspaceId: workspaceId, 
        username: username
   });
   } else if (typeOfElement == "workspace") {
    const {workspaceName, username} = JSON.parse(JSONElement);
    body = JSON.stringify({
        workspaceName: workspaceName,
        username: username
    });
   } else {
    return -1;
   }
   

   console.log(body);
         
   response = await fetch(`/authorized/remove-${typeOfElement}/`, {
         method: "DELETE",
         headers: { "Content-Type": "application/json"},
         body: body
    });

    if (!response.ok) {
        console.log(`.${typeOfElement} DELETE method failed.`);
        return -1;
    }

    result = await response.json();
    console.log(result);
    console.log(`Deletion of a ${typeOfElement} object: \n`, result);
    return 0;   
}

async function tryLogin(event) {
    
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const credentials = {
        email: String(data.get("email") ?? "").trim(),
        password: String(data.get("password") ?? "")
    };

    const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials)
    });


    if (!response.ok) {
        throw new Error(`The login attempt was unsuccesful.`);
    }

    const result = await response.json();
    console.log(`I have sent a login request: \n`, result);
    window.open(`/user-space/${result.user_slug}`, "_self");
}

async function tryLogOut(event) {
    const username = document.querySelector(".user-slug").textContent;

    const response = await fetch(`api/logout:${username}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "username": user_slug,
        }) 
    });

    if (!response.ok) {
        throw new Error(`The logout attempt was unsuccessful.`);
    }

    const result = await response.json();
    console.log(`I have sent a login request: \n`, result);
}

// PROFILE

function tryOpenProfile() {
    window.open(`/profile/${getUsernameFromUrl()}`, "_self");
}

async function updateProfilePage() {
    console.log("called updateProfilePage");
    const response = await fetch(`/api/update/profile/${getUsernameFromUrl()}`);

    if (!response.ok) {
        throw new Error(`The profile update attempt was unsuccessful.`);
    }

    const result = await response.json();
    console.log(`I have sent a login request: \n`, result);

    return result;
}

async function tryLogOut() {
    console.log("called tryLogOut()");
    const user_slug = getUsernameFromUrl();
    const response = await fetch(`/api/logout/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "username": user_slug,
        }) 
    });

    if (!response.ok) {
        throw new Error(`The logout attempt was unsuccessful.`);
    }

    const result = await response.json();
    console.log(`I have sent a logout request: \n`, result);
    window.open(`/`, "_self");
}