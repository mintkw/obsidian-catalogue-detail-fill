import { Notice, requestUrl } from "obsidian";
import { GoodreadsExtractor } from "./goodreads";
import { Properties, DetailExtractor } from "./details";
import { CatalogueDetailFillSettings } from "./settings";

export class WebpageScraper {
    link: string;
    settings: CatalogueDetailFillSettings;
    platformExtractor: DetailExtractor | null = null;

    constructor(link: string, settings: CatalogueDetailFillSettings) {
        this.link = link;
        this.settings = settings;
        try {
            this.setPlatform();
        } catch (e) {
            if (typeof e === "string") {
                new Notice(e.toUpperCase());
            } else if (e instanceof Error) {
                new Notice(e.message);
            }
        }
    }

    /** Fetches the webpage at the given link, extracts the desired properties from it and returns those as a dictionary. */
    async extractAndFormatContentToWrite(): Promise<Properties> {
        // If no valid platform was matched, immediately return empty string
        if (!this.platformExtractor) {
            return {};
        }

        const htmlContent = await this.fetchWebpage();

        // this.fetchWebpage().then((htmlContent) => this.extractDetails(htmlContent));

        const properties = this.extractDetails(htmlContent);

        return properties;
    }

    /**
     * Checks the domain of the link and sets the internal platform accordingly
     * so that the right extractor is instantiated.
     * */
    setPlatform() {
        // Check if the url's domain name matches one of the supported domains. (currently only goodreads)
        const domain = (new URL(this.link)).hostname.replace("www.", "").split(".")[0] ?? "";
        if (domain == "goodreads") {
            this.platformExtractor = new GoodreadsExtractor(this.settings);
        } else {
            throw Error("Catalogue detail fill: Given URL is not of a supported platform (Goodreads)");
        }
    }

    /** Requests the web resource at the given link and returns its HTML response. */
    private async fetchWebpage() {
        try {
            const response = await requestUrl(this.link);

            if (response.status != 200) {
                throw new Error("Response code " + response.status);
            }

            return response.text;

        } catch (e) {
            // if (typeof e === "string") {
            //     console.log(e.toUpperCase());
            // } else if (e instanceof Error) {
            //     console.log(e.message);
            // }
            new Notice("Catalogue detail fill: Couldn't connect to given url. Please check it or try again later.");
            return "";
        }
    }

    /** Extracts the desired platform-specific properties from the webpage's HTML response. */
    private extractDetails(htmlContent: string): Properties {
        if (!htmlContent || !this.platformExtractor) {
            return {};
        }

        this.platformExtractor.extractDetailsFromWebpage(htmlContent);

        return this.platformExtractor.properties;
    }
}