window.addEventListener("load", async function() {
    const prevPage = document.querySelector(".previous-page");
    const nextPage = document.querySelector(".next-page");
    let currentPage = 0;
    const numOfElementsPerPage = 4;
    
    
    /* Init elements */
    for(let i = 0; i < numOfElementsPerPage; i++) {
        const newBrowseElementInner = `
                        <div>
                            <img src="Pictures/liz-holmes.jpg" class="account-image">   
                        </div>
                        <div class="browse-description">
                            <div class="browse-clickable-text"><a class="browse-name"></a><p class="separator">:/ /: </p><a class="browse-title"></a></div>
                        </div>
                    `;
    const newBrowseElement = document.createElement("div");                
    const browseGrid = Array.from(document.getElementsByClassName("the-grid"))[0];
    
    browseGrid.appendChild(newBrowseElement);
    newBrowseElement.innerHTML = newBrowseElementInner;
    
    newBrowseElement.classList.add("browse-entry");
    }    

    await updateBrowsePage(currentPage, numOfElementsPerPage);

    prevPage?.addEventListener("click", async () => {
        if (currentPage > 0) {
            currentPage--;
            await updateBrowsePage(currentPage, numOfElementsPerPage);
        }
    });

    nextPage?.addEventListener("click", goToNextPage);

    async function goToNextPage() {
        const nextPageNumber = currentPage + 1;
        const pageLoaded = await updateBrowsePage(nextPageNumber, numOfElementsPerPage);
        if (!pageLoaded) {
            return;
        }
        currentPage = nextPageNumber;
    }
});

function visitPage(event) {
    const username = event.currentTarget.textContent.trim();
    window.location.assign(`/user-space/${encodeURIComponent(username)}`);
}

