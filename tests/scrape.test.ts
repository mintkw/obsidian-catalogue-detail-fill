import { request } from 'http';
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
            return {
                // Add any methods or properties you want to mock
                basename: 'mock-basename.md',
                path: 'mock-path',
                extension: 'md',
                stat: jest.fn(),
            };
        }),
    };
}, { virtual: true });


const DEFAULT_SETTINGS = {
    coverTemplate: `<div style="padding: 5% 20%; img { width: 100% !important; }"><img src={img}></div>`,
    summaryTemplate: "Summary:\n\n{summary}",

    grTitle: true,
    grAuthors: true,
    grCover: true,
    grCoverEmbed: false,
    grSummary: false,
    grOriginalTitle: false,
    grPubYear: false,
    grPageCount: false
};

describe('WebpageScraper constructor validates link', () => {
    test('Throws error on invalid input link', () => {
        const wb = new WebpageScraper("abc", DEFAULT_SETTINGS);
        expect(wb.setPlatform).toThrow();
        expect(wb.platformExtractor).toBeNull();
    });

    test('Throws error on unsupported link', () => {
        const wb = new WebpageScraper("https://jestjs.io/docs/", DEFAULT_SETTINGS);
        expect(wb.setPlatform).toThrow();
        expect(wb.platformExtractor).toBeNull();
    });

    test('Accepts valid Goodreads link', () => {
        const link = "https://www.goodreads.com/book/show/797192.I_Have_The_Right_To_Destroy_Myself";
        const wb = new WebpageScraper(link, DEFAULT_SETTINGS);
        expect(wb.link).toEqual(link);
        expect(wb.platformExtractor).toBeInstanceOf(GoodreadsExtractor);
    })
});

