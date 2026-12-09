import { DetailExtractor } from "./details";
import * as cheerio from "cheerio";
import { Notice } from "obsidian";

export class GoodreadsExtractor extends DetailExtractor {
    getters: { [id: string]: (selector: cheerio.CheerioAPI) => void } = {
        "title": this.getTitle.bind(this),
        "authors": this.getAuthors.bind(this),
        "cover": this.getCover.bind(this),
        "summary": this.getSummary.bind(this),
        "original-title": this.getOriginalTitle.bind(this),
        "pub-year": this.getPubYear.bind(this),
        "page-count": this.getPageCount.bind(this)
    };

    flags: { [id: string]: boolean } = {
        "title": this.settings.grTitle,
        "authors": this.settings.grAuthors,
        "cover": this.settings.grCover,
        "summary": this.settings.grSummary,
        "original-title": this.settings.grOriginalTitle,
        "pub-year": this.settings.grPubYear,
        "page-count": this.settings.grPageCount
    }

    /** Extract wanted details from the raw HTML depending on whether the corresponding setting is turned on. */
    extractDetailsFromWebpage(htmlContent: string) {
        const $ = cheerio.load(htmlContent);

        // Iterate over a sequence of IDs which are shared between a getter dictionary
        // and a flag dictionary indicating whether that detail is wanted.
        // For each ID, if the corresponding flag is set, we run the corresponding getter.
        let detailsNotFound = false;
        let result;
        for (let key in this.getters) {
            if (!this.flags[key]) continue;

            try {
                result = this.getters[key]?.($);
            } catch {
                result = "";
            } finally {
                if (!result) {
                    // console.log("Couldn't find " + key + " in HTML");
                    detailsNotFound = true;
                }
            }
        }

        if (detailsNotFound) {
            new Notice("Catalogue detail fill: One or more details could not be retrieved. Please check input link.")
        }
    }

    getTitle($: cheerio.CheerioAPI) {
        const title = $('[data-testid="bookTitle"]').text();
        this.properties[this.settings.grTitleKey] = title ?? "";
        return title;
    }

    getAuthors($: cheerio.CheerioAPI) {
        const authors = $('.ContributorLinksList').text();
        this.properties[this.settings.grAuthorKey] = authors ?? "";
        return authors;
    }

    getCover($: cheerio.CheerioAPI) {
        const cover = $('img.ResponsiveImage').first().attr('src');
        this.properties[this.settings.grCoverKey] = cover ?? "";
        return cover;
    }

    getSummary($: cheerio.CheerioAPI) {
        const summary = $('.BookPageMetadataSection__description').find('.DetailsLayoutRightParagraph__widthConstrained > span').html();
        this.properties[this.settings.grSummaryKey] = summary ?? "";
        return summary;
    }

    getOriginalTitle($: cheerio.CheerioAPI) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- the JSON is fetched dynamically from an external resource and its structure cannot be reliably predicted.
        const bookJson = JSON.parse($('script#__NEXT_DATA__').text()).props.pageProps.apolloState;

        // If there's a better way of doing this, I don't know it.
        // The original title field has a parent key which always starts with 'Work:kca://work/',
        // but I don't know how to find out the exact ID that follows it.
        // There should only be one such key.
        const targetPrefix = 'Work:kca://work/';
        let bookDetails;
        for (let key in bookJson) {
            if (key.length > targetPrefix.length && key.slice(0, targetPrefix.length) == targetPrefix) {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- the JSON is fetched dynamically from an external resource and its structure cannot be reliably predicted.
                bookDetails = bookJson[key];
                break;
            }
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- the JSON is fetched dynamically from an external resource and its structure cannot be reliably predicted.
        const originalTitle = bookDetails.details.originalTitle;

        if (typeof originalTitle != "string") {
            this.properties[this.settings.grOriginalTitleKey] = "";
        } else {
            this.properties[this.settings.grOriginalTitleKey] = String(originalTitle);
        }

        return this.properties[this.settings.grOriginalTitleKey];
    }

    getPubYear($: cheerio.CheerioAPI) {
        const yearRegex = /[0-9]{4}$/;
        const originalPubDate = Number($('[data-testid="publicationInfo"]').text().match(yearRegex)?.at(0));
        this.properties[this.settings.grPubYearKey] = originalPubDate;
        return originalPubDate;
    }

    getPageCount($: cheerio.CheerioAPI) {
        const pageRegex = /[0-9]*/;
        const pageCount = Number($('[data-testid="pagesFormat"]').text().match(pageRegex)?.at(0));
        this.properties[this.settings.grPageCountKey] = pageCount;
        return pageCount;
    }
}