import { MarkdownView, Modal, Notice, Plugin, Setting, TFile } from 'obsidian';
import { DEFAULT_SETTINGS, CatalogueDetailFillSettings, CatalogueDetailFillSettingTab } from './settings';
import { WebpageScraper } from './scrape';
import { Properties } from './details';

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
			id: "fill-from-online-catalogue",
			name: "Fill from online catalogue",
			checkCallback: (checking: boolean) => {
				const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
				const file = markdownView?.file;

				// Do not show the command in the palette when the current view is not of a file.
				if (!file) return false;

				// Only open the modal if checking is false, i.e. we are not simply checking and want to run the command.
				if (!checking) new LinkInputModal(this, file).open();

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

/** A modal that shows a short message, opened by the sample commands. */
class LinkInputModal extends Modal {
	plugin: CatalogueDetailFillPlugin;
	file: TFile;

	constructor(plugin: CatalogueDetailFillPlugin, file: TFile) {
		super(plugin.app);
		this.plugin = plugin;
		this.file = file;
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
		const alertBox = new Setting(contentEl);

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
	enterLink(link: string, alertBox: Setting) {
		alertBox.setDesc("");

		this.plugin.scrapeAndUpdateFile(link).then(
			(value) => { this.close(); }, // fulfilment
			(error) => { // rejection
				if (typeof error === "string") {
					alertBox.setDesc("Error: " + error);
				} else if (error instanceof Error) {
					alertBox.setDesc("Error: " + error.message);
				}
			}
		)
	}
}