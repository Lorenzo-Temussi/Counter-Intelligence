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

async function HTTPDeleteCall(typeOfElement, JSONElement) {
   let response, result;
         
   response = await fetch(`/placeholder/remove-${typeOfElement}/`, {
         method: "DELETE",
         headers: { "Content-Type": "application/json"},
         body: JSONElement
      });

      if (!response.ok) {
         throw new Error(`.${typeOfElement} DELETE method failed.`);
      }

      result = await response.json();
      console.log(`I'm sending a ${typeOfElement} object: \n`, result);

}