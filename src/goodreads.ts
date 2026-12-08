import { DetailExtractor } from "./details";
import * as cheerio from "cheerio";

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
        var detailsNotFound = false;
        var result;
        for (var key in this.getters) {
            if (!this.flags[key]) continue;

            try {
                result = this.getters[key]?.($);
            } catch {
                result = "";
            } finally {
                if (!result) {
                    console.log("Couldn't find " + key + " in HTML");
                    detailsNotFound = true;
                }
            }
        }

        if (detailsNotFound) {
            throw Error("Catalogue detail fill: One or more details could not be retrieved. Please check input link.");
            // new Notice("Catalogue detail fill: One or more details could not be retrieved. Please check input link.")
        }
    }

    getTitle($: cheerio.CheerioAPI) {
        const title = $('[data-testid="bookTitle"]').text();
        this.properties["Title"] = title ?? "";
        return title;
    }

    getAuthors($: cheerio.CheerioAPI) {
        const authors = $('.ContributorLinksList').text();
        this.properties["Author(s)"] = authors ?? "";
        return authors;
    }

    getCover($: cheerio.CheerioAPI) {
        const cover = $('img.ResponsiveImage').first().attr('src');
        this.properties["Cover"] = cover ?? "";
        return cover;
    }

    getSummary($: cheerio.CheerioAPI) {
        const summary = $('.DetailsLayoutRightParagraph__widthConstrained > span').html();
        this.properties["Summary"] = summary ?? "";
        return summary;
    }

    getOriginalTitle($: cheerio.CheerioAPI) {
        const bookJson = JSON.parse($('script#__NEXT_DATA__').text()).props.pageProps.apolloState;

        // If there's a better way of doing this, I don't know it.
        // The original title field has a parent key which always starts with 'Work:kca://work/',
        // but I don't know how to find out the exact ID that follows it.
        // There should only be one such key.
        const targetPrefix = 'Work:kca://work/';
        var bookDetails;
        for (var key in bookJson) {
            if (key.length > targetPrefix.length && key.slice(0, targetPrefix.length) == targetPrefix) {
                bookDetails = bookJson[key];
                break;
            }
        }
        const originalTitle = bookDetails.details.originalTitle;
        this.properties["Original title"] = originalTitle ?? "";

        return originalTitle;
    }

    getPubYear($: cheerio.CheerioAPI) {
        const yearRegex = /[0-9]{4}$/;
        const originalPubDate = $('[data-testid="publicationInfo"]').text().match(yearRegex)?.at(0);
        this.properties["First published"] = Number(originalPubDate) ?? null;
        return originalPubDate;
    }

    getPageCount($: cheerio.CheerioAPI) {
        const pageRegex = /[0-9]*/;
        const pageCount = $('[data-testid="pagesFormat"]').text().match(pageRegex)?.at(0);
        this.properties["Page count"] = Number(pageCount) ?? null;
        return pageCount;
    }
}