import { ButtonComponent, MarkdownView, Modal, Notice, Plugin, requestUrl, Setting } from 'obsidian';
import { DEFAULT_SETTINGS, type CatalogueDetailFillSettings, CatalogueDetailFillSettingTab } from './settings';
import { WebpageScraper } from './scrape';
import type { Properties } from './details';
import SearchResult from './components/SearchResult.svelte';
import { mount, unmount } from 'svelte';


/**
 * The plugin's entry point. Obsidian creates one instance of this class
 * when the plugin is enabled and calls {@link CatalogueDetailFillPlugin.onload}.
 */
export default class CatalogueDetailFillPlugin extends Plugin {
	settings!: CatalogueDetailFillSettings;

	/**
	 * Called when the plugin is enabled. Register commands, views and
	 * event handlers here, so Obsidian can remove them when the plugin
	 * is disabled.
	 */
	async onload() {
		await this.loadSettings();

		// Register the main command of the plugin, which is to fill the catalogue note.
		this.addCommand({
			id: "fill-via-goodreads-link",
			name: "Fill via direct Goodreads link",
			checkCallback: (checking: boolean) => {
				const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
				const file = markdownView?.file;

				// Do not show the command in the palette when the current view is not of a file.
				if (!file) return false;

				// Only open the modal if checking is false, i.e. we are not simply checking and want to run the command.
				if (!checking) new LinkInputModal(this).open();

				return true;
			}
		})

		this.addCommand({
			id: "fill-via-goodreads-search",
			name: "Fill via Goodreads search",
			checkCallback: (checking: boolean) => {
				const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
				const file = markdownView?.file;

				// Do not show the command in the palette when the current view is not of a file.
				if (!file) return false;

				// Only open the modal if checking is false, i.e. we are not simply checking and want to run the command.
				if (!checking) new SearchTestModal(this).open();

				return true;
			}
		})

		// This adds a settings tab so the user can configure various aspects of the plugin
		this.addSettingTab(new CatalogueDetailFillSettingTab(this.app, this));
	}

	/**
	 * Called when the plugin is disabled. Anything registered with the
	 * `register*` helpers is cleaned up automatically.
	 */
	onunload() { }

	/**
	 * Loads the saved settings, filling in a default for every value that
	 * has not been saved yet.
	 */
	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<CatalogueDetailFillSettings>,
		);
	}

	/** Saves the current settings to the plugin's `data.json`. */
	async saveSettings() {
		await this.saveData(this.settings);
	}

	/** 
	 * Instantiates the scraper object, which fetches the values of the required properties.
	 * The file's frontmatter and body are updated to contain these properties.
	 */
	async scrapeAndUpdateFile(link: string) {
		const webpage = new WebpageScraper(link, this.settings);

		let properties = {};

		properties = await webpage.extractAndFormatContentToWrite();

		// Process the returned Properties (dictionary) object into desired format
		if (Object.keys(properties).length != 0) {
			this.updateFileWithFetchedDetails(properties);
		}
	}

	/** Updates the file to reflect a provided set of properties. */
	updateFileWithFetchedDetails(properties: Properties): void {
		// Get currently active file
		const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
		const file = markdownView?.file;

		if (!file) return;

		// Add the properties obtained by the web scraper to the file's frontmatter.
		const frontMatterPromise = this.app.fileManager.processFrontMatter(file,
			(frontmatter: { [id: string]: string | number | null }) => {
				for (let key in properties) {
					// Always skip the 'summary' and 'title' properties.
					if (key == this.settings.grSummaryKey || key == this.settings.grTitleKey) continue;
					if (!properties[key]) {
						frontmatter[key] = null;
					} else {
						frontmatter[key] = properties[key];
					}
				}
			}
		)

		// Only continue after frontmatter processing function has returned.
		frontMatterPromise.then((value) => {
			// Build the content to write to the file body.
			let bodyContent = "";
			// Add cover image embed
			if (this.settings.grCoverEmbed && properties[this.settings.grCoverKey]) {
				const cover = String(properties[this.settings.grCoverKey]);
				bodyContent += this.settings.coverTemplate.replace("{img}", cover);
			}
			if (this.settings.grSummary && properties[this.settings.grSummaryKey]) {
				const summary = String(properties[this.settings.grSummaryKey]);
				bodyContent += this.settings.summaryTemplate.replace("{summary}", summary);
			}

			// Write new content to the bottom of the note
			const contentPromise = this.app.vault.process(file, (data) => {
				return data + bodyContent;
			})

			// Only continue after new content has been written.
			contentPromise.then((value) => {
				// Rename file with found title.
				if (this.settings.grTitle && properties[this.settings.grTitleKey]) {
					this.app.fileManager
						.renameFile(file, (file.parent?.path ?? "") + "/" + properties[this.settings.grTitleKey] + ".md")
						.catch((error) => new Notice("Catalogue detail fill: Couldn't rename file with fetched title."));
				}
			}).catch((error) => {
				return;
			});

		}).catch((error) => {
			return;
		});
	}
}

interface GoodreadsSearchResult {
	author: {name: string},
	bookTitleBare: string,
	imageUrl: string,
	bookUrl: string
}

class SearchTestModal extends Modal {
	plugin: CatalogueDetailFillPlugin;
	searchResults: (ReturnType<typeof SearchResult> | undefined)[] = [];

	constructor(plugin: CatalogueDetailFillPlugin) {
		super(plugin.app);
		this.plugin = plugin;
	}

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
		searchButton.setButtonText('Enter').onClick(async () => this.searchTitle(linkValue, resultsDiv));

		// A text box at the bottom to display information.
		const alertBox = contentEl.createDiv();
		alertBox.classList.add("cdf-link-input-alert");

		// When the enter key is clicked, close the modal and run the scraping code.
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

	clearSearchResults() {
		for (let i = 0; i < this.searchResults.length; i++) {
			let component = this.searchResults[i];
			if (component) {
				void unmount(component);
			}
		}
		this.searchResults = [];
	}

	async searchTitle(link: string, resultsDiv: HTMLDivElement) {
		// Unmount any existing search result components
		this.clearSearchResults();

		resultsDiv.empty();

		const { contentEl } = this;
		const response = await requestUrl("https://www.goodreads.com/book/auto_complete?format=json&q=" + link);

		const responseJson = response.json as GoodreadsSearchResult[];
		// console.log(responseJson);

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
			let component = mount(SearchResult, {
				target: resultDiv,
				props: {
					imgUrl: imageUrl,
					title: bookTitle,
					author: authorName,
				},
			});
			this.searchResults.push(component);

			// resultDiv.setText(bookTitle + ", by " + authorName);
			resultDiv.addEventListener('click', (value) => this.enterLink(bookUrl, alertBox))
			// resultDiv.classList.add("cdf-search-result");
		}
	}

	/** Run the plugin's method to scrape the provided link. */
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

/** A modal that shows a short message, opened by the sample commands. */
class LinkInputModal extends Modal {
	plugin: CatalogueDetailFillPlugin;

	constructor(plugin: CatalogueDetailFillPlugin) {
		super(plugin.app);
		this.plugin = plugin;
	}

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

	/** Run the plugin's method to scrape the provided link. */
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