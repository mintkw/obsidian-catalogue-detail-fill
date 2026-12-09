import { WebpageScraper } from '../src/scrape';
import { GoodreadsExtractor } from '../src/goodreads';
// import { Notice, requestUrl } from "obsidian";

// Mock the Obsidian module
jest.mock('obsidian', () => {
    return {
        Notice: jest.fn().mockImplementation(() => {
            return;
        }),
        requestUrl: jest.fn().mockImplementation(() => {
            return;
        }),
    };
}, { virtual: true });


const DEFAULT_SETTINGS = {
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

describe('WebpageScraper constructor validates link', () => {
    test('Throws error on invalid input link', () => {
        const wb = new WebpageScraper("abc", DEFAULT_SETTINGS);
        expect(() => wb.setPlatform()).toThrow();
        expect(wb.platformExtractor).toBeNull();
    });

    test('Throws error on unsupported link', () => {
        const wb = new WebpageScraper("https://jestjs.io/docs/", DEFAULT_SETTINGS);
        expect(() => wb.setPlatform()).toThrow();
        expect(wb.platformExtractor).toBeNull();
    });

    test('Accepts valid Goodreads link', () => {
        const link = "https://www.goodreads.com/book/show/797192.I_Have_The_Right_To_Destroy_Myself";
        const wb = new WebpageScraper(link, DEFAULT_SETTINGS);
        expect(wb.link).toEqual(link);
        expect(wb.platformExtractor).toBeInstanceOf(GoodreadsExtractor);
    })
});

