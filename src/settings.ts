import { App, PluginSettingTab, Setting, TextAreaComponent } from 'obsidian';
import CatalogueDetailFillPlugin from './main';

/** The settings this plugin saves. */
export interface CatalogueDetailFillSettings {
	coverTemplate: string;
	summaryTemplate: string;

	// Goodreads settings
	grTitle: boolean;
	grTitleKey: string;
	grAuthors: boolean;
	grAuthorKey: string;
	grCover: boolean;
	grCoverKey: string;
	grCoverEmbed: boolean;
	grSummary: boolean;
	grSummaryKey: string;
	grOriginalTitle: boolean;
	grOriginalTitleKey: string;
	grPubYear: boolean;
	grPubYearKey: string;
	grPageCount: boolean;
	grPageCountKey: string;
}

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: CatalogueDetailFillSettings = {
	coverTemplate: `<div style="padding: 5% 20%; img { width: 100% !important; }"><img src={img}></div>`,
	summaryTemplate: "Summary:\n\n{summary}",

	grTitle: true,
	grTitleKey: "Title",
	grAuthors: true,
	grAuthorKey: "Author(s)",
	grCover: true,
	grCoverKey: "Cover",
	grCoverEmbed: false,
	grSummary: false,
	grSummaryKey: "Summary",
	grOriginalTitle: false,
	grOriginalTitleKey: "Original title",
	grPubYear: false,
	grPubYearKey: "First published",
	grPageCount: false,
	grPageCountKey: "Page count"
};

/** The plugin's tab in the Obsidian settings window. */
export class CatalogueDetailFillSettingTab extends PluginSettingTab {
	plugin: CatalogueDetailFillPlugin;

	constructor(app: App, plugin: CatalogueDetailFillPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/** Builds the tab's content each time the user opens it. */
	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		const settingsInfo = new DocumentFragment();

		settingsInfo.createDiv().setText(
			"Input links are checked for their platform (domain name) " +
			"and the settings in the matching platform's section are applied automatically.\n" +
			"Current supported platforms are Goodreads only."
		)

		new Setting(containerEl).setDesc(settingsInfo);

		const coverEmbedTemplateSetting = new Setting(containerEl);
		coverEmbedTemplateSetting.settingEl.classList.add("cdf-textarea-setting");
		coverEmbedTemplateSetting
			.setName("Cover image embed template")
			.setDesc(
				"HTML template for the cover image embed in the note body. Use {img} where the cover image url should be inserted, " +
				'e.g. <img src={img}>. (Not used if the platform-specific "Cover" setting is false.)',
			);

		const coverEmbedTemplateTextArea = new TextAreaComponent(coverEmbedTemplateSetting.controlEl);
		coverEmbedTemplateTextArea.inputEl.classList.add("cdf-textarea-input");

		coverEmbedTemplateTextArea.setValue(this.plugin.settings.coverTemplate).onChange(async (value) => {
			this.plugin.settings.coverTemplate = value;
			await this.plugin.saveSettings();
		});

		const summaryTemplateSetting = new Setting(containerEl);
		summaryTemplateSetting.settingEl.classList.add("cdf-textarea-setting");
		summaryTemplateSetting
			.setName("Summary insert template")
			.setDesc(
				"Markdown template for the summary insert in note body. Use {summary} where the summary should be inserted, " +
				'e.g. #Summary\n{summary}. (Not used if the platform-specific "Summary" setting is false.)',
			);

		const summaryTemplateTextArea = new TextAreaComponent(summaryTemplateSetting.controlEl);
		summaryTemplateTextArea.inputEl.classList.add("cdf-textarea-input");

		summaryTemplateTextArea.setValue(this.plugin.settings.summaryTemplate).onChange(async (value) => {
			this.plugin.settings.summaryTemplate = value;
			await this.plugin.saveSettings();
		});

		new Setting(containerEl).setName("Goodreads").setHeading();

		new Setting(containerEl)
			.setName("Title")
			.setDesc("Search for title (will be used to overwrite note title)")
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grTitle).onChange(async (value) => {
					this.plugin.settings.grTitle = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Author(s)")
			.setDesc("Search for author names (will be added to note frontmatter with the provided key name)")
			.addText((cb) => {
				cb.setValue(this.plugin.settings.grAuthorKey).onChange(async (value) => {
					this.plugin.settings.grAuthorKey = value;
					await this.plugin.saveSettings();
				})
			})
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grAuthors).onChange(async (value) => {
					this.plugin.settings.grAuthors = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Cover")
			.setDesc("Search for cover image url (will be added to note frontmatter with the provided key name)")
			.addText((cb) => {
				cb.setValue(this.plugin.settings.grCoverKey).onChange(async (value) => {
					this.plugin.settings.grCoverKey = value;
					await this.plugin.saveSettings();
				})
			})
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grCover).onChange(async (value) => {
					this.plugin.settings.grCover = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Include cover embed")
			.setDesc("Include cover image embed at the top of the note body")
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grCoverEmbed).onChange(async (value) => {
					this.plugin.settings.grCoverEmbed = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Summary")
			.setDesc("Search for summary (will be added to note body)")
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grSummary).onChange(async (value) => {
					this.plugin.settings.grSummary = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Original title")
			.setDesc("Search for original title (will be added to note frontmatter with the provided key name)")
			.addText((cb) => {
				cb.setValue(this.plugin.settings.grOriginalTitleKey).onChange(async (value) => {
					this.plugin.settings.grOriginalTitleKey = value;
					await this.plugin.saveSettings();
				})
			})
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grOriginalTitle).onChange(async (value) => {
					this.plugin.settings.grOriginalTitle = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Publication year")
			.setDesc("Search for year of first publication (will be added to note frontmatter with the provided key name)")
			.addText((cb) => {
				cb.setValue(this.plugin.settings.grPubYearKey).onChange(async (value) => {
					this.plugin.settings.grPubYearKey = value;
					await this.plugin.saveSettings();
				})
			})
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grPubYear).onChange(async (value) => {
					this.plugin.settings.grPubYear = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("Page count")
			.setDesc("Search for page count (will be added to note frontmatter with the provided key name)")
			.addText((cb) => {
				cb.setValue(this.plugin.settings.grPageCountKey).onChange(async (value) => {
					this.plugin.settings.grPageCountKey = value;
					await this.plugin.saveSettings();
				})
			})
			.addToggle((cb) => {
				cb.setValue(this.plugin.settings.grPageCount).onChange(async (value) => {
					this.plugin.settings.grPageCount = value;
					await this.plugin.saveSettings();
				});
			});
	}
}
