// Modify Elements in DOM

//

// Functions to add

//

function inputNewElement() {
    let url = null;
    
    // Gets clicked
    console.log("Clicked add element button");
    const windowId = this.closest(".window").id.split("-")[1];

    if (!windowId) {
            throw new Error("You haven't declared a window to create the element in.");
    }

    // Create Dialog Box (really makes it visible)

    console.log("Open Dialog!");
    const dialog = document.getElementById("add-link-dialog");
    const form = document.getElementById("add-link-form");
    const cancelButton = document.getElementById("cancel-add-link");
    dialog.classList.remove("hidden");
    dialog.showModal();

    form.onsubmit = handleFormSubmit;
    cancelButton.onclick = () => dialog.close();

    // parse content

    function handleFormSubmit(event) {
        event.preventDefault();

        const urlInput = form.querySelector('input[name="url"]');
        const data = new FormData(form);
        url = parseHttpUrl(String(data.get("url") ?? "").trim(), urlInput);

        if (!url) {
            return;
        }

        form.reset();
        dialog.close();        
        return postNewElement(windowId, url);        
    }

    // idk this  

    function parseHttpUrl(value, input) {
        try {
            url = new URL(value);
        } catch {
            url = null;
        }

        if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) {
            input.setCustomValidity("Enter a valid http or https URL.");
            input.reportValidity();
            input.setCustomValidity("");
            return null;
        }

        input.setCustomValidity("");
        return url;
    }

    // Conlusion


    
    // On submit, call addNewElement with the data from the form, and make form hidden again

    
}

function addElement(windowId, link, name, imageUrl) {

    // img primer

    const faviconUrl = new URL("https://www.google.com/s2/favicons");
            faviconUrl.searchParams.set("domain_url", link);
            faviconUrl.searchParams.set("sz", "64");

    // La Monster mi consente di create funzioni senza testarle. Sono le 23 e mi fanno male i pettorali e un trapezio.
    const newElementInner = `
                <img class="elem-icon" src="${imageUrl || faviconUrl.href}">   
                <a class="elem-link" href="${link}" target="_blank">${name || link}</a>
                <button class="delete-button delete-mode hidden">x</button>
            `;
    const newElement = document.createElement("div");
    newElement.classList.add("window-element");
    newElement.innerHTML = newElementInner;
    const destination = document.getElementById(`window-${windowId}`)?.querySelector(".window-elements");
    if (!destination) throw new Error(`Window ${windowId} has no element container`);

    destination.append(newElement);
    newElement.querySelector(".delete-button").addEventListener("click", deleteElement);

    return newElement;
}


function addWindow(windowName) {
    
    const newWindowInner = `
            <div class="window-header">
            <p class="window-name">${windowName}</p>
            </div>
            <div class="window-content">
                <div class="window-elements">
                </div>
                <div class="edit-mode last-element-child">
                    <div class="add-elem">
                        <button class="add-button edit-mode">+</button>
                    </div>
                </div>
            </div>`;

    const newWindow = document.createElement("div");
    newWindow.classList.add("window");
    newWindow.innerHTML = newWindowInner;
    const addWindowDiv = Array.from(document.getElementsByClassName("edit-mode last-window-child"))[0];
    document.getElementById("content").insertBefore(newWindow, addWindowDiv);
    newWindow.getElementsByClassName("add-button")[0]
        .addEventListener("click", inputNewElement);

    
    const deleteButton = document.createElement("button");
    deleteButton.classList.add("delete-button",  "delete-mode", "hidden");
    deleteButton.type = "button";
    deleteButton.textContent = "x";
    deleteButton.addEventListener("click", deleteWindow);
    newWindow.querySelector(".window-header").appendChild(deleteButton);
    return newWindow;
}

function createWorkspace(name) {
    name = name ||document.getElementById("username").textContent.trim();
    console.log("PING!! createWS chiamata!");
    const newWorkspaceInner = `
                    <div class="workspace-details">
                        <img src="/Pictures/liz-holmes.jpg" class="account-image">
                        <p class="workspace-name"></p>
                    </div>
                    <div class="visibility-mode">
                        <div class="visibility-box">
                            <i class="is-public fa fa-3x fa-eye"></i>
                            <i class="is-private fa fa-3x fa-eye-slash"></i>
                        </div>
                    </div>
                    <div class="delete-mode">
                        <button class="delete-button" type="button">x</button>
                    </div>`;
    const newWorkspace = document.createElement("div");                
    const workspaceList = Array.from(document.getElementsByClassName("workspace-list"))[0];
    
    workspaceList.appendChild(newWorkspace);
    newWorkspace.innerHTML = newWorkspaceInner;
    newWorkspace.querySelector(".workspace-name").textContent = name;
    newWorkspace.addEventListener("click", selectWorkspace);
    newWorkspace.classList.add("workspace-element", "background");

    const deleteButton = newWorkspace.querySelector(".delete-button");
    deleteButton.addEventListener("click", deleteWorkspace);

    return newWorkspace;
}

//

// Functions to remove/delete

//

async function deleteElement() {
   const elemToDelete = this.parentElement;
   const JSONElement = JSON.stringify({
      elementLink: elemToDelete.querySelector(".elem-link").textContent.trim(),
      windowName: elemToDelete.closest(".window").querySelector(".window-name").textContent.trim(),
      workspaceId: getWsId()
   });

   if (await HTTPDeleteCall("element", JSONElement) != 0) {
    return;
   };

   elemToDelete.remove();
}

async function deleteWindow() {
   let elemToDelete = this;
   while (!elemToDelete.classList.contains("window")) {
      elemToDelete = elemToDelete.parentElement;
   }
   const JSONElement = JSON.stringify({
      windowName: elemToDelete.querySelector(".window-name").textContent.trim(),
      workspaceId: getWsId()
   });
   if (await HTTPDeleteCall("window", JSONElement) != 0) {
    return;
   }
   elemToDelete.remove();
   return elemToDelete;
}

async function deleteWorkspace(event) {
   event.stopPropagation();
   const elemToDelete = this.parentElement.parentElement;
   console.log(elemToDelete);
   const fallbackWorkspace = elemToDelete.previousElementSibling || elemToDelete.nextElementSibling;
   const wasSelected = elemToDelete.classList.contains("selected");
   const JSONElement = JSON.stringify({
      workspaceName: elemToDelete.querySelector(".workspace-name").textContent.trim(),
      username: document.getElementById("username").textContent.trim()
   });
   
   if (await HTTPDeleteCall("workspace", JSONElement) != 0) {
    return;
   };

   if (wasSelected) fallbackWorkspace?.click();
   elemToDelete.remove();
   return elemToDelete;
}

function getUsernameFromUrl() {
    return window.location.pathname.match(/^\/(?:user-space|profile)\/([^/]+)\/?$/)?.[1];
}

function switchVisibility(event) {
    event.stopPropagation();
    console.log("switch visibility called");
}