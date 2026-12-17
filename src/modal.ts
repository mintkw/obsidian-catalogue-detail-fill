import { ButtonComponent, Modal, requestUrl, Setting } from 'obsidian';
import SearchResult from './components/SearchResult.svelte';
import { mount, unmount } from 'svelte';
import type CatalogueDetailFillPlugin from "./main";

interface GoodreadsSearchResult {
    author: { name: string },
    bookTitleBare: string,
    imageUrl: string,
    bookUrl: string
}

class CatalogueDetailFillModal extends Modal {
    plugin: CatalogueDetailFillPlugin;

    constructor(plugin: CatalogueDetailFillPlugin) {
        super(plugin.app);
        this.plugin = plugin;
    }

    /** 
     * Scrape the provided link and update the target file.
     * Also takes an alertBox argument where errors are displayed, by setting the alertBox's text.
     * */
    enterLink(link: string, alertBox: HTMLDivElement) {
        alertBox.setText("");

        this.plugin.scrapeAndUpdateFile(link).then(
            (value) => { this.close(); }, // fulfilment
            (error) => { // rejection
                if (typeof error === "string") {
                    alertBox.setText("Error: " + error);
                } else if (error instanceof Error) {
                    alertBox.setText("Error: " + error.message);
                }
            }
        )
    }
}

abstract class SearchModal extends CatalogueDetailFillModal {
    searchResults: (ReturnType<typeof SearchResult> | undefined)[] = [];

    onOpen() {
        // Create modal content
        const { contentEl } = this;

        let linkValue = "";

        new Setting(contentEl).setName('Search book title on Goodreads').setHeading();

        const inputSetting = new Setting(contentEl)
            .addText((txt) => txt
                .onChange(async (value) => {
                    linkValue = value;
                }));

        const resultsDiv = contentEl.createDiv();
        resultsDiv.classList.add("cdf-search-results");

        const searchButton = new ButtonComponent(inputSetting.controlEl);
        // When the search button is clicked, close the modal and search for the input title.
        searchButton.setButtonText('Enter').onClick(async () => this.searchTitle(linkValue, resultsDiv).then(
            (value) => { return; }, // fulfilment
            (error) => { // rejection
                if (typeof error === "string") {
                    alertBox.setText("Error: " + error);
                } else if (error instanceof Error) {
                    alertBox.setText("Error: " + error.message);
                }
            }
        ));

        // A text box at the bottom to display information.
        const alertBox = contentEl.createDiv();
        alertBox.classList.add("cdf-link-input-alert");

        // When the enter key is clicked, close the modal and search for the input title.
        contentEl.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.searchTitle(linkValue, resultsDiv).then(
                    (value) => { return; }, // fulfilment
                    (error) => { // rejection
                        if (typeof error === "string") {
                            alertBox.setText("Error: " + error);
                        } else if (error instanceof Error) {
                            alertBox.setText("Error: " + error.message);
                        }
                    }
                );
            }
        });
    }

    onClose() {
        const { contentEl } = this;
        this.clearSearchResults();
        contentEl.empty();
    }

    /** Clear any currently displayed search results. */
    clearSearchResults() {
        for (let i = 0; i < this.searchResults.length; i++) {
            let component = this.searchResults[i];
            if (component) {
                void unmount(component);
            }
        }
        this.searchResults = [];
    }

    /**
     * Use the platform-specific API to search its database for the input,
     * then display the search results in the modal.
     * */
    abstract searchTitle(title: string, resultsDiv: HTMLDivElement): Promise<void>;
}

export class GoodreadsSearchModal extends SearchModal {
    async searchTitle(title: string, resultsDiv: HTMLDivElement) {
        // Unmount any existing search result components
        this.clearSearchResults();

        resultsDiv.empty();

        const { contentEl } = this;
        // Use Goodreads' undocumented API to return the top five results.
        const response = await requestUrl("https://www.goodreads.com/book/auto_complete?format=json&q=" + title);

        const responseJson = response.json as GoodreadsSearchResult[];

        // A text box at the bottom to display information.
        const alertBox = contentEl.createDiv();
        alertBox.classList.add("cdf-link-input-alert");

        for (let i = 0; i < responseJson.length; i++) {
            const authorName: string = responseJson[i]?.author.name ?? "(Author unknown)";
            const bookTitle: string = responseJson[i]?.bookTitleBare ?? "(Title unknown)";
            const imageUrl: string = responseJson[i]?.imageUrl ?? "";

            let bookUrl = responseJson[i]?.bookUrl;
            if (!bookUrl) {
                continue;
            }

            bookUrl = "https://www.goodreads.com" + bookUrl;
            let resultDiv = resultsDiv.createDiv();

            // Render a search result component in the modal.
            let component = mount(SearchResult, {
                target: resultDiv,
                props: {
                    imgUrl: imageUrl,
                    title: bookTitle,
                    author: authorName,
                },
            });
            this.searchResults.push(component);

            resultDiv.addEventListener('click', (value) => this.enterLink(bookUrl, alertBox));
        }
    }
}

export class LinkInputModal extends CatalogueDetailFillModal {
    onOpen() {
        // Create modal content
        const { contentEl } = this;

        let linkValue = "";

        new Setting(contentEl).setName('Enter source link').setHeading();

        new Setting(contentEl)
            .addText((txt) => txt
                .onChange(async (value) => {
                    linkValue = value;
                }))
            .addButton((btn) => btn
                .setButtonText('Enter')
                .onClick(async () => this.enterLink(linkValue, alertBox)));

        // A text box at the bottom to display information.
        const alertBox = contentEl.createDiv();
        alertBox.classList.add("cdf-link-input-alert");

        // When the enter key is clicked, close the modal and run the scraping code.
        contentEl.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.enterLink(linkValue, alertBox);
            }
        });
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }
}