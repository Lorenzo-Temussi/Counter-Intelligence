// Modify Elements in DOM

//

// Functions to add

//

const addElement = (() => {
    console.log("called");
    let dialog;
    let form;
    let destination;

    function initializeAddLinkDialog() {
        dialog = document.getElementById("add-link-dialog");
        form = document.getElementById("add-link-form");
        const cancelButton = document.getElementById("cancel-add-link");
        dialog.classList.toggle("hidden");

        form.addEventListener("submit", handleFormSubmit);
        cancelButton.addEventListener("click", () => dialog.close());
    }

    function parseHttpUrl(value, input) {
        let url;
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

    function handleFormSubmit(event) {
        event.preventDefault();

        const urlInput = form.querySelector('input[name="url"]');
        const imageInput = form.querySelector('input[name="image"]');
        const data = new FormData(form);
        const url = parseHttpUrl(String(data.get("url") ?? "").trim(), urlInput);

        if (!url) {
            return;
        }

        const name = String(data.get("name") ?? "").trim() || url.hostname;
        const imageValue = String(data.get("image") ?? "").trim();
        const imageUrl = imageValue
            ? parseHttpUrl(imageValue, imageInput)
            : null;

        if (imageValue && !imageUrl) {
            return;
        }
        if (!destination) {
            throw new Error("No destination window is selected.");
        }

        const row = document.createElement("div");
        row.className = "window-element";

        const image = document.createElement("img");
        image.className = "elem-icon";
        if (imageUrl) {
            image.src = imageUrl.href;
        } else {
            const faviconUrl = new URL("https://www.google.com/s2/favicons");
            faviconUrl.searchParams.set("domain_url", url.origin);
            faviconUrl.searchParams.set("sz", "64");
            image.src = faviconUrl.href;
        }
        image.alt = "";

        const link = document.createElement("a");
        link.className = "elem-link";
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = name;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.type = "button";
        deleteButton.textContent = "x";
        deleteButton.addEventListener("click", deleteElement);

        row.append(image, link, deleteButton);
        destination.append(row);
        destination = null;
        dialog.close();
    }

    window.addEventListener("load", initializeAddLinkDialog, { once: true });

    return function addElement() {
        destination = this
            .closest(".window-content")
            ?.querySelector(".window-elements");

        if (!destination) {
            throw new Error("The add button is not inside a window.");
        }

        form.reset();
        dialog.showModal();
    };
})();

function addNewElement(windowId, link, name, imageUrl) {

    // img primer

    const faviconUrl = new URL("https://www.google.com/s2/favicons");
            faviconUrl.searchParams.set("domain_url", link);
            faviconUrl.searchParams.set("sz", "64");

    // La Monster mi consente di create funzioni senza testarle. Sono le 23 e mi fanno male i pettorali e un trapezio.
    const newElementInner = `
                <img class="elem-icon" src="${imageUrl || faviconUrl.href}">   
                <a class="elem-link" href="${link}" target="_blank">${name || link}</a>
                <button class="delete-button">x</button>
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
                <div class="add-elem">
                    <button class="add-button">+</button>
                </div>
            </div>`;

    const newWindow = document.createElement("div");
    newWindow.classList.add("window");
    newWindow.innerHTML = newWindowInner;
    const addWindowDiv = Array.from(document.getElementsByClassName("add-window"))[0];
    document.getElementById("content").insertBefore(newWindow, addWindowDiv);
    newWindow.getElementsByClassName("add-button")[0]
        .addEventListener("click", addElement);

    
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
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
                        <img src="Pictures/liz-holmes.jpg" class="account-image">
                        <p class="workspace-name">${name}</p>
                    </div>`;
    const newWorkspace = document.createElement("div");                
    const workspaceList = Array.from(document.getElementsByClassName("workspace-list"))[0];
    
    workspaceList.appendChild(newWorkspace);
    newWorkspace.innerHTML = newWorkspaceInner;
    newWorkspace.addEventListener("click", selectWorkspace);
    newWorkspace.classList.add("workspace-element", "background");

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "x";
    deleteButton.addEventListener("click", deleteWorkspace);
    newWorkspace.appendChild(deleteButton);

    return newWorkspace;
}

//

// Functions to remove/delete

//

function deleteElement() {
   const elemToDelete = this.parentElement;
   const JSONElement = JSON.stringify({
      elementLink: elemToDelete.querySelector(".elem-link").textContent.trim(),
      windowName: elemToDelete.closest(".window").querySelector(".window-name").textContent.trim(),
      workspaceId: getWsId()
   });

   HTTPDeleteCall("element", JSONElement);   

   elemToDelete.remove();
}

function deleteWindow() {
   let elemToDelete = this;
   while (!elemToDelete.classList.contains("window")) {
      elemToDelete = elemToDelete.parentElement;
   }
   const JSONElement = JSON.stringify({
      windowName: elemToDelete.querySelector(".window-name").textContent.trim(),
      workspaceId: getWsId()
   });
   HTTPDeleteCall("window", JSONElement);
   elemToDelete.remove();
   return elemToDelete;
}

function deleteWorkspace() {
   const elemToDelete = this.parentElement;
   const JSONElement = JSON.stringify({
      workspaceName: elemToDelete.querySelector(".workspace-name").textContent.trim(),
      username: document.getElementById("username").textContent.trim()
   });
   HTTPDeleteCall("workspace", JSONElement);

   elemToDelete.remove();
   return elemToDelete;
}

