import { GoodreadsExtractor } from "../src/goodreads";
import * as fs from 'fs';
import * as cheerio from "cheerio";

// Mock the Obsidian module
jest.mock('obsidian', () => {
    return {
        Notice: jest.fn().mockImplementation(() => {
            return;
        })
    };
}, { virtual: true });

const SETTINGS_ALL_ON = {
    coverTemplate: `<div style="padding: 5% 20%; img { width: 100% !important; }"><img src={img}></div>`,
    summaryTemplate: "Summary:\n\n{summary}",

    grTitle: true,
    grTitleKey: "Title",
    grAuthors: true,
    grAuthorKey: "Author(s)",
    grCover: true,
    grCoverKey: "Cover",
    grCoverEmbed: true,
    grSummary: true,
    grSummaryKey: "Summary",
    grOriginalTitle: true,
    grOriginalTitleKey: "Original title",
    grPubYear: true,
    grPubYearKey: "First published",
    grPageCount: true,
    grPageCountKey: "Page count"
};

const SETTINGS_PARTIAL = {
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
    grOriginalTitle: true,
    grOriginalTitleKey: "Original title",
    grPubYear: false,
    grPubYearKey: "First published",
    grPageCount: false,
    grPageCountKey: "Page count"
};

const SETTINGS_ALL_OFF = {
    coverTemplate: `<div style="padding: 5% 20%; img { width: 100% !important; }"><img src={img}></div>`,
    summaryTemplate: "Summary:\n\n{summary}",

    grTitle: false,
    grTitleKey: "Title",
    grAuthors: false,
    grAuthorKey: "Author(s)",
    grCover: false,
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

const dummyHTMLComplete = fs.readFileSync('./tests/test-data/dummy-html-complete.html', 'utf8');
const dummyHTMLPartial = fs.readFileSync('./tests/test-data/dummy-html-partial.html', 'utf8');
const dummyHTMLMissingAll = fs.readFileSync('./tests/test-data/dummy-html-missing-all.html', 'utf8');

describe('Grouped detail extraction from Goodreads HTML', () => {
    test('complete HTML with all settings on', () => {
        const grExtractor = new GoodreadsExtractor(SETTINGS_ALL_ON);
        grExtractor.extractDetailsFromWebpage(dummyHTMLComplete);
        expect(grExtractor.properties).toEqual(
            {
                'Title': 'Hopscotch',
                'Author(s)': 'Julio Cortázar',
                'Cover': 'https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1591998653i/48724824.jpg',
                'Summary': "<b>Julio Cortazar's crazed masterpiece, the forbearer of the Latin Boom in the 1960s - published in Vintage Classics for the first time</b><br><br><b>'Cortazar's masterpiece. This is the first great novel of Spanish America... A powerful anti-novel but, like deeply understood moments in life itself, rich with many kinds of potential meanings and intimations' <i>Times Literary Supplement</i></b><br><b></b><br>Dazed by the disappearance of his muse, Argentinian writer Horatio Oliveira wanders the bridges of Paris, the sounds of jazz and the talk of literature, life and art echoing around him. But a chance encounter with a literary idol and his new work – a novel that can be read in random order – sends Horatio’s mind into further confusion.<br><br>As a return to Buenos Aires beckons, Horatio’s friend and fellow artist, Traveler, awaits his arrival with dread –the lives of these two young writers now ready to play out in an inexhaustible game of indeterminacy.",
                'Original title': 'Rayuela',
                'First published': 1963,
                'Page count': 576,
            }
        );
    });

    test('complete HTML with partial settings', () => {
        const grExtractor = new GoodreadsExtractor(SETTINGS_PARTIAL);
        grExtractor.extractDetailsFromWebpage(dummyHTMLComplete);
        expect(grExtractor.properties).toEqual(
            {
                'Title': 'Hopscotch',
                'Author(s)': 'Julio Cortázar',
                'Cover': 'https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1591998653i/48724824.jpg',
                'Original title': 'Rayuela'
            }
        );
    });

    test('partial HTML with all settings on', () => {
        const grExtractor = new GoodreadsExtractor(SETTINGS_ALL_ON);
        grExtractor.extractDetailsFromWebpage(dummyHTMLPartial);
        // expect(() => grExtractor.extractDetailsFromWebpage(dummyHTMLPartial)).toThrow();
        expect(grExtractor.properties).toEqual(
            {
                'Title': 'Hopscotch',
                'Author(s)': 'Julio Cortázar',
                'Cover': 'https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1591998653i/48724824.jpg',
                'Summary': '',
                'Original title': '',
                'First published': 1963,
                'Page count': 576
            }
        )
    });

    test('complete HTML with all settings off', () => {
        const grExtractor = new GoodreadsExtractor(SETTINGS_ALL_OFF);
        grExtractor.extractDetailsFromWebpage(dummyHTMLComplete);
        expect(grExtractor.properties).toEqual({});
    });

    test('partial HTML with partial settings', () => {
        const grExtractor = new GoodreadsExtractor(SETTINGS_PARTIAL);
        // expect(() => grExtractor.extractDetailsFromWebpage(dummyHTMLPartial)).toThrow();
        grExtractor.extractDetailsFromWebpage(dummyHTMLPartial);
        expect(grExtractor.properties).toEqual({
            'Title': 'Hopscotch',
            'Author(s)': 'Julio Cortázar',
            'Cover': 'https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1591998653i/48724824.jpg',
            'Original title': ''
        })
    });
})

describe('Individual detail extraction from Goodreads HTML when details exist', () => {
    const grExtractor = new GoodreadsExtractor(SETTINGS_ALL_ON);
    const $ = cheerio.load(dummyHTMLComplete);
    test('fetch title', () => {
        expect(grExtractor.getTitle($)).toEqual('Hopscotch');
    });
    test('fetch author(s)', () => {
        expect(grExtractor.getAuthors($)).toEqual('Julio Cortázar');
    });
    test('fetch cover', () => {
        expect(grExtractor.getCover($)).toEqual('https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1591998653i/48724824.jpg');
    });
    test('fetch summary', () => {
        expect(grExtractor.getSummary($)).toEqual("<b>Julio Cortazar's crazed masterpiece, the forbearer of the Latin Boom in the 1960s - published in Vintage Classics for the first time</b><br><br><b>'Cortazar's masterpiece. This is the first great novel of Spanish America... A powerful anti-novel but, like deeply understood moments in life itself, rich with many kinds of potential meanings and intimations' <i>Times Literary Supplement</i></b><br><b></b><br>Dazed by the disappearance of his muse, Argentinian writer Horatio Oliveira wanders the bridges of Paris, the sounds of jazz and the talk of literature, life and art echoing around him. But a chance encounter with a literary idol and his new work – a novel that can be read in random order – sends Horatio’s mind into further confusion.<br><br>As a return to Buenos Aires beckons, Horatio’s friend and fellow artist, Traveler, awaits his arrival with dread –the lives of these two young writers now ready to play out in an inexhaustible game of indeterminacy.")
    });
    test('fetch original title', () => {
        expect(grExtractor.getOriginalTitle($)).toEqual('Rayuela');
    });
    test('fetch publication year', () => {
        expect(grExtractor.getPubYear($)).toEqual(1963);
    });
    test('fetch page count', () => {
        expect(grExtractor.getPageCount($)).toEqual(576);
    });
})

describe("Individual detail extraction from Goodreads HTML when details don't exist", () => {
    const grExtractor = new GoodreadsExtractor(SETTINGS_ALL_ON);
    const $ = cheerio.load(dummyHTMLMissingAll);
    test('fetch title', () => {
        expect(grExtractor.getTitle($)).toBeFalsy();
    });
    test('fetch author(s)', () => {
        expect(grExtractor.getAuthors($)).toBeFalsy();
    });
    test('fetch cover', () => {
        expect(grExtractor.getCover($)).toBeFalsy();
    });
    test('fetch summary', () => {
        expect(grExtractor.getSummary($)).toBeFalsy();
    });
    test('fetch original title', () => {
        // Original title behaves differently because of the JSON.parse call
        expect(() => grExtractor.getOriginalTitle($)).toThrow();
        expect(grExtractor.properties["Original title"]).toBeFalsy();
    });
    test('fetch publication year', () => {
        expect(grExtractor.getPubYear($)).toBeFalsy();
    });
    test('fetch page count', () => {
        expect(grExtractor.getPageCount($)).toBeFalsy();
    });
})