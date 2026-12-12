import type { CatalogueDetailFillSettings } from "./settings";

export type Properties = { [key: string]: string | number | null; };

export abstract class DetailExtractor {
    properties: Properties = {};
    settings: CatalogueDetailFillSettings;

    constructor (settings: CatalogueDetailFillSettings) {
        this.settings = settings;
    }

    /** Specific implementation of property extraction  */
    abstract extractDetailsFromWebpage (htmlContent: string) : void ;
}