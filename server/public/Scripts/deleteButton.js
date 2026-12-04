function deleteElement() {
   this.parentElement.remove();
}

function deleteWindow() {
   let tempElem = this;
   while (!tempElem.classList.contains("window")) {
      tempElem = tempElem.parentElement;
   }
   tempElem.remove();
}

function deleteWorkspace() {
   this.parentElement.remove();
}